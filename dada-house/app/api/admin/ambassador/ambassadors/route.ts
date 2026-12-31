import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { generateReferralCode } from "@/lib/ambassador";
import { z } from "zod";
import { randomBytes } from "crypto";

export const dynamic = "force-dynamic";

const BASE_URL = process.env.NEXTAUTH_URL ?? "https://dada-house.com";

const createSchema = z.object({
  firstName:          z.string().min(1),
  lastName:           z.string().min(1),
  email:              z.string().email(),
  phone:              z.string().optional(),
  companyName:        z.string().optional(),
  address:            z.string().optional(),
  city:               z.string().optional(),
  state:              z.string().optional(),
  country:            z.string().optional(),
  ambassadorType:     z.string().optional(),
  commissionRate:     z.number().min(0).max(100).optional(),
  commissionDuration: z.string().optional(),
  payoutMethod:       z.string().optional(),
  internalNotes:      z.string().optional(),
  referralCode:       z.string().optional(),
  campaignId:         z.string().optional(),
  sendInvite:         z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const q = searchParams.get("q");

  const ambassadors = await db.ambassador.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(q ? {
        OR: [
          { firstName: { contains: q, mode: "insensitive" } },
          { lastName: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      } : {}),
    },
    include: {
      _count: { select: { attributions: true, commissions: true } },
      referralLinks: { take: 1, orderBy: { createdAt: "asc" }, select: { code: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ ambassadors });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data", details: parsed.error.flatten() }, { status: 400 });

  const d = parsed.data;

  // Check email uniqueness
  const existing = await db.ambassador.findUnique({ where: { email: d.email } });
  if (existing) return NextResponse.json({ error: "An ambassador with this email already exists." }, { status: 409 });

  // Generate referral code
  const code = d.referralCode ?? await generateReferralCode(d.firstName, d.lastName);

  // Invite token for portal activation
  const inviteToken = randomBytes(24).toString("hex");
  const inviteExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const ambassador = await db.ambassador.create({
    data: {
      firstName: d.firstName,
      lastName: d.lastName,
      email: d.email,
      phone: d.phone,
      companyName: d.companyName,
      address: d.address,
      city: d.city,
      state: d.state,
      country: d.country ?? "US",
      ambassadorType: d.ambassadorType ?? "Individual",
      commissionRate: d.commissionRate ?? 5.0,
      commissionDuration: d.commissionDuration ?? "lifetime",
      payoutMethod: d.payoutMethod,
      internalNotes: d.internalNotes,
      inviteToken,
      inviteExpiresAt,
      invitedAt: new Date(),
    },
  });

  // Create the first referral link (uses the referral code)
  const referralLink = await db.referralLink.create({
    data: {
      code,
      ambassadorId: ambassador.id,
      campaignId: d.campaignId,
      label: "Primary Link",
    },
  });

  // Audit log
  await db.ambassadorAuditLog.create({
    data: {
      ambassadorId: ambassador.id,
      actorId: auth.id,
      action: "CREATED",
      after: { firstName: ambassador.firstName, lastName: ambassador.lastName, email: ambassador.email, commissionRate: ambassador.commissionRate },
    },
  });

  // Send invitation if requested
  if (d.sendInvite && d.phone) {
    try {
      const { sendSMS } = await import("@/lib/twilio");
      const activateUrl = `${BASE_URL}/ambassador/activate?token=${inviteToken}`;
      const refUrl = `${BASE_URL}/rewards/${code}`;
      await sendSMS(d.phone,
        `Welcome to the DADA HOUSE Ambassador Program, ${d.firstName}! 🏠\n` +
        `Your referral link: ${refUrl}\n` +
        `Your referral code: ${code}\n` +
        `Commission: ${ambassador.commissionRate}%\n` +
        `Activate your portal: ${activateUrl}`
      );
    } catch { /* non-fatal */ }
  }

  if (d.sendInvite) {
    try {
      const { resend, FROM_EMAIL } = await import("@/lib/resend");
      const { ambassadorInviteHtml } = await import("@/lib/ambassador-emails");
      const activateUrl = `${BASE_URL}/ambassador/activate?token=${inviteToken}`;
      const refUrl = `${BASE_URL}/rewards/${code}`;
      await resend.emails.send({
        from: FROM_EMAIL,
        to: d.email,
        subject: `You're a DADA HOUSE Brand Ambassador, ${d.firstName}! 🏠`,
        html: ambassadorInviteHtml({
          firstName: d.firstName,
          lastName: d.lastName,
          email: d.email,
          referralCode: code,
          commissionRate: ambassador.commissionRate,
          activateUrl,
          referralUrl: refUrl,
        }),
      });
    } catch { /* non-fatal */ }
  }

  return NextResponse.json({ ambassador, referralLink }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id, ...updates } = await req.json();
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const before = await db.ambassador.findUnique({ where: { id } });
  if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Track commission rate change
  if (updates.commissionRate !== undefined && updates.commissionRate !== before.commissionRate) {
    await db.commissionRateHistory.create({
      data: {
        ambassadorId: id,
        oldRate: before.commissionRate,
        newRate: updates.commissionRate,
        effectiveAt: new Date(),
        changedBy: auth.id,
        notes: updates.rateChangeNotes,
      },
    });

    // Notify ambassador
    const isIncrease = updates.commissionRate > before.commissionRate;
    await db.ambassadorNotification.create({
      data: {
        ambassadorId: id,
        type: "rate_changed",
        title: isIncrease ? "Great news! Your commission rate increased" : "Commission rate update",
        body: isIncrease
          ? `Your DADA HOUSE Ambassador commission rate has increased from ${before.commissionRate}% to ${updates.commissionRate}%. Starting now, you earn ${updates.commissionRate}% on every eligible payment from your referred customers.`
          : `Your commission rate has changed from ${before.commissionRate}% to ${updates.commissionRate}%. This applies to future payments only. All previously earned commissions remain unchanged.`,
      },
    });

    if (before.phone) {
      try {
        const { sendSMS } = await import("@/lib/twilio");
        await sendSMS(before.phone,
          isIncrease
            ? `🎉 DADA HOUSE: Your ambassador commission rate increased from ${before.commissionRate}% to ${updates.commissionRate}%! Future referral payments now earn ${updates.commissionRate}%.`
            : `DADA HOUSE: Your commission rate has been updated from ${before.commissionRate}% to ${updates.commissionRate}%. This applies to future payments only.`
        );
      } catch { /* non-fatal */ }
    }

    if (before.email) {
      try {
        const { resend, FROM_EMAIL } = await import("@/lib/resend");
        const { commissionRateChangedHtml, getPortalUrl } = await import("@/lib/ambassador-emails");
        await resend.emails.send({
          from: FROM_EMAIL,
          to: before.email,
          subject: isIncrease
            ? `🚀 Your commission rate increased to ${updates.commissionRate}% — DADA HOUSE`
            : `Commission rate update — DADA HOUSE`,
          html: commissionRateChangedHtml({
            firstName: before.firstName,
            oldRate: before.commissionRate,
            newRate: updates.commissionRate,
            portalUrl: getPortalUrl(),
          }),
        });
      } catch { /* non-fatal */ }
    }
  }

  const { rateChangeNotes: _, ...cleanUpdates } = updates;
  const ambassador = await db.ambassador.update({ where: { id }, data: cleanUpdates });

  await db.ambassadorAuditLog.create({
    data: {
      ambassadorId: id,
      actorId: auth.id,
      action: updates.status === "SUSPENDED" ? "SUSPENDED" : updates.commissionRate !== before.commissionRate ? "RATE_CHANGED" : "UPDATED",
      before: { ...before },
      after: { ...ambassador },
    },
  });

  return NextResponse.json({ ambassador });
}
