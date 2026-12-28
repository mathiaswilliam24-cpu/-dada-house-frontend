import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createHash } from "crypto";
import { ContractStatus } from "@/lib/generated/prisma/client";
import { resend, FROM_EMAIL } from "@/lib/resend";

type Params = { params: Promise<{ token: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { token } = await params;
  const body = await req.json();

  // Hash and look up token
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const tokenRecord = await db.contractSignatureToken.findUnique({
    where: { tokenHash },
    include: { contract: { include: { signers: true } } },
  });

  if (!tokenRecord) return NextResponse.json({ error: "Invalid signing link" }, { status: 404 });
  if (!tokenRecord.contract || !tokenRecord.contractId) {
    return NextResponse.json({ error: "Contract not found" }, { status: 404 });
  }
  const contract = tokenRecord.contract;
  const contractId = tokenRecord.contractId;
  if (new Date() > tokenRecord.expiresAt) return NextResponse.json({ error: "Signing link has expired" }, { status: 410 });
  if (tokenRecord.usedAt) return NextResponse.json({ error: "This contract has already been signed" }, { status: 409 });
  if (["VOIDED", "DECLINED", "EXPIRED"].includes(contract.status)) {
    return NextResponse.json({ error: "Contract is no longer active" }, { status: 409 });
  }

  if (!body.consent || !body.terms) {
    return NextResponse.json({ error: "You must check both consent boxes" }, { status: 400 });
  }

  const typedName: string = body.typedName ?? "";

  // Record the signature and mark token used
  const ipAddress = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "unknown";
  const userAgent = req.headers.get("user-agent") ?? "unknown";
  const signedAt = new Date();

  await db.contractSignatureToken.update({
    where: { id: tokenRecord.id },
    data: {
      usedAt: signedAt,
      ipAddress,
      userAgent,
      typedName,
    },
  });

  // Check if all signers have signed — look at all tokens for this contract
  const allTokens = await db.contractSignatureToken.findMany({
    where: { contractId },
  });
  const allSigned = allTokens.every((t) => !!t.usedAt);

  const newStatus = allSigned ? ContractStatus.SIGNED : ContractStatus.PARTIALLY_SIGNED;

  await db.smartContract.update({
    where: { id: contractId },
    data: {
      status: newStatus,
      ...(allSigned && { signedAt }),
    },
  });

  // Log audit event
  await db.contractAuditEvent.create({
    data: {
      contractId,
      eventType: "CONTRACT_SIGNED",
      description: `${tokenRecord.signerName} (${tokenRecord.signerRole}) signed the contract electronically`,
      userRole: tokenRecord.signerRole ?? "Customer",
      ipAddress,
      userAgent,
      metadata: {
        signerEmail: tokenRecord.signerEmail,
        typedName,
        allSigned,
        tokenId: tokenRecord.id,
      },
    },
  });

  // Send confirmation email to signer
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: tokenRecord.signerEmail,
      subject: `Contract Signed — ${contract.contractNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #0A1628; padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 20px;">DADA HOUSE LLC</h1>
          </div>
          <div style="padding: 32px 24px;">
            <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; text-align: center; margin-bottom: 24px;">
              <p style="color: #166534; font-weight: bold; font-size: 16px; margin: 0;">✅ Your signature has been recorded</p>
            </div>
            <p>Hello ${tokenRecord.signerName},</p>
            <p>Thank you for signing contract <strong>${contract.contractNumber}</strong> for <strong>${contract.projectName}</strong>.</p>
            <p><strong>Signed on:</strong> ${signedAt.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
            <p><strong>Contract Total:</strong> $${Number(contract.total).toFixed(2)}</p>
            ${allSigned ? `<p style="color: #166534; font-weight: bold;">All parties have signed. Work can now be authorized to begin.</p>` : `<p>We are waiting for the remaining parties to sign.</p>`}
            <p style="color: #9ca3af; font-size: 12px; margin-top: 32px;">If you did not sign this contract, please contact us immediately at info@dada-house.com</p>
          </div>
        </div>
      `,
    });
  } catch (err) {
    console.error("Failed to send signing confirmation:", err);
  }

  // Notify admin if fully signed
  if (allSigned) {
    try {
      const adminEmail = process.env.ADMIN_EMAIL ?? "admin@dada-house.com";
      await resend.emails.send({
        from: FROM_EMAIL,
        to: adminEmail,
        subject: `🎉 Contract Fully Signed — ${contract.contractNumber}`,
        html: `
          <p>Contract <strong>${contract.contractNumber}</strong> for <strong>${contract.projectName}</strong> has been fully signed by all parties.</p>
          <p>Customer: ${contract.customerName}</p>
          <p>Total: $${Number(contract.total).toFixed(2)}</p>
          <p>Work authorization status: AUTHORIZED — work can begin.</p>
        `,
      });
    } catch (err) {
      console.error("Failed to send admin notification:", err);
    }
  }

  return NextResponse.json({ success: true, allSigned, status: newStatus });
}
