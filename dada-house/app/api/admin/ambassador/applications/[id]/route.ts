import { NextRequest, NextResponse, after } from "next/server";
import { z } from "zod";
import { randomBytes } from "crypto";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { generateReferralCode } from "@/lib/ambassador";
import { sendSMS } from "@/lib/twilio";
import { resend, FROM_EMAIL } from "@/lib/resend";
import { ambassadorWelcomeHtml, getPortalUrl } from "@/lib/ambassador-emails";

const schema = z.object({
  action: z.enum(["APPROVE", "REJECT", "REQUEST_INFO"]),
  rejectionReason: z.string().optional(),
  additionalInfoRequest: z.string().optional(),
  adminNotes: z.string().optional(),
  commissionRate: z.number().min(0).max(100).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  const data = parsed.data;

  const application = await db.ambassadorApplication.findUnique({ where: { id } });
  if (!application) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (application.status === "APPROVED") {
    return NextResponse.json({ error: "Application already approved" }, { status: 409 });
  }

  if (data.action === "REJECT") {
    const updated = await db.ambassadorApplication.update({
      where: { id },
      data: {
        status: "REJECTED",
        rejectionReason: data.rejectionReason,
        adminNotes: data.adminNotes,
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
      },
    });

    after(async () => {
      try {
        await resend.emails.send({
          from: FROM_EMAIL,
          to: application.email,
          subject: "DADA HOUSE — Ambassador Application Update",
          html: rejectionHtml(application.firstName, data.rejectionReason),
        });
      } catch {}
    });

    return NextResponse.json({ success: true, application: updated });
  }

  if (data.action === "REQUEST_INFO") {
    const updated = await db.ambassadorApplication.update({
      where: { id },
      data: {
        status: "ADDITIONAL_INFO_REQUIRED",
        additionalInfoRequest: data.additionalInfoRequest,
        adminNotes: data.adminNotes,
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
      },
    });

    after(async () => {
      try {
        await resend.emails.send({
          from: FROM_EMAIL,
          to: application.email,
          subject: "DADA HOUSE — Additional Information Needed",
          html: infoRequestHtml(application.firstName, data.additionalInfoRequest ?? ""),
        });
      } catch {}
    });

    return NextResponse.json({ success: true, application: updated });
  }

  // --- APPROVE ---
  // Check if ambassador already exists for this email
  const existingAmb = await db.ambassador.findUnique({ where: { email: application.email } });
  if (existingAmb) {
    // Link application to existing ambassador
    await db.ambassadorApplication.update({
      where: { id },
      data: { status: "APPROVED", reviewedBy: session.user.id, reviewedAt: new Date() },
    });
    return NextResponse.json({ success: true, ambassadorId: existingAmb.id });
  }

  // Generate referral code and link
  const code = await generateReferralCode(application.firstName, application.lastName);

  // Generate invite token for portal activation
  const inviteToken = randomBytes(32).toString("hex");
  const inviteExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

  // Determine commission rate
  const defaultRateSetting = await db.setting.findUnique({ where: { key: "ambassador.defaultCommissionRate" } });
  const commissionRate = data.commissionRate ?? parseFloat(defaultRateSetting?.value ?? "5");

  // Link to existing user if found
  const existingUser = application.existingUserId
    ? await db.user.findUnique({ where: { id: application.existingUserId }, select: { id: true, role: true } })
    : await db.user.findUnique({ where: { email: application.email }, select: { id: true, role: true } });

  // Build QR data URL using external API (stored as the API URL)
  const baseUrl = process.env.NEXTAUTH_URL ?? "https://dada-house.com";
  const referralUrl = `${baseUrl}/claim?ref=${code}`;

  const ambassador = await db.$transaction(async (tx) => {
    const amb = await tx.ambassador.create({
      data: {
        firstName: application.firstName,
        lastName: application.lastName,
        email: application.email,
        phone: application.phone,
        city: application.city,
        state: application.state,
        status: "ACTIVE",
        commissionRate,
        inviteToken,
        inviteExpiresAt,
        invitedAt: new Date(),
        applicationId: application.id,
        userId: existingUser?.id ?? null,
        qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(referralUrl)}`,
      },
    });

    // Create referral link
    await tx.referralLink.create({
      data: {
        code,
        ambassadorId: amb.id,
        label: `${application.firstName} ${application.lastName} — Primary`,
        status: "ACTIVE",
      },
    });

    // If linked user: set AMBASSADOR role
    if (existingUser && existingUser.role !== "ADMIN") {
      await tx.user.update({
        where: { id: existingUser.id },
        data: { role: "AMBASSADOR" },
      });
    }

    // Update application
    await tx.ambassadorApplication.update({
      where: { id },
      data: {
        status: "APPROVED",
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
        adminNotes: data.adminNotes,
      },
    });

    // Set up mentor relationship if referred by an ambassador
    if (application.referringAmbassadorId) {
      await tx.ambassadorMentorRelationship.create({
        data: {
          ambassadorId: amb.id,
          mentorId: application.referringAmbassadorId,
          status: "ACTIVE",
        },
      });
    }

    return amb;
  });

  // Read promo credit amount from settings
  const promoCreditSetting = await db.setting.findUnique({ where: { key: "ambassador.promoCredit" } });
  const promoCredit = promoCreditSetting?.value ? `$${promoCreditSetting.value}` : "$200";

  // Post-response welcome package (after keeps serverless alive until done)
  after(async () => {
    try {
      const activationUrl = `${baseUrl}/ambassador/activate?token=${inviteToken}`;
      const portalOrActivationUrl = existingUser
        ? `${baseUrl}/ambassador`
        : activationUrl;
      await resend.emails.send({
        from: FROM_EMAIL,
        to: application.email,
        subject: "🎉 Welcome to the DADA HOUSE Ambassador Program!",
        html: ambassadorWelcomeHtml({
          firstName: application.firstName,
          referralCode: code,
          referralUrl,
          portalUrl: portalOrActivationUrl,
        }),
      });
    } catch {}
    try {
      if (application.phone) {
        await sendSMS(
          application.phone,
          `🎉 Congratulations ${application.firstName}! You've been approved as a DADA HOUSE Ambassador! Your referral code is ${code}. Share: ${referralUrl}`
        );
        await new Promise((r) => setTimeout(r, 3000));
        await sendSMS(
          application.phone,
          `📲 Here's a message you can share right now:\n\n🏠 Happy New Year 2027! DADA HOUSE is offering a ${promoCredit} NEW YEAR CREDIT to all new customers! 🎉 Expert services: Remodeling, Handyman, HVAC & more. Earn reward credits & points every time you book a service! 💰 Book now: ${baseUrl} — Use code ${code} to claim your ${promoCredit} credit!`
        );
      }
    } catch {}
  });

  return NextResponse.json({ success: true, ambassador: { id: ambassador.id, referralCode: code } });
}

