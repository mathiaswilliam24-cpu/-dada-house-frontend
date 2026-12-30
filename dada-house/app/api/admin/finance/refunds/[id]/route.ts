import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  const refund = await db.refundRequest.findUnique({ where: { id } });
  if (!refund) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const now = new Date();
  const updateData: Record<string, unknown> = {
    status: body.status,
    adminNotes: body.adminNotes ?? refund.adminNotes,
  };

  if (body.status === "APPROVED") updateData.approvedAt = now;
  if (body.status === "APPROVED") updateData.approvedById = session.user.id;
  if (body.status === "APPROVED") updateData.approvedByName = session.user.name ?? session.user.email;
  if (body.status === "PROCESSING") updateData.processedAt = now;
  if (body.status === "COMPLETED") updateData.completedAt = now;
  if (body.status === "FAILED") updateData.failedAt = now;
  if (body.failureReason) updateData.failureReason = body.failureReason;
  if (body.rejectionReason) updateData.rejectionReason = body.rejectionReason;

  const updated = await db.refundRequest.update({ where: { id }, data: updateData });

  await db.financialAuditLog.create({
    data: {
      entity: "REFUND",
      entityId: id,
      action: body.status,
      description: body.adminNotes ?? `Refund ${body.status.toLowerCase()}`,
      userId: session.user.id,
      userName: session.user.name ?? session.user.email,
    },
  });

  // If completed, update wallet totalRefunded
  if (body.status === "COMPLETED" && refund.customerId) {
    await db.customerWallet.updateMany({
      where: { customerId: refund.customerId },
      data: { totalRefunded: { increment: refund.amount } },
    });
  }

  return NextResponse.json(updated);
}
