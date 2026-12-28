import { db } from "@/lib/db";
import { ContractStatus, ChangeOrderStatus } from "@/lib/generated/prisma/client";

// Re-export constants so server code can still import from one place
export {
  CONTRACT_CATEGORIES,
  CONTRACT_STATUS_LABELS,
  CONTRACT_STATUS_COLORS,
  CHANGE_ORDER_STATUS_LABELS,
} from "@/lib/contracts/constants";

export async function getContractStats() {
  const [
    total,
    draft,
    pendingSignature,
    signed,
    declined,
    expired,
    pendingChangeOrders,
    approvedChangeOrders,
    totalValueResult,
    changeOrderValueResult,
    jobsBlocked,
  ] = await Promise.all([
    db.smartContract.count(),
    db.smartContract.count({ where: { status: ContractStatus.DRAFT } }),
    db.smartContract.count({ where: { status: { in: [ContractStatus.AWAITING_SIGNATURE, ContractStatus.PARTIALLY_SIGNED, ContractStatus.SENT, ContractStatus.VIEWED] } } }),
    db.smartContract.count({ where: { status: ContractStatus.SIGNED } }),
    db.smartContract.count({ where: { status: ContractStatus.DECLINED } }),
    db.smartContract.count({ where: { status: ContractStatus.EXPIRED } }),
    db.changeOrder.count({ where: { status: { in: [ChangeOrderStatus.DRAFT, ChangeOrderStatus.PENDING_APPROVAL, ChangeOrderStatus.SENT, ChangeOrderStatus.PENDING_SIGNATURE] } } }),
    db.changeOrder.count({ where: { status: ChangeOrderStatus.SIGNED } }),
    db.smartContract.aggregate({ _sum: { total: true } }),
    db.changeOrder.aggregate({ _sum: { totalAmount: true }, where: { status: ChangeOrderStatus.SIGNED } }),
    db.smartContract.count({ where: { requireSignedContractBeforeStart: true, status: { not: ContractStatus.SIGNED } } }),
  ]);

  return {
    total,
    draft,
    pendingSignature,
    signed,
    declined,
    expired,
    pendingChangeOrders,
    approvedChangeOrders,
    totalValue: totalValueResult._sum.total ?? 0,
    approvedChangeOrderValue: changeOrderValueResult._sum.totalAmount ?? 0,
    jobsBlocked,
  };
}

export async function generateContractNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await db.smartContract.count({
    where: { contractNumber: { startsWith: `CTR-${year}-` } },
  });
  return `CTR-${year}-${String(count + 1).padStart(4, "0")}`;
}

export async function generateChangeOrderNumber(contractId: string): Promise<string> {
  const year = new Date().getFullYear();
  const count = await db.changeOrder.count({ where: { contractId } });
  return `CO-${year}-${String(count + 1).padStart(3, "0")}`;
}

export async function logContractEvent(params: {
  contractId?: string;
  changeOrderId?: string;
  eventType: string;
  description: string;
  userId?: string;
  userName?: string;
  userRole?: string;
  metadata?: Record<string, unknown>;
}) {
  const { metadata, ...rest } = params;
  return db.contractAuditEvent.create({
    data: {
      ...rest,
      ...(metadata !== undefined ? { metadata: metadata as object } : {}),
    },
  });
}
