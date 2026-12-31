import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { resend, FROM_EMAIL } from "@/lib/resend";
import { payoutStatusHtml, getPortalUrl } from "@/lib/ambassador-emails";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const payouts = await db.payoutRequest.findMany({
    orderBy: { requestedAt: "desc" },
    include: { ambassador: { select: { firstName: true, lastName: true, email: true } } },
  });

  return NextResponse.json({ payouts });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id, status, adminNotes } = await req.json();
  if (!id || !status) return NextResponse.json({ error: "id and status required" }, { status: 400 });

  const payout = await db.payoutRequest.findUnique({ where: { id } });
  if (!payout) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await db.payoutRequest.update({
    where: { id },
    data: {
      status,
      adminNotes,
      reviewedAt: ["APPROVED", "REJECTED"].includes(status) ? new Date() : undefined,
      reviewedBy: auth.id,
      paidAt: status === "PAID" ? new Date() : undefined,
    },
    include: { ambassador: { select: { firstName: true, email: true, phone: true } } },
  });

  // When marked PAID: move approved balance → paid balance
  if (status === "PAID") {
    await db.ambassador.update({
      where: { id: payout.ambassadorId },
      data: {
        approvedBalance: { decrement: payout.amount },
        paidBalance: { increment: payout.amount },
      },
    });

    await db.ambassadorLedger.create({
      data: {
        ambassadorId: payout.ambassadorId,
        type: "PAYOUT_COMPLETED",
        amount: -payout.amount,
        reference: `Payout ${id}`,
        payoutId: id,
        balance: 0,
        createdBy: auth.id,
      },
    });
  }

  // Notification + email for all meaningful status changes
  const NOTIFY_STATUSES = ["UNDER_REVIEW", "APPROVED", "PROCESSING", "PAID", "REJECTED", "CANCELLED"];
  if (NOTIFY_STATUSES.includes(status)) {
    const statusTitles: Record<string, string> = {
      UNDER_REVIEW: "Payout under review",
      APPROVED: "Payout approved!",
      PROCESSING: "Payout processing",
      PAID: "Payout completed!",
      REJECTED: "Payout not processed",
      CANCELLED: "Payout cancelled",
    };
    await db.ambassadorNotification.create({
      data: {
        ambassadorId: payout.ambassadorId,
        type: `payout_${status.toLowerCase()}`,
        title: statusTitles[status] ?? "Payout update",
        body: `Your payout of $${payout.amount.toFixed(2)} via ${payout.method} is now: ${status}.${adminNotes ? ` Note: ${adminNotes}` : ""}`,
      },
    }).catch(() => {});

    if (updated.ambassador?.email) {
      resend.emails.send({
        from: FROM_EMAIL,
        to: updated.ambassador.email,
        subject: `${statusTitles[status] ?? "Payout update"} — DADA HOUSE`,
        html: payoutStatusHtml({
          firstName: updated.ambassador.firstName,
          amount: payout.amount,
          method: payout.method,
          status,
          adminNotes,
          portalUrl: getPortalUrl(),
        }),
      }).catch(() => {});
    }
  }

  return NextResponse.json({ payout: updated });
}
