import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adjustPoints } from "@/lib/loyalty";
import { sendOutboundSms } from "@/lib/messaging";
import { z } from "zod";

export const dynamic = "force-dynamic";

async function resolveLink(code: string) {
  const link = await db.referralLink.findUnique({
    where: { code },
    include: {
      ambassador: { select: { id: true, firstName: true, status: true } },
      campaign: true,
    },
  });
  return link;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const link = await resolveLink(code);

  if (!link || link.status !== "ACTIVE") {
    return NextResponse.json({ error: "Invalid or expired link" }, { status: 404 });
  }
  if (link.expiresAt && new Date() > link.expiresAt) {
    return NextResponse.json({ error: "This link has expired" }, { status: 410 });
  }

  const campaign = link.campaign;
  if (campaign) {
    if (campaign.status !== "ACTIVE") return NextResponse.json({ error: "Campaign is not active" }, { status: 410 });
    if (campaign.endDate && new Date() > campaign.endDate) return NextResponse.json({ error: "Campaign has ended" }, { status: 410 });
    if (campaign.maximumRegistrations && campaign.totalRegistrations >= campaign.maximumRegistrations) {
      return NextResponse.json({ error: "Campaign is full" }, { status: 410 });
    }
  }

  return NextResponse.json({
    code: link.code,
    ambassadorName: link.ambassador ? `${link.ambassador.firstName}` : null,
    campaign: campaign ? {
      name: campaign.name,
      publicHeadline: campaign.publicHeadline,
      publicDescription: campaign.publicDescription,
      imageUrl: campaign.imageUrl,
      rewardType: campaign.rewardType,
      rewardAmount: campaign.rewardAmount,
      rewardDescription: campaign.rewardDescription,
      eligibleServices: campaign.eligibleServices,
      newCustomersOnly: campaign.newCustomersOnly,
      endDate: campaign.endDate,
      customTerms: campaign.customTerms,
    } : null,
  });
}

