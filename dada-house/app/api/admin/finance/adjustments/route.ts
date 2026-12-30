import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const schema = z.object({
  customerId: z.string().min(1),
  projectId: z.string().optional(),
  appointmentId: z.string().optional(),
  estimateId: z.string().optional(),
  invoiceRef: z.string().optional(),
  serviceName: z.string().optional(),
  propertyAddress: z.string().optional(),
  reason: z.enum([
    "PARTIAL_SERVICE_COMPLETION", "SERVICE_CANCELLATION", "CUSTOMER_OVERPAYMENT",
    "SCOPE_MODIFICATION", "MATERIAL_ADJUSTMENT", "DUPLICATE_PAYMENT",
    "BILLING_CORRECTION", "GOODWILL_CREDIT", "OTHER",
  ]),
  reasonOther: z.string().optional(),
  internalNotes: z.string().optional(),
  customerExplanation: z.string().optional(),
  originalContractAmount: z.number().default(0),
  totalAlreadyPaid: z.number().default(0),
  completedWorkAmount: z.number().default(0),
  additionalMaterialsApproved: z.number().default(0),
  additionalLaborApproved: z.number().default(0),
  discounts: z.number().default(0),
  applicableTaxes: z.number().default(0),
  previousAdjustments: z.number().default(0),
  items: z.array(z.object({
    description: z.string(),
    originalQty: z.number().default(0),
    completedQty: z.number().default(0),
    unitPrice: z.number().default(0),
    total: z.number().default(0),
    notes: z.string().optional(),
  })).default([]),
});

async function nextAdjustmentNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await db.financialAdjustment.count({
    where: { adjustmentNumber: { startsWith: `ADJ-${year}-` } },
  });
  return `ADJ-${year}-${String(count + 1).padStart(4, "0")}`;
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const d = parsed.data;

  // Revised Invoice Total = Completed Work + Additional Charges + Taxes − Discounts
  const revisedInvoiceTotal =
    d.completedWorkAmount +
    d.additionalMaterialsApproved +
    d.additionalLaborApproved +
    d.applicableTaxes -
    d.discounts;

  // Available Credit = Paid − Revised Invoice − Previous Refunds/Adjustments
  const availableCredit = Math.max(
    0,
    d.totalAlreadyPaid - revisedInvoiceTotal - d.previousAdjustments
  );

  const adjustmentNumber = await nextAdjustmentNumber();

  const adjustment = await db.financialAdjustment.create({
    data: {
      adjustmentNumber,
      customerId: d.customerId,
      projectId: d.projectId,
      appointmentId: d.appointmentId,
      estimateId: d.estimateId,
      invoiceRef: d.invoiceRef,
      serviceName: d.serviceName,
      propertyAddress: d.propertyAddress,
      reason: d.reason,
      reasonOther: d.reasonOther,
      internalNotes: d.internalNotes,
      customerExplanation: d.customerExplanation,
      originalContractAmount: d.originalContractAmount,
      totalAlreadyPaid: d.totalAlreadyPaid,
      completedWorkAmount: d.completedWorkAmount,
      additionalMaterialsApproved: d.additionalMaterialsApproved,
      additionalLaborApproved: d.additionalLaborApproved,
      discounts: d.discounts,
      applicableTaxes: d.applicableTaxes,
      previousAdjustments: d.previousAdjustments,
      revisedInvoiceTotal,
      availableCredit,
      createdById: session.user.id,
      createdByName: session.user.name ?? session.user.email,
      status: "DRAFT",
      items: {
        create: d.items,
      },
    },
  });

  await db.financialAuditLog.create({
    data: {
      entity: "ADJUSTMENT",
      entityId: adjustment.id,
      action: "CREATED",
      description: `Adjustment ${adjustmentNumber} created`,
      userId: session.user.id,
      userName: session.user.name ?? session.user.email,
    },
  });

  return NextResponse.json(adjustment, { status: 201 });
}

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const customerId = searchParams.get("customerId");

  const adjustments = await db.financialAdjustment.findMany({
    where: {
      ...(status ? { status: status as never } : {}),
      ...(customerId ? { customerId } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      customer: { select: { firstName: true, lastName: true, phone: true } },
      _count: { select: { decisionRequests: true } },
    },
  });

  return NextResponse.json(adjustments);
}
