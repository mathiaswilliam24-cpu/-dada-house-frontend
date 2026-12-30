import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  const request = await db.creditDecisionRequest.findUnique({
    where: { token },
    include: {
      adjustment: {
        include: {
          customer: { select: { firstName: true, lastName: true, phone: true } },
          items: true,
        },
      },
      decision: true,
    },
  });

  if (!request) return NextResponse.json({ error: "Invalid link" }, { status: 404 });
  if (request.revokedAt) return NextResponse.json({ error: "Link revoked" }, { status: 410 });
  if (new Date() > request.expiresAt) return NextResponse.json({ error: "Link expired" }, { status: 410 });
  if (request.decision) return NextResponse.json({ error: "Already confirmed", decision: request.decision }, { status: 409 });

  // Log view
  if (!request.viewedAt) {
    await db.creditDecisionRequest.update({ where: { token }, data: { viewedAt: new Date() } });
  }

  // Fetch eligible projects for "apply to project" option
  const projects = await db.project.findMany({
    where: { customerId: request.adjustment.customerId, status: { not: "CANCELED" } },
    select: { id: true, name: true, address: true, contractAmount: true, depositAmount: true },
  });

  return NextResponse.json({
    request: {
      id: request.id,
      expiresAt: request.expiresAt,
      sentVia: request.sentVia,
    },
    adjustment: {
      adjustmentNumber: request.adjustment.adjustmentNumber,
      serviceName: request.adjustment.serviceName,
      propertyAddress: request.adjustment.propertyAddress,
      customerExplanation: request.adjustment.customerExplanation,
      originalContractAmount: request.adjustment.originalContractAmount,
      totalAlreadyPaid: request.adjustment.totalAlreadyPaid,
      completedWorkAmount: request.adjustment.completedWorkAmount,
      additionalMaterialsApproved: request.adjustment.additionalMaterialsApproved,
      additionalLaborApproved: request.adjustment.additionalLaborApproved,
      discounts: request.adjustment.discounts,
      applicableTaxes: request.adjustment.applicableTaxes,
      revisedInvoiceTotal: request.adjustment.revisedInvoiceTotal,
      availableCredit: request.adjustment.availableCredit,
      items: request.adjustment.items,
    },
    customer: request.adjustment.customer,
    projects,
  });
}