const registerSchema = z.object({
  firstName:  z.string().min(1),
  lastName:   z.string().optional(),
  email:      z.string().email(),
  phone:      z.string().min(10),
  zipCode:    z.string().optional(),
  address:    z.string().optional(),
  consentSms: z.boolean().optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const link = await resolveLink(code);

  if (!link || link.status !== "ACTIVE") return NextResponse.json({ error: "Invalid link" }, { status: 404 });
  if (link.expiresAt && new Date() > link.expiresAt) return NextResponse.json({ error: "Link expired" }, { status: 410 });

  const body = await req.json();
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data", details: parsed.error.flatten() }, { status: 400 });

  const { firstName, lastName, email, phone, zipCode, address } = parsed.data;
  const digits = phone.replace(/\D/g, "");
  const e164 = digits.length === 10 ? `+1${digits}` : digits.length === 11 ? `+${digits}` : phone;

  const campaign = link.campaign;

  // Track click (register is first visit that completes)
  await db.referralClick.create({
    data: { linkId: link.id, isUnique: false, ip: req.headers.get("x-forwarded-for") ?? undefined },
  });

  // Find or create customer
  let customer = await db.customer.findFirst({
    where: {
      OR: [
        { email: { equals: email, mode: "insensitive" } },
        { phone: { endsWith: digits.slice(-10) } },
      ],
    },
    select: { id: true, firstName: true },
  });

  const isExisting = !!customer;

  if (!customer) {
    customer = await db.customer.create({
      data: { firstName, lastName: lastName ?? null, email, phone: e164, zipCode, address },
      select: { id: true, firstName: true },
    });
  }

  // Check campaign eligibility
  if (campaign) {
    if (campaign.newCustomersOnly && isExisting) {
      return NextResponse.json({ error: "This offer is for new customers only." }, { status: 400 });
    }
    if (!campaign.existingCustomersAllowed && isExisting) {
      return NextResponse.json({ error: "This offer is for new customers only." }, { status: 400 });
    }
    if (campaign.status !== "ACTIVE") {
      return NextResponse.json({ error: "Campaign is no longer active." }, { status: 410 });
    }
  }

  // Check if already attributed to this campaign
  const existingAttribution = await db.referralAttribution.findUnique({
    where: { customerId: customer.id },
  });

  let rewardGranted = false;
  let rewardType = campaign?.rewardType ?? null;
  let rewardAmount = campaign?.rewardAmount ?? 0;

  if (!existingAttribution && link.ambassadorId) {
    // Self-referral prevention
    const ambassador = await db.ambassador.findUnique({
      where: { id: link.ambassadorId },
      include: { user: { select: { email: true } } },
    });
    const isSelfReferral = ambassador?.user?.email === email;

    await db.referralAttribution.create({
      data: {
        customerId: customer.id,
        ambassadorId: isSelfReferral ? null : link.ambassadorId,
        linkId: link.id,
        campaignId: campaign?.id,
        source: "referral_link",
        rewardGranted: false,
      },
    });

    // Update link stats
    await db.referralLink.update({
      where: { id: link.id },
      data: { totalRegistrations: { increment: 1 } },
    });

    if (campaign && !isSelfReferral) {
      await db.referralCampaign.update({
        where: { id: campaign.id },
        data: { totalRegistrations: { increment: 1 } },
      });
    }
  }

  // Grant reward
  if (campaign && campaign.status === "ACTIVE") {
    // Check not already rewarded
    const alreadyRewarded = await db.referralAttribution.findUnique({
      where: { customerId: customer.id },
      select: { rewardGranted: true },
    });

    if (!alreadyRewarded?.rewardGranted) {
      if (campaign.rewardType === "loyalty_points") {
        await adjustPoints(customer.id, campaign.rewardAmount, `Referral Reward: ${campaign.name}`);
      }
      // promo_credit, fixed_discount etc. are applied at checkout — just mark granted

      await db.referralAttribution.update({
        where: { customerId: customer.id },
        data: {
          rewardGranted: true,
          rewardType: campaign.rewardType,
          rewardAmount: campaign.rewardAmount,
          rewardGrantedAt: new Date(),
        },
      });

      await db.referralCampaign.update({
        where: { id: campaign.id },
        data: { totalRewardsGranted: { increment: campaign.rewardAmount } },
      });

      rewardGranted = true;
    }
  }

  // Notify ambassador
  if (link.ambassadorId) {
    await db.ambassadorNotification.create({
      data: {
        ambassadorId: link.ambassadorId,
        type: "new_referral",
        title: "New referral registered!",
        body: `A new customer just signed up using your referral link${campaign ? ` for the "${campaign.name}" campaign` : ""}.`,
      },
    });
  }

  // Send confirmation SMS to customer
  try {
    if (campaign) {
      let rewardMsg = "";
      if (campaign.rewardType === "loyalty_points") rewardMsg = `You received ${campaign.rewardAmount.toLocaleString()} DADA HOUSE Reward Points!`;
      else if (campaign.rewardType === "promo_credit") rewardMsg = `You have $${campaign.rewardAmount.toFixed(2)} in DADA HOUSE service credit!`;
      else if (campaign.rewardType === "fixed_discount") rewardMsg = `You have a $${campaign.rewardAmount.toFixed(2)} discount on your first service!`;
      else if (campaign.rewardType === "percentage_discount") rewardMsg = `You have ${campaign.rewardAmount}% off your first service!`;

      await sendOutboundSms(e164,
        `Welcome to DADA HOUSE, ${firstName}! 🏠 ${rewardMsg} Book your service: (844) 928-0875 or dada-house.com`
      );
    }
  } catch { /* non-fatal */ }

  return NextResponse.json({
    success: true,
    firstName,
    isExisting,
    rewardGranted,
    rewardType,
    rewardAmount,
    campaign: campaign ? { name: campaign.name, publicHeadline: campaign.publicHeadline } : null,
  });
}
