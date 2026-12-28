import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createHash, randomBytes } from "crypto";
import { ContractStatus } from "@/lib/generated/prisma/client";
import { resend, FROM_EMAIL } from "@/lib/resend";
import { sendSMS } from "@/lib/twilio";
import { nextCallNumber } from "@/lib/dispatch";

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
  const baseUrl = process.env.NEXTAUTH_URL ?? process.env.NEXT_PUBLIC_URL ?? "https://dada-house.vercel.app";
  const printUrl = `${baseUrl}/print/smart-contract/${contractId}`;
  const confirmationEmail = tokenRecord.signerEmail || contract.customerEmail || "";
  if (confirmationEmail) try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: confirmationEmail,
      subject: `✅ Contract Signed — ${contract.contractNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #0A1628; padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 20px;">DADA HOUSE LLC</h1>
            <p style="color: #93c5fd; margin: 4px 0 0; font-size: 13px;">Home Services Contractor</p>
          </div>
          <div style="padding: 32px 24px;">
            <div style="background: #f0fdf4; border: 2px solid #86efac; border-radius: 8px; padding: 20px; text-align: center; margin-bottom: 24px;">
              <p style="color: #166534; font-weight: bold; font-size: 18px; margin: 0;">✅ Contract Signed Successfully</p>
            </div>
            <p style="color: #374151;">Hello <strong>${tokenRecord.signerName}</strong>,</p>
            <p style="color: #374151;">Thank you for signing contract <strong>${contract.contractNumber}</strong> for <strong>${contract.projectName}</strong> at ${contract.projectAddress}.</p>
            <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin: 20px 0;">
              <table style="width:100%; font-size:13px; color:#374151; border-collapse:collapse;">
                <tr><td style="padding:4px 0; color:#6b7280;">Contract</td><td style="padding:4px 0; font-weight:bold; text-align:right;">${contract.contractNumber}</td></tr>
                <tr><td style="padding:4px 0; color:#6b7280;">Project</td><td style="padding:4px 0; font-weight:bold; text-align:right;">${contract.projectName}</td></tr>
                <tr><td style="padding:4px 0; color:#6b7280;">Signed by</td><td style="padding:4px 0; font-weight:bold; text-align:right;">${typedName || tokenRecord.signerName}</td></tr>
                <tr><td style="padding:4px 0; color:#6b7280;">Date &amp; Time</td><td style="padding:4px 0; font-weight:bold; text-align:right;">${signedAt.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}</td></tr>
                <tr style="border-top:1px solid #e5e7eb;"><td style="padding:8px 0 4px; color:#6b7280; font-weight:bold;">Total Amount</td><td style="padding:8px 0 4px; font-weight:bold; color:#F97316; font-size:15px; text-align:right;">$${Number(contract.total).toFixed(2)}</td></tr>
              </table>
            </div>
            ${allSigned
              ? `<p style="color:#166534; font-weight:bold; background:#f0fdf4; padding:12px; border-radius:6px;">All parties have signed. Work can now be scheduled to begin.</p>`
              : `<p style="color:#92400e; background:#fffbeb; padding:12px; border-radius:6px;">We are waiting for the remaining parties to sign before work can begin.</p>`}
            <div style="text-align:center; margin: 28px 0;">
              <a href="${printUrl}" style="background:#1B3FA8; color:white; padding:14px 32px; border-radius:8px; text-decoration:none; font-weight:bold; font-size:15px; display:inline-block;">
                📄 View &amp; Download Your Signed Contract
              </a>
              <p style="color:#9ca3af; font-size:12px; margin-top:10px;">Opens the contract — use your browser's Print → Save as PDF to save a copy.</p>
            </div>
            <p style="color:#9ca3af; font-size:12px; margin-top:24px; border-top:1px solid #f3f4f6; padding-top:16px;">
              Questions? Contact DADA HOUSE at <a href="mailto:info@dada-house.com" style="color:#1B3FA8;">info@dada-house.com</a> or (844) 928-0875.<br>
              If you did not sign this contract, please contact us immediately.
            </p>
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
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:#0A1628;padding:20px 24px;"><h2 style="color:white;margin:0;font-size:18px;">🎉 Contract Fully Signed — ${contract.contractNumber}</h2></div>
            <div style="padding:24px;">
              <p>Contract <strong>${contract.contractNumber}</strong> for <strong>${contract.projectName}</strong> has been fully signed by all parties.</p>
              <p><strong>Customer:</strong> ${contract.customerName}</p>
              <p><strong>Total:</strong> $${Number(contract.total).toFixed(2)}</p>
              <p><strong>Signed:</strong> ${signedAt.toLocaleDateString("en-US", { year:"numeric", month:"long", day:"numeric", hour:"2-digit", minute:"2-digit" })}</p>
              <p style="color:#166534;font-weight:bold;">Work is now authorized to begin.</p>
              <a href="${printUrl}" style="display:inline-block;margin-top:12px;background:#1B3FA8;color:white;padding:10px 24px;border-radius:6px;text-decoration:none;font-weight:bold;">View Signed Contract</a>
            </div>
          </div>
        `,
      });
    } catch (err) {
      console.error("Failed to send admin notification:", err);
    }

    // Auto-create a job appointment and notify the assigned technician
    try {
      const fullContract = await db.smartContract.findUnique({
        where: { id: contractId },
        select: {
          technicianId: true, customerPhone: true, customerEmail: true,
          projectAddress: true, categories: true, customerId: true,
          projectName: true, contractNumber: true, customerName: true,
        },
      });

      if (fullContract?.technicianId) {
        const tech = await db.user.findUnique({
          where: { id: fullContract.technicianId },
          select: { name: true, email: true, phone: true },
        });

        const jobNumber = await nextCallNumber();
        const cats = Array.isArray(fullContract.categories) ? (fullContract.categories as string[]) : [];
        const serviceLabel = cats.length > 0 ? cats[0] : fullContract.projectName;

        const newAppt = await db.appointment.create({
          data: {
            appointmentNumber: jobNumber,
            name: fullContract.customerName,
            phone: fullContract.customerPhone ?? "",
            email: fullContract.customerEmail ?? "",
            address: fullContract.projectAddress,
            service: serviceLabel,
            description: `${fullContract.projectName} — from signed contract ${fullContract.contractNumber}`,
            technicianId: fullContract.technicianId,
            customerId: fullContract.customerId ?? null,
            source: "contract",
            status: "CONFIRMED",
            notes: `Auto-created from signed contract ${fullContract.contractNumber}`,
            confirmationToken: randomBytes(32).toString("hex"),
          },
        });

        // Link contract → new appointment
        await db.smartContract.update({
          where: { id: contractId },
          data: { appointmentId: newAppt.id },
        });

        // Notify technician by SMS
        if (tech?.phone) {
          await sendSMS(
            tech.phone,
            `New Job Assigned!\nContract ${fullContract.contractNumber} has been signed.\nCustomer: ${fullContract.customerName}\nAddress: ${fullContract.projectAddress}\nJob #${jobNumber}`
          );
        }

        // Notify technician by email
        if (tech?.email) {
          await resend.emails.send({
            from: FROM_EMAIL,
            to: tech.email,
            subject: `New Job Assignment — ${fullContract.contractNumber} · Job #${jobNumber}`,
            html: `
              <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
                <div style="background:#0A1628;padding:20px 24px;">
                  <h2 style="color:white;margin:0;font-size:18px;">New Job Assignment</h2>
                  <p style="color:#93c5fd;margin:4px 0 0;font-size:13px;">DADA HOUSE LLC</p>
                </div>
                <div style="padding:24px;">
                  <p>Hi <strong>${tech.name ?? "Technician"}</strong>,</p>
                  <p>A contract has been signed and a new job has been assigned to you.</p>
                  <table style="width:100%;border-collapse:collapse;font-size:14px;margin:16px 0;">
                    <tr style="background:#f9fafb;"><td style="padding:8px 12px;color:#6b7280;width:40%">Job #</td><td style="padding:8px 12px;font-weight:bold;">${jobNumber}</td></tr>
                    <tr><td style="padding:8px 12px;color:#6b7280;">Contract</td><td style="padding:8px 12px;font-weight:bold;">${fullContract.contractNumber}</td></tr>
                    <tr style="background:#f9fafb;"><td style="padding:8px 12px;color:#6b7280;">Customer</td><td style="padding:8px 12px;">${fullContract.customerName}</td></tr>
                    <tr><td style="padding:8px 12px;color:#6b7280;">Service</td><td style="padding:8px 12px;">${serviceLabel}</td></tr>
                    <tr style="background:#f9fafb;"><td style="padding:8px 12px;color:#6b7280;">Address</td><td style="padding:8px 12px;">${fullContract.projectAddress}</td></tr>
                  </table>
                  <p style="color:#166534;background:#f0fdf4;padding:12px;border-radius:6px;font-weight:bold;">The contract is fully signed. Work is now authorized to begin.</p>
                  <p style="color:#6b7280;font-size:12px;margin-top:16px;">Log in to your DADA HOUSE dashboard to view the full job details.</p>
                </div>
              </div>
            `,
          });
        }
      }
    } catch (err) {
      console.error("Failed to create job from signed contract:", err);
    }
  }

  return NextResponse.json({ success: true, allSigned, status: newStatus });
}
