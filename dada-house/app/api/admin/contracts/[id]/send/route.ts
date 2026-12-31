import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { logContractEvent } from "@/lib/contracts";
import { ContractStatus } from "@/lib/generated/prisma/client";
import { randomBytes, createHash } from "crypto";
import { resend, FROM_EMAIL } from "@/lib/resend";
import { sendSMS } from "@/lib/twilio";
import { sendOutboundSms } from "@/lib/messaging";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"];
  if (!ADMIN_ROLES.includes(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const contract = await db.smartContract.findUnique({
    where: { id },
    include: { signers: true },
  });
  if (!contract) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!contract.contractText && !contract.contractHtml) {
    return NextResponse.json({ error: "Contract has no text. Generate with AI first." }, { status: 400 });
  }

  // Recipients from request body, or default to contract customer
  const recipients: Array<{ name: string; email: string; phone?: string; role: string; sendSms?: boolean }> = body.recipients ?? [
    { name: contract.customerName, email: contract.customerEmail ?? "", phone: contract.customerPhone ?? "", role: "Customer", sendSms: false },
  ];

  const baseUrl = process.env.NEXTAUTH_URL ?? process.env.NEXT_PUBLIC_URL ?? "https://dada-house.vercel.app";
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const tokenRecords: Array<{ tokenId: string; email: string; phone?: string; signingUrl: string; smsResult?: string }> = [];
  const channels: string[] = [];

  for (const recipient of recipients) {
    if (!recipient.email && !recipient.phone) continue;

    // Generate a single secure token for this recipient (shared across email + SMS)
    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");

    const tokenRecord = await db.contractSignatureToken.create({
      data: {
        contractId: id,
        signerEmail: recipient.email || "",
        signerName: recipient.name,
        signerRole: recipient.role,
        tokenHash,
        expiresAt,
        ipAddress: req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? null,
      },
    });

    const signingUrl = `${baseUrl}/sign/${rawToken}`;

    // ── Send Email ──────────────────────────────────────────────
    if (recipient.email) {
      let emailError: string | null = null;
      try {
        const emailResult = await resend.emails.send({
          from: FROM_EMAIL,
          to: recipient.email,
          subject: `Action Required: Please sign your contract — ${contract.contractNumber}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background: #0A1628; padding: 24px; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 20px;">DADA HOUSE LLC</h1>
                <p style="color: #93c5fd; margin: 4px 0 0; font-size: 13px;">Home Services Contractor</p>
              </div>
              <div style="padding: 32px 24px;">
                <p style="color: #374151; font-size: 15px;">Hello ${recipient.name},</p>
                <p style="color: #374151;">Your contract <strong>${contract.contractNumber}</strong> for <strong>${contract.projectName}</strong> at <strong>${contract.projectAddress}</strong> is ready for your electronic signature.</p>
                <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin: 20px 0;">
                  <p style="margin: 0 0 8px; color: #6b7280; font-size: 13px;">Contract Summary</p>
                  <p style="margin: 0; font-size: 14px; color: #111827;"><strong>${contract.projectName}</strong></p>
                  <p style="margin: 4px 0 0; font-size: 13px; color: #374151;">Total: <strong>$${Number(contract.total).toFixed(2)}</strong></p>
                </div>
                <div style="text-align: center; margin: 32px 0;">
                  <a href="${signingUrl}" style="background: #F97316; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px; display: inline-block;">
                    Review &amp; Sign Contract
                  </a>
                </div>
                <p style="color: #9ca3af; font-size: 12px; text-align: center;">This link expires in 7 days. Do not share it with others.</p>
                <p style="color: #9ca3af; font-size: 12px; text-align: center;">If you did not request this, please contact us at <a href="mailto:info@dada-house.com" style="color: #1B3FA8;">info@dada-house.com</a></p>
              </div>
            </div>
          `,
        });
        if (emailResult.error) {
          emailError = `Resend error: ${emailResult.error.message ?? JSON.stringify(emailResult.error)}`;
          console.error("Resend returned error:", emailResult.error);
        } else {
          channels.push("email");
        }
      } catch (err) {
        emailError = err instanceof Error ? err.message : String(err);
        console.error("Failed to send signing email:", err);
      }

      if (emailError) {
        return NextResponse.json({
          error: `Email failed: ${emailError}. Check RESEND_API_KEY and that the FROM domain is verified in Resend.`,
        }, { status: 500 });
      }
    }

    // ── Send SMS ───────────────────────────────────────────────
    let smsResult: string | undefined;
    if (recipient.sendSms && recipient.phone) {
      try {
        const smsBody =
          `DADA HOUSE: Hi ${recipient.name}, your contract ${contract.contractNumber} is ready to sign.\n` +
          `Tap the link to review & sign: ${signingUrl}\n` +
          `(Link expires in 7 days)`;
        await sendOutboundSms(recipient.phone, smsBody);
        smsResult = "sms";
        channels.push(smsResult);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("SMS send failed:", msg);
        // SMS failure is non-fatal — email already went through; just note it
        smsResult = `failed: ${msg}`;
      }
    }

    tokenRecords.push({ tokenId: tokenRecord.id, email: recipient.email, phone: recipient.phone, signingUrl, smsResult });
  }

  await db.smartContract.update({
    where: { id },
    data: { status: ContractStatus.SENT, sentAt: new Date(), expiresAt },
  });

  await logContractEvent({
    contractId: id,
    eventType: "CONTRACT_SENT_FOR_SIGNATURE",
    description: `Contract sent via ${channels.join(" + ") || "unknown"} to ${recipients.map((r) => r.email || r.phone).join(", ")}`,
    userId: session.user.id,
    userName: session.user.name ?? session.user.email ?? "Admin",
    userRole: session.user.role,
  });

  return NextResponse.json({ success: true, tokens: tokenRecords, channels });
}
