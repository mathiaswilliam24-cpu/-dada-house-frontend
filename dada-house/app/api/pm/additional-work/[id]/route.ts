import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { status } = await req.json();

  if (!["APPROVED", "DECLINED"].includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const member = await db.pMCompanyMember.findFirst({
    where: { userId: session.user.id },
    select: { companyId: true, isOwner: true },
  });
  if (!member) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const request = await db.pMAdditionalWorkRequest.findFirst({
    where: { id },
    include: {
      workOrder: {
        include: { booking: { select: { companyId: true } } },
      },
    },
  });

  if (!request || request.workOrder.booking.companyId !== member.companyId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await db.pMAdditionalWorkRequest.update({
    where: { id },
    data: {
      status,
      respondedAt: new Date(),
      respondedBy: session.user.id,
    },
  });

  await db.pMAuditLog.create({
    data: {
      companyId: member.companyId,
      userId: session.user.id,
      action: `ADDITIONAL_WORK_${status}`,
      resource: "ADDITIONAL_WORK",
      resourceId: id,
    },
  });

  return NextResponse.json({ request: updated });
}
