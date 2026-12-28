import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { logContractEvent } from "@/lib/contracts";
import { ContractStatus } from "@/lib/generated/prisma/client";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const contract = await db.smartContract.findUnique({
    where: { id },
    include: {
      lineItems: true,
      materials: true,
      signers: true,
      changeOrders: { orderBy: { createdAt: "desc" } },
      auditEvents: { orderBy: { createdAt: "desc" }, take: 50 },
      documents: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!contract) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ contract });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"];
  if (!ADMIN_ROLES.includes(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();

  const existing = await db.smartContract.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Signed contracts are immutable
  if (["SIGNED", "COMPLETED", "ARCHIVED"].includes(existing.status) && body.status !== "VOIDED") {
    return NextResponse.json({ error: "Signed contracts cannot be modified" }, { status: 409 });
  }

  const contract = await db.smartContract.update({
    where: { id },
    data: {
      ...(body.status && { status: body.status as ContractStatus }),
      ...(body.contractText !== undefined && { contractText: body.contractText }),
      ...(body.contractHtml !== undefined && { contractHtml: body.contractHtml }),
      ...(body.adminNotes !== undefined && { adminNotes: body.adminNotes }),
      ...(body.expiresAt && { expiresAt: new Date(body.expiresAt) }),
    },
  });

  await logContractEvent({
    contractId: id,
    eventType: body.status ? `STATUS_CHANGED_TO_${body.status}` : "CONTRACT_UPDATED",
    description: body.status
      ? `Contract status changed to ${body.status}`
      : "Contract details updated",
    userId: session.user.id,
    userName: session.user.name ?? session.user.email ?? "Admin",
    userRole: session.user.role,
  });

  return NextResponse.json({ contract });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["ADMIN", "SUPER_ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const existing = await db.smartContract.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (["SIGNED", "COMPLETED", "IN_PROGRESS"].includes(existing.status)) {
    return NextResponse.json({ error: "Cannot delete an active or signed contract" }, { status: 409 });
  }

  await db.smartContract.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