function rejectionHtml(firstName: string, reason?: string): string {
  return `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;background:#f4f7fb;margin:0;padding:40px 16px">
<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden">
<div style="background:linear-gradient(135deg,#1B3FA8,#0D1D5E);padding:32px;text-align:center">
<div style="color:#F7921A;font-size:24px;font-weight:900">DADA HOUSE</div>
</div>
<div style="padding:32px">
<p style="font-size:16px;color:#1a1a1a">Hi ${firstName},</p>
<p style="font-size:15px;color:#444;line-height:1.6">Thank you for your interest in the DADA HOUSE Ambassador Program. After reviewing your application, we're unable to approve it at this time.</p>
${reason ? `<p style="font-size:15px;color:#444;line-height:1.6"><strong>Reason:</strong> ${reason}</p>` : ""}
<p style="font-size:15px;color:#444;line-height:1.6">You're welcome to reapply in the future. Thank you for your continued support of DADA HOUSE!</p>
</div></div></body></html>`;
}

function infoRequestHtml(firstName: string, request: string): string {
  return `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;background:#f4f7fb;margin:0;padding:40px 16px">
<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden">
<div style="background:linear-gradient(135deg,#1B3FA8,#0D1D5E);padding:32px;text-align:center">
<div style="color:#F7921A;font-size:24px;font-weight:900">DADA HOUSE</div>
</div>
<div style="padding:32px">
<p style="font-size:16px;color:#1a1a1a">Hi ${firstName},</p>
<p style="font-size:15px;color:#444;line-height:1.6">We're reviewing your ambassador application and need a bit more information before we can proceed.</p>
<div style="background:#f8f9ff;border-left:4px solid #1B3FA8;padding:16px;border-radius:0 8px 8px 0;margin:16px 0">
<p style="margin:0;font-size:15px;color:#1B3FA8">${request}</p>
</div>
<p style="font-size:15px;color:#444;line-height:1.6">Please reply to this email with the requested information. We look forward to welcoming you aboard!</p>
</div></div></body></html>`;
}
