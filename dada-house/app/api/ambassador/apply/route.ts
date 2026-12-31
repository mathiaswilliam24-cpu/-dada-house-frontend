import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendSMS } from "@/lib/twilio";
import { resend, FROM_EMAIL } from "@/lib/resend";

const schema = z.object({
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  email: z.string().email(),
  phone: z.string().min(7).max(20),
  state: z.string().min(2).max(50),
  city: z.string().min(1).max(100),
  zipCode: z.string().min(4).max(10),
  termsAccepted: z.literal(true),
  inviteToken: z.string().optional(),
  referralCode: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid data", details: parsed.error.flatten() }, { status: 400 });
  }
  const data = parsed.data;

  // Check program is enabled
  const programSetting = await db.setting.findUnique({ where: { key: "ambassador.programEnabled" } });
  if (programSetting?.value === "false") {
    return NextResponse.json({ error: "Ambassador program is currently closed." }, { status: 403 });
  }

  // Prevent duplicate applications
  const existing = await db.ambassador.findUnique({ where: { email: data.email } });
  if (existing) {
    return NextResponse.json({ error: "An ambassador account already exists for this email." }, { status: 409 });
  }
  const existingApp = await db.ambassadorApplication.findFirst({
    where: { email: data.email, status: { in: ["PENDING_APPROVAL", "ADDITIONAL_INFO_REQUIRED", "APPROVED"] } },
  });
  if (existingApp) {
    return NextResponse.json({ error: "An application from this email is already under review." }, { status: 409 });
  }

  // Resolve invite token and referring ambassador
  let referringAmbassadorId: string | undefined;
  let existingCustomerId: string | undefined;
  let existingUserId: string | undefined;
  let resolvedInviteToken: string | undefined;

  if (data.inviteToken) {
    const inviteApp = await db.ambassadorApplication.findUnique({
      where: { inviteToken: data.inviteToken },
    });
    if (inviteApp) {
      resolvedInviteToken = data.inviteToken;
    }
  }

  if (data.referralCode) {
    const refLink = await db.referralLink.findUnique({
      where: { code: data.referralCode },
      include: { ambassador: { select: { id: true } } },
    });
    if (refLink?.ambassador) referringAmbassadorId = refLink.ambassador.id;
  }

  // Find existing customer/user by email
  const existingCustomer = await db.customer.findFirst({
    where: { email: data.email },
    select: { id: true },
  });
  if (existingCustomer) existingCustomerId = existingCustomer.id;

  const existingUser = await db.user.findUnique({
    where: { email: data.email },
    select: { id: true },
  });
  if (existingUser) existingUserId = existingUser.id;

  // Check autoApproval setting
  const autoApprovalSetting = await db.setting.findUnique({ where: { key: "ambassador.autoApproval" } });
  const autoApproval = autoApprovalSetting?.value === "true";

  const application = await db.ambassadorApplication.create({
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      state: data.state,
      city: data.city,
      zipCode: data.zipCode,
      status: autoApproval ? "APPROVED" : "PENDING_APPROVAL",
      source: resolvedInviteToken ? "customer_invitation" : "web",
      inviteToken: resolvedInviteToken,
      referringAmbassadorId,
      existingCustomerId,
      existingUserId,
      termsAcceptedAt: new Date(),
      ipAddress: req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? undefined,
    },
  });

  // Fire-and-forget notifications
  void (async () => {
    try {
      // Confirmation email to applicant
      await resend.emails.send({
        from: FROM_EMAIL,
        to: data.email,
        subject: "DADA HOUSE — Your Ambassador Application is Under Review",
        html: applicationConfirmHtml(data.firstName, autoApproval),
      });
    } catch {}
    try {
      // Admin SMS
      const adminPhone = process.env.ADMIN_PHONE;
      if (adminPhone) {
        await sendSMS(
          adminPhone,
          `New ambassador application from ${data.firstName} ${data.lastName} (${data.email}). Review at /admin/ambassador/applications`
        );
      }
    } catch {}
  })();

  return NextResponse.json({ success: true, applicationId: application.id, autoApproved: autoApproval });
}

function applicationConfirmHtml(firstName: string, autoApproved: boolean): string {
  const statusMessage = autoApproved
    ? "Your application has been automatically approved! Check your inbox shortly for your ambassador welcome package."
    : "Our team will review your application within 1–2 business days. We'll contact you by email once a decision has been made.";

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f7fb;font-family:Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;max-width:600px">
<tr><td style="background:linear-gradient(135deg,#1B3FA8,#0D1D5E);padding:40px 32px;text-align:center">
<div style="color:#F7921A;font-size:28px;font-weight:900;letter-spacing:-0.5px">DADA HOUSE</div>
<div style="color:#fff;font-size:20px;font-weight:600;margin-top:8px">Application Received!</div>
</td></tr>
<tr><td style="padding:32px">
<p style="margin:0 0 16px;font-size:16px;color:#1a1a1a">Hi ${firstName},</p>
<p style="margin:0 0 16px;font-size:15px;color:#444;line-height:1.6">Thank you for applying to the <strong>DADA HOUSE Ambassador Program</strong>!</p>
<p style="margin:0 0 24px;font-size:15px;color:#444;line-height:1.6">${statusMessage}</p>
<p style="margin:0;font-size:14px;color:#888">Questions? Reply to this email or call us any time.</p>
</td></tr>
<tr><td style="background:#f8f9ff;padding:20px 32px;text-align:center;border-top:1px solid #e8ecf4">
<p style="margin:0;font-size:12px;color:#aaa">© ${new Date().getFullYear()} DADA HOUSE · Houston, TX</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}
