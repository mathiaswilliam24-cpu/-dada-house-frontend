import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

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
        balance: 0, // approximation; exact balance would need a query
        createdBy: auth.id,
      },
    });

    await db.ambassadorNotification.create({
      data: {
        ambassadorId: payout.ambassadorId,
        type: "payout_completed",
        title: "Payout completed!",
        body: `Your payout of $${payout.amount.toFixed(2)} has been processed via ${payout.method}.`,
      },
    });
  }

  return NextResponse.json({ payout: updated });
}
