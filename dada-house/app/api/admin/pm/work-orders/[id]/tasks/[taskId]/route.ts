import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") return null;
  return session.user.id;
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; taskId: string }> }
) {
  const adminId = await requireAdmin();
  if (!adminId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, taskId } = await params;
  const { status, notes } = await req.json();

  const validStatuses = ["PENDING", "IN_PROGRESS", "COMPLETED", "NOT_APPLICABLE", "ISSUE_DETECTED"];
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const task = await db.pMWorkOrderTask.findFirst({
    where: { id: taskId, workOrderId: id },
  });
  if (!task) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await db.pMWorkOrderTask.update({
    where: { id: taskId },
    data: {
      status,
      notes: notes ?? undefined,
      completedBy: status === "COMPLETED" ? adminId : undefined,
      completedAt: status === "COMPLETED" ? new Date() : undefined,
    },
  });

  return NextResponse.json({ task: updated });
}
