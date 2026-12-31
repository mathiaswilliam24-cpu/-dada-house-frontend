import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const ambassadorId = searchParams.get("ambassadorId");

  const commissions = await db.ambassadorCommission.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(ambassadorId ? { ambassadorId } : {}),
    },
    include: { ambassador: { select: { firstName: true, lastName: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ commissions });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id, action } = await req.json();
  if (!id || !action) return NextResponse.json({ error: "id and action required" }, { status: 400 });

  const commission = await db.ambassadorCommission.findUnique({ where: { id } });
  if (!commission) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (action === "approve") {
    await db.ambassadorCommission.update({ where: { id }, data: { status: "AVAILABLE" } });

    // Move pending → approved in ambassador balance
    await db.ambassador.update({
      where: { id: commission.ambassadorId },
      data: {
        pendingBalance: { decrement: commission.commissionAmount },
        approvedBalance: { increment: commission.commissionAmount },
      },
    });

    // Notify
    await db.ambassadorNotification.create({
      data: {
        ambassadorId: commission.ambassadorId,
        type: "commission_approved",
        title: "Commission approved!",
        body: `Your $${commission.commissionAmount.toFixed(2)} commission is now available for payout.`,
      },
    });
  }

  if (action === "reverse") {
    const { reason } = await req.json();
    await db.ambassadorCommission.update({
      where: { id },
      data: { status: "REVERSED", reversedAt: new Date(), reversalReason: reason, reversalAmount: commission.commissionAmount },
    });

    await db.ambassador.update({
      where: { id: commission.ambassadorId },
      data: {
        pendingBalance: { decrement: commission.commissionAmount },
        totalEarned: { decrement: commission.commissionAmount },
      },
    });
  }

  return NextResponse.json({ ok: true });
}
