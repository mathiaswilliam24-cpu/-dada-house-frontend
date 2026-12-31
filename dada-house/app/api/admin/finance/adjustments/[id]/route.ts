import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import crypto from "crypto";
import { sendOutboundSms } from "@/lib/messaging";
import { resend, FROM_EMAIL } from "@/lib/resend";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const adjustment = await db.financialAdjustment.findUnique({
    where: { id },
    include: {
      customer: true,
      items: true,
      decisionRequests: { include: { decision: true }, orderBy: { createdAt: "desc" } },
    },
  });

  if (!adjustment) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(adjustment);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  const adjustment = await db.financialAdjustment.findUnique({
    where: { id },
    include: { customer: true },
  });
  if (!adjustment) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Status transition: DRAFT → PENDING_APPROVAL → APPROVED
  if (body.action === "submit_for_approval") {
    const updated = await db.financialAdjustment.update({
      where: { id },
      data: { status: "PENDING_APPROVAL" },
    });
    await db.financialAuditLog.create({
      data: { entity: "ADJUSTMENT", entityId: id, action: "SUBMITTED", description: "Submitted for approval", userId: session.user.id, userName: session.user.name ?? session.user.email },
    });
    return NextResponse.json(updated);
  }

  if (body.action === "approve") {
    await db.financialAdjustment.update({
      where: { id },
      data: { status: "APPROVED", approvedById: session.user.id, approvedByName: session.user.name ?? session.user.email, approvedAt: new Date() },
    });
    await db.financialAuditLog.create({
      data: { entity: "ADJUSTMENT", entityId: id, action: "APPROVED", description: "Adjustment approved", userId: session.user.id, userName: session.user.name ?? session.user.email },
    });

    // Automatically send decision request to customer right after approval
    if (adjustment.availableCredit > 0) {
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const hasPhone = !!adjustment.customer.phone && !adjustment.customer.phone.startsWith("+1_prospect_");
      const hasEmail = !!adjustment.customer.email;
      const sentVia: string[] = [...(hasPhone ? ["SMS"] : []), ...(hasEmail ? ["EMAIL"] : [])];

      if (sentVia.length > 0) {
        const request = await db.creditDecisionRequest.create({
          data: { adjustmentId: id, token, expiresAt, sentVia },
        });
        const decisionUrl = `${process.env.NEXTAUTH_URL ?? "https://dada-house.com"}/customer/credit-decision/${token}`;
        const customerName = `${adjustment.customer.firstName} ${adjustment.customer.lastName ?? ""}`.trim();

        if (hasPhone) {
          try {
            await sendOutboundSms(
              adjustment.customer.phone!,
              `Hi ${adjustment.customer.firstName}, DADA HOUSE has a credit of $${adjustment.availableCredit.toFixed(2)} for you. Click to choose how to use it: ${decisionUrl}`
            );
          } catch (e) { console.error("SMS send failed", e); }
        }
        if (hasEmail) {
          try {
            await resend.emails.send({
              from: FROM_EMAIL,
              to: adjustment.customer.email!,
              subject: `Your DADA HOUSE Credit: $${adjustment.availableCredit.toFixed(2)} Available`,
              html: `<p>Hi ${customerName},</p><p>Your adjustment has been approved. You have a credit of <strong>$${adjustment.availableCredit.toFixed(2)}</strong> available.</p><p><a href="${decisionUrl}" style="background:#0A1628;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;">View My Credit Options</a></p><p>This link expires in 7 days.</p><p>DADA HOUSE Team</p>`,
            });
          } catch (e) { console.error("Email send failed", e); }
        }

        await db.financialAdjustment.update({ where: { id }, data: { status: "DECISION_REQUESTED" } });
        await db.creditDecisionRequest.update({ where: { id: request.id }, data: { sentAt: new Date() } });
        await db.financialAuditLog.create({
          data: { entity: "ADJUSTMENT", entityId: id, action: "DECISION_REQUESTED", description: `Auto-sent after approval via ${sentVia.join(", ")}`, userId: session.user.id, userName: session.user.name ?? session.user.email },
        });
        return NextResponse.json({ status: "DECISION_REQUESTED", token, sentVia });
      }
    }

    return NextResponse.json({ status: "APPROVED" });
  }

  if (body.action === "send_decision_request") {
    if (!["APPROVED", "DECISION_REQUESTED"].includes(adjustment.status)) {
      return NextResponse.json({ error: "Adjustment must be approved first" }, { status: 400 });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    const sentVia: string[] = body.sentVia ?? ["EMAIL"];

    const request = await db.creditDecisionRequest.create({
      data: { adjustmentId: id, token, expiresAt, sentVia },
    });

    const decisionUrl = `${process.env.NEXTAUTH_URL ?? "https://your-domain.com"}/customer/credit-decision/${token}`;
    const customerName = `${adjustment.customer.firstName} ${adjustment.customer.lastName ?? ""}`.trim();

    // Send SMS
    if (sentVia.includes("SMS") && adjustment.customer.phone) {
      try {
        await sendOutboundSms(
          adjustment.customer.phone,
          `Hi ${adjustment.customer.firstName}, DADA HOUSE has a credit of $${adjustment.availableCredit.toFixed(2)} available for you. Choose how to use it: ${decisionUrl}`
        );
      } catch (e) { console.error("SMS send failed", e); }
    }

    // Send Email
    if (sentVia.includes("EMAIL") && adjustment.customer.email) {
      try {
        await resend.emails.send({
          from: FROM_EMAIL,
          to: adjustment.customer.email,
          subject: `Your DADA HOUSE Credit: $${adjustment.availableCredit.toFixed(2)} Available`,
          html: `
            <p>Hi ${customerName},</p>
            <p>We have processed your financial adjustment and you have a credit of <strong>$${adjustment.availableCredit.toFixed(2)}</strong> available.</p>
            <p>Please click the link below to choose how you'd like to use your credit:</p>
            <p><a href="${decisionUrl}" style="background:#0A1628;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;">View My Credit Options</a></p>
            <p>This link expires in 7 days.</p>
            <p>Thank you,<br>DADA HOUSE Team</p>
          `,
        });
      } catch (e) { console.error("Email send failed", e); }
    }

    await db.financialAdjustment.update({ where: { id }, data: { status: "DECISION_REQUESTED" } });
    await db.creditDecisionRequest.update({ where: { id: request.id }, data: { sentAt: new Date() } });

    await db.financialAuditLog.create({
      data: { entity: "ADJUSTMENT", entityId: id, action: "DECISION_REQUESTED", description: `Decision request sent via ${sentVia.join(", ")}`, userId: session.user.id, userName: session.user.name ?? session.user.email },
    });

    return NextResponse.json({ requestId: request.id, token, expiresAt });
  }

  if (body.action === "void") {
    const updated = await db.financialAdjustment.update({ where: { id }, data: { status: "VOIDED" } });
    await db.financialAuditLog.create({
      data: { entity: "ADJUSTMENT", entityId: id, action: "VOIDED", description: body.reason ?? "Adjustment voided", userId: session.user.id, userName: session.user.name ?? session.user.email },
    });
    return NextResponse.json(updated);
  }

  // Generic field update
  const updated = await db.financialAdjustment.update({ where: { id }, data: body });
  return NextResponse.json(updated);
}