const decisionSchema = z.discriminatedUnion("decisionType", [
  z.object({
    decisionType: z.literal("REFUND"),
    refundAmount: z.number().positive(),
    customerName: z.string().min(2),
  }),
  z.object({
    decisionType: z.literal("KEEP_WALLET"),
    walletAmount: z.number().positive(),
    customerName: z.string().min(2),
  }),
  z.object({
    decisionType: z.literal("APPLY_TO_PROJECT"),
    applyAmount: z.number().positive(),
    targetProjectId: z.string().min(1),
    customerName: z.string().min(2),
  }),
  z.object({
    decisionType: z.literal("SPLIT"),
    refundAmount: z.number().default(0),
    walletAmount: z.number().default(0),
    applyAmount: z.number().default(0),
    targetProjectId: z.string().optional(),
    customerName: z.string().min(2),
  }),
]);

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  const request = await db.creditDecisionRequest.findUnique({
    where: { token },
    include: { adjustment: { include: { customer: true } }, decision: true },
  });

  if (!request) return NextResponse.json({ error: "Invalid link" }, { status: 404 });
  if (request.revokedAt) return NextResponse.json({ error: "Link revoked" }, { status: 410 });
  if (new Date() > request.expiresAt) return NextResponse.json({ error: "Link expired" }, { status: 410 });
  if (request.decision) return NextResponse.json({ error: "Already confirmed" }, { status: 409 });

  const body = await req.json();
  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const d = parsed.data;
  const totalAllocated =
    (("refundAmount" in d ? d.refundAmount : 0) ?? 0) +
    (("walletAmount" in d ? d.walletAmount : 0) ?? 0) +
    (("applyAmount" in d ? d.applyAmount : 0) ?? 0);

  if (totalAllocated > request.adjustment.availableCredit + 0.01) {
    return NextResponse.json({ error: "Total exceeds available credit" }, { status: 400 });
  }

  const ipAddress = req.headers.get("x-forwarded-for") ?? req.headers.get("cf-connecting-ip") ?? undefined;

  const decision = await db.$transaction(async (tx) => {
    const dec = await tx.creditDecision.create({
      data: {
        requestId: request.id,
        customerId: request.adjustment.customerId,
        decisionType: d.decisionType,
        refundAmount: ("refundAmount" in d ? d.refundAmount : 0) ?? 0,
        walletAmount: ("walletAmount" in d ? d.walletAmount : 0) ?? 0,
        applyAmount: ("applyAmount" in d ? d.applyAmount : 0) ?? 0,
        targetProjectId: ("targetProjectId" in d ? d.targetProjectId : undefined) ?? undefined,
        customerName: d.customerName,
        ipAddress: ipAddress ?? undefined,
        termsVersion: "1.0",
      },
    });

    await tx.creditDecisionRequest.update({
      where: { id: request.id },
      data: { confirmedAt: new Date() },
    });

    await tx.financialAdjustment.update({
      where: { id: request.adjustmentId },
      data: { status: "DECISION_RECEIVED" },
    });

    // For APPLY_TO_PROJECT: credit goes to wallet tagged with the project
    let projectName: string | null = null;
    if (d.decisionType === "APPLY_TO_PROJECT" || (d.decisionType === "SPLIT" && ("applyAmount" in d ? (d.applyAmount ?? 0) : 0) > 0)) {
      const projectId = "targetProjectId" in d ? d.targetProjectId : undefined;
      if (projectId) {
        const proj = await tx.project.findUnique({ where: { id: projectId }, select: { name: true } });
        projectName = proj?.name ?? null;
      }
    }

    // Create or update wallet
    const applyAmt = "applyAmount" in d ? (d.applyAmount ?? 0) : 0;
    const walletAmountToAdd = (("walletAmount" in d ? d.walletAmount : 0) ?? 0) + applyAmt;
    if (walletAmountToAdd > 0) {
      const existing = await tx.customerWallet.findUnique({
        where: { customerId: request.adjustment.customerId },
      });

      if (existing) {
        const before = existing.availableCredit;
        await tx.customerWallet.update({
          where: { customerId: request.adjustment.customerId },
          data: {
            availableCredit: { increment: walletAmountToAdd },
            totalReceived: { increment: walletAmountToAdd },
          },
        });
        const walletDesc = projectName
          ? `Credit from adjustment ${request.adjustment.adjustmentNumber} — designated for project: ${projectName}`
          : `Credit added from adjustment ${request.adjustment.adjustmentNumber}`;
        await tx.customerCreditTransaction.create({
          data: {
            walletId: existing.id,
            adjustmentId: request.adjustmentId,
            type: "CREDIT_ADDED",
            amount: walletAmountToAdd,
            balanceBefore: before,
            balanceAfter: before + walletAmountToAdd,
            description: walletDesc,
          },
        });
      } else {
        const wallet = await tx.customerWallet.create({
          data: {
            customerId: request.adjustment.customerId,
            availableCredit: walletAmountToAdd,
            totalReceived: walletAmountToAdd,
          },
        });
        const walletDesc = projectName
          ? `Credit from adjustment ${request.adjustment.adjustmentNumber} — designated for project: ${projectName}`
          : `Credit added from adjustment ${request.adjustment.adjustmentNumber}`;
        await tx.customerCreditTransaction.create({
          data: {
            walletId: wallet.id,
            adjustmentId: request.adjustmentId,
            type: "CREDIT_ADDED",
            amount: walletAmountToAdd,
            balanceBefore: 0,
            balanceAfter: walletAmountToAdd,
            description: walletDesc,
          },
        });
      }
    }

    // Create refund request if requested
    const refundAmt = ("refundAmount" in d ? d.refundAmount : 0) ?? 0;
    if (refundAmt > 0) {
      const year = new Date().getFullYear();
      const count = await tx.refundRequest.count({ where: { refundNumber: { startsWith: `REF-${year}-` } } });
      await tx.refundRequest.create({
        data: {
          refundNumber: `REF-${year}-${String(count + 1).padStart(4, "0")}`,
          customerId: request.adjustment.customerId,
          adjustmentId: request.adjustmentId,
          decisionId: dec.id,
          amount: refundAmt,
          status: "REQUESTED",
        },
      });
    }

    await tx.financialAuditLog.create({
      data: {
        entity: "ADJUSTMENT",
        entityId: request.adjustmentId,
        action: "DECISION_RECEIVED",
        description: `Customer chose ${d.decisionType.replace(/_/g, " ")}`,
        ipAddress: ipAddress ?? undefined,
      },
    });

    return dec;
  });

  return NextResponse.json({ success: true, decisionId: decision.id });
}
