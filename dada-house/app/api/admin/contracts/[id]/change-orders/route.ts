import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { logContractEvent, generateChangeOrderNumber } from "@/lib/contracts";
import { ChangeOrderStatus, ChangeOrderType } from "@/lib/generated/prisma/client";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const changeOrders = await db.changeOrder.findMany({
    where: { contractId: id },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ changeOrders });
}

export async function POST(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER", "TECHNICIAN"];
  if (!ADMIN_ROLES.includes(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();

  const contract = await db.smartContract.findUnique({ where: { id } });
  if (!contract) return NextResponse.json({ error: "Contract not found" }, { status: 404 });

  if (["VOIDED", "DECLINED", "EXPIRED"].includes(contract.status)) {
    return NextResponse.json({ error: "Cannot create change order on an inactive contract" }, { status: 409 });
  }

  const changeOrderNumber = await generateChangeOrderNumber(id);

  const items: Array<{
    description: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    type?: string;
    originalValue?: string;
    newValue?: string;
    notes?: string;
    sortOrder?: number;
  }> = body.items ?? [];

  const materialCost = Number(body.additionalMaterialCost ?? 0);
  const laborCost    = Number(body.additionalLaborCost ?? 0);
  const equipCost    = Number(body.additionalEquipCost ?? 0);
  const disposalCost = Number(body.disposalCost ?? 0);
  const restocking   = Number(body.restockingFee ?? 0);
  const matCredit    = Number(body.materialCredit ?? 0);
  const labCredit    = Number(body.laborCredit ?? 0);

  const netAmount   = materialCost + laborCost + equipCost + disposalCost + restocking - matCredit - labCredit;
  const taxRate     = Number(body.taxRate ?? 0);
  const taxAmount   = netAmount * (taxRate / 100);
  const totalAmount = netAmount + taxAmount;

  const changeOrder = await db.changeOrder.create({
    data: {
      changeOrderNumber,
      contractId: id,
      reason: body.reason ?? "Additional work required",
      requestedBy: session.user.id ?? "admin",
      requestedByName: session.user.name ?? session.user.email ?? "Admin",
      changeType: (body.changeType ?? "ADDITIONAL_WORK") as ChangeOrderType,
      status: ChangeOrderStatus.DRAFT,
      affectedRoom: body.affectedRoom ?? null,
      affectedWorkItem: body.affectedWorkItem ?? null,
      additionalMaterialCost: materialCost,
      additionalLaborCost: laborCost,
      additionalEquipCost: equipCost,
      disposalCost,
      restockingFee: restocking,
      materialCredit: matCredit,
      laborCredit: labCredit,
      netAmount,
      taxAmount,
      totalAmount,
      additionalDays: body.additionalDays ? Number(body.additionalDays) : null,
      revisedCompletionDate: body.revisedCompletionDate ? new Date(body.revisedCompletionDate) : null,
      adminNotes: body.adminNotes ?? null,
      items: {
        create: items.map((item, idx) => ({
          type: item.type ?? "ADDITIONAL",
          description: item.description,
          originalValue: item.originalValue ?? null,
          newValue: item.newValue ?? null,
          quantity: Number(item.quantity ?? 1),
          unit: item.unit ?? "Each",
          unitPrice: Number(item.unitPrice ?? 0),
          total: Number(item.quantity ?? 1) * Number(item.unitPrice ?? 0),
          notes: item.notes ?? null,
          sortOrder: item.sortOrder ?? idx,
        })),
      },
    },
    include: { items: true },
  });

  await logContractEvent({
    contractId: id,
    eventType: "CHANGE_ORDER_CREATED",
    description: `Change Order ${changeOrderNumber} created`,
    userId: session.user.id,
    userName: session.user.name ?? session.user.email ?? "Admin",
    userRole: session.user.role,
    metadata: { changeOrderId: changeOrder.id, totalAmount },
  });

  return NextResponse.json({ changeOrder }, { status: 201 });
}
