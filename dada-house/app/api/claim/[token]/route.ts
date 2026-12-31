import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adjustPoints } from "@/lib/loyalty";
import { sendOutboundSms } from "@/lib/messaging";
import { z } from "zod";

export const dynamic = "force-dynamic";

/** Resolve token: either a delivery claimToken or a campaign shareToken. */
async function resolveToken(token: string) {
  // Try delivery token first
  const delivery = await db.pointsCampaignDelivery.findUnique({
    where: { claimToken: token },
    include: { campaign: true },
  });
  if (delivery) return { kind: "delivery" as const, delivery, campaign: delivery.campaign };

  // Try campaign share token
  const campaign = await db.pointsCampaign.findUnique({
    where: { shareToken: token },
  });
  if (campaign) return { kind: "share" as const, campaign };

  return null;
}

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const resolved = await resolveToken(token);

  if (!resolved) return NextResponse.json({ error: "Invalid link" }, { status: 404 });

  if (resolved.kind === "delivery") {
    const { delivery, campaign } = resolved;
    if (delivery.claimedAt) return NextResponse.json({ error: "Already claimed", claimed: true }, { status: 409 });
    if (delivery.claimExpiresAt && new Date() > delivery.claimExpiresAt)
      return NextResponse.json({ error: "Link expired" }, { status: 410 });
    return NextResponse.json({
      points: campaign.pointsAmount,
      claimExpiresAt: delivery.claimExpiresAt,
      pointsExpireDays: campaign.pointsExpireDays,
      prospectPhone: delivery.prospectPhone ?? null,
      mode: "individual",
    });
  }

  // share token
  const { campaign } = resolved;
  if (!campaign.shareEnabled)
    return NextResponse.json({ error: "Link not active" }, { status: 410 });
  if (campaign.status === "DRAFT")
    return NextResponse.json({ error: "Campaign not launched yet" }, { status: 410 });

  return NextResponse.json({
    points: campaign.pointsAmount,
    claimExpiresAt: null,
    pointsExpireDays: campaign.pointsExpireDays,
    prospectPhone: null,
    mode: "share",
    campaignName: campaign.name,
  });
}

const claimSchema = z.object({
  firstName: z.string().min(1),
  lastName:  z.string().optional(),
  email:     z.string().email(),
  phone:     z.string().min(7),
});

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const resolved = await resolveToken(token);

  if (!resolved) return NextResponse.json({ error: "Invalid link" }, { status: 404 });

  const body = await req.json();
  const parsed = claimSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  const { firstName, lastName, email, phone } = parsed.data;
  const digits = phone.replace(/\D/g, "");
  const e164 = digits.length === 10 ? `+1${digits}` : digits.length === 11 ? `+${digits}` : phone;

  if (resolved.kind === "delivery") {
    const { delivery, campaign } = resolved;
    if (delivery.claimedAt) return NextResponse.json({ error: "Already claimed" }, { status: 409 });
    if (delivery.claimExpiresAt && new Date() > delivery.claimExpiresAt)
      return NextResponse.json({ error: "Link expired" }, { status: 410 });

    return handleClaim({ campaign, firstName, lastName, email, phone, e164, deliveryId: delivery.id });
  }

  // share token flow
  const { campaign } = resolved;
  if (!campaign.shareEnabled)
    return NextResponse.json({ error: "Link not active" }, { status: 410 });
  if (campaign.status === "DRAFT")
    return NextResponse.json({ error: "Campaign not launched yet" }, { status: 410 });

  // Prevent double-claim via share link (same phone or email)
  const existing = await db.pointsCampaignDelivery.findFirst({
    where: {
      campaignId: campaign.id,
      customer: {
        OR: [
          { email: { equals: email, mode: "insensitive" } },
          { phone: { endsWith: digits.slice(-10) } },
        ],
      },
      claimedAt: { not: null },
    },
  });
  if (existing) return NextResponse.json({ error: "You already claimed points from this campaign." }, { status: 409 });

  return handleClaim({ campaign, firstName, lastName, email, phone, e164, deliveryId: null });
}

async function handleClaim({
  campaign,
  firstName,
  lastName,
  email,
  phone,
  e164,
  deliveryId,
}: {
  campaign: { id: string; name: string; pointsAmount: number; pointsExpireDays: number };
  firstName: string;
  lastName?: string;
  email: string;
  phone: string;
  e164: string;
  deliveryId: string | null;
}) {
  const pointsExpiresAt = new Date(Date.now() + campaign.pointsExpireDays * 24 * 60 * 60 * 1000);
  const digits = phone.replace(/\D/g, "");

  // Find or create Customer
  let customer = await db.customer.findFirst({
    where: {
      OR: [
        { email: { equals: email, mode: "insensitive" } },
        { phone: { endsWith: digits.slice(-10) } },
      ],
    },
    select: { id: true, firstName: true },
  });

  if (!customer) {
    customer = await db.customer.create({
      data: { firstName, lastName: lastName ?? null, email, phone: e164 },
      select: { id: true, firstName: true },
    });
  }

  // Give points
  await adjustPoints(customer.id, campaign.pointsAmount, `Points Campaign: ${campaign.name}`);

  if (deliveryId) {
    // Update existing delivery
    await db.pointsCampaignDelivery.update({
      where: { id: deliveryId },
      data: { claimedAt: new Date(), customerId: customer.id, pointsExpiresAt },
    });
  } else {
    // Create new delivery for share-link claims
    await db.pointsCampaignDelivery.create({
      data: {
        campaignId: campaign.id,
        customerId: customer.id,
        isProspect: true,
        pointsGiven: campaign.pointsAmount,
        claimedAt: new Date(),
        pointsExpiresAt,
      },
    });
  }

  // Update campaign totals
  await db.pointsCampaign.update({
    where: { id: campaign.id },
    data: { totalPointsGiven: { increment: campaign.pointsAmount } },
  });

  // Congratulations SMS
  const expiry = pointsExpiresAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const congrats =
    `Welcome to DADA HOUSE, ${firstName}! 🎉 Your ${campaign.pointsAmount.toLocaleString()} Reward Points are saved and valid until ${expiry}. ` +
    `Book a service: (844) 928-0875 or dada-house.com`;

  try { await sendOutboundSms(e164, congrats); } catch { /* non-fatal */ }

  return NextResponse.json({
    success: true,
    firstName,
    points: campaign.pointsAmount,
    pointsExpiresAt: pointsExpiresAt.toISOString(),
  });
}
