import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { logContractEvent } from "@/lib/contracts";
import { ChangeOrderStatus } from "@/lib/generated/prisma/client";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const co = await db.changeOrder.findUnique({
    where: { id },
    include: { items: true, contractRef: { select: { contractNumber: true, customerName: true, projectName: true } } },
  });
  if (!co) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ changeOrder: co });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"];
  if (!ADMIN_ROLES.includes(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();

  const co = await db.changeOrder.findUnique({ where: { id } });
  if (!co) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Signed change orders are immutable
  if (["SIGNED", "VOIDED", "SUPERSEDED"].includes(co.status)) {
    return NextResponse.json({ error: "This change order cannot be modified" }, { status: 409 });
  }

  const updated = await db.changeOrder.update({
    where: { id },
    data: {
      ...(body.status && { status: body.status as ChangeOrderStatus }),
      ...(body.reason && { reason: body.reason }),
      ...(body.adminNotes !== undefined && { adminNotes: body.adminNotes }),
      ...(body.status === "SIGNED" && { customerSignedAt: new Date() }),
    },
  });

  // If customer signed, update the contract total
  if (body.status === "SIGNED" && co.contractId) {
    await db.smartContract.update({
      where: { id: co.contractId },
      data: {
        total: { increment: Number(co.totalAmount) },
        subtotal: { increment: Number(co.netAmount) },
      },
    });
  }

  if (co.contractId) {
    await logContractEvent({
      contractId: co.contractId,
      changeOrderId: id,
      eventType: `CHANGE_ORDER_${body.status ?? "UPDATED"}`,
      description: `Change Order ${co.changeOrderNumber} ${body.status?.toLowerCase() ?? "updated"}`,
      userId: session.user.id,
      userName: session.user.name ?? session.user.email ?? "Admin",
      userRole: session.user.role,
    });
  }

  return NextResponse.json({ changeOrder: updated });
}
