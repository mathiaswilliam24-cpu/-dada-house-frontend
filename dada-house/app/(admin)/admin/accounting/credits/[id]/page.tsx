import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { ArrowLeft } from "lucide-react";
import { AdjustmentActions } from "./AdjustmentActions";

export const dynamic = "force-dynamic";

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  PENDING_APPROVAL: "bg-yellow-100 text-yellow-800",
  APPROVED: "bg-blue-100 text-blue-800",
  DECISION_REQUESTED: "bg-purple-100 text-purple-800",
  DECISION_RECEIVED: "bg-indigo-100 text-indigo-800",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-700",
  VOIDED: "bg-gray-100 text-gray-500",
};

const REASON_LABELS: Record<string, string> = {
  PARTIAL_SERVICE_COMPLETION: "Partial Service Completion",
  SERVICE_CANCELLATION: "Service Cancellation",
  CUSTOMER_OVERPAYMENT: "Customer Overpayment",
  SCOPE_MODIFICATION: "Scope of Work Modification",
  MATERIAL_ADJUSTMENT: "Material Adjustment",
  DUPLICATE_PAYMENT: "Duplicate Payment",
  BILLING_CORRECTION: "Billing Correction",
  GOODWILL_CREDIT: "Goodwill Credit",
  OTHER: "Other",
};

export default async function AdjustmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/");

  const { id } = await params;

  const adjustment = await db.financialAdjustment.findUnique({
    where: { id },
    include: {
      customer: true,
      items: true,
      decisionRequests: {
        orderBy: { createdAt: "desc" },
        include: { decision: true },
      },
    },
  });

  if (!adjustment) notFound();

  const auditLogs = await db.financialAuditLog.findMany({
    where: { entity: "ADJUSTMENT", entityId: id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const latestDecision = adjustment.decisionRequests[0]?.decision;

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/accounting/credits" className="text-gray-400 hover:text-gray-600">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">{adjustment.adjustmentNumber}</h1>
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${STATUS_COLORS[adjustment.status]}`}>
                {adjustment.status.replace(/_/g, " ")}
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">
              {adjustment.customer.firstName} {adjustment.customer.lastName} ·{" "}
              {new Date(adjustment.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <AdjustmentActions adjustment={{
        id: adjustment.id,
        status: adjustment.status,
        availableCredit: adjustment.availableCredit,
        customerPhone: adjustment.customer.phone,
        customerEmail: adjustment.customer.email ?? undefined,
        latestToken: adjustment.decisionRequests[0]?.token,
      }} />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Original Contract", value: fmt(adjustment.originalContractAmount) },
          { label: "Total Paid", value: fmt(adjustment.totalAlreadyPaid) },
          { label: "Revised Total", value: fmt(adjustment.revisedInvoiceTotal) },
          {
            label: "Available Credit",
            value: fmt(adjustment.availableCredit),
            highlight: adjustment.availableCredit > 0,
          },
        ].map((s) => (
          <div key={s.label} className={`rounded-xl border p-4 ${s.highlight ? "bg-green-50 border-green-200" : "bg-white border-gray-200"}`}>
            <p className="text-xs text-gray-500 mb-1">{s.label}</p>
            <p className={`text-lg font-bold ${s.highlight ? "text-green-700" : "text-gray-900"}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Customer & Job Info */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h2 className="font-semibold text-gray-900 mb-3">Customer</h2>
          <div className="space-y-1.5 text-sm text-gray-700">
            <p className="font-medium text-base">{adjustment.customer.firstName} {adjustment.customer.lastName}</p>
            <p className="text-gray-500">{adjustment.customer.phone}</p>
            {adjustment.customer.email && <p className="text-gray-500">{adjustment.customer.email}</p>}
          </div>
        </div>
        <div>
          <h2 className="font-semibold text-gray-900 mb-3">Job Details</h2>
          <div className="space-y-1.5 text-sm text-gray-700">
            {adjustment.serviceName && <p><span className="text-gray-500">Service:</span> {adjustment.serviceName}</p>}
            {adjustment.propertyAddress && <p><span className="text-gray-500">Address:</span> {adjustment.propertyAddress}</p>}
            <p><span className="text-gray-500">Reason:</span> {REASON_LABELS[adjustment.reason] ?? adjustment.reason}</p>
            {adjustment.reasonOther && <p className="text-gray-500">{adjustment.reasonOther}</p>}
          </div>
        </div>
      </div>

      {/* Financial Breakdown */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Financial Breakdown</h2>
        <div className="space-y-2 text-sm max-w-sm">
          {[
            { label: "Completed Work", value: adjustment.completedWorkAmount },
            { label: "Additional Materials (approved)", value: adjustment.additionalMaterialsApproved },
            { label: "Additional Labor (approved)", value: adjustment.additionalLaborApproved },
            { label: "Applicable Taxes", value: adjustment.applicableTaxes },
            { label: "Discounts", value: -adjustment.discounts },
          ].map((r) => (
            <div key={r.label} className="flex justify-between text-gray-600">
              <span>{r.label}</span>
              <span className={r.value < 0 ? "text-green-600" : ""}>{fmt(Math.abs(r.value))}{r.value < 0 ? " off" : ""}</span>
            </div>
          ))}
          <div className="border-t border-gray-200 pt-2 flex justify-between font-semibold text-gray-900">
            <span>Revised Invoice Total</span>
            <span>{fmt(adjustment.revisedInvoiceTotal)}</span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Total Already Paid</span>
            <span>{fmt(adjustment.totalAlreadyPaid)}</span>
          </div>
          {adjustment.previousAdjustments > 0 && (
            <div className="flex justify-between text-gray-600">
              <span>Previous Adjustments</span>
              <span>−{fmt(adjustment.previousAdjustments)}</span>
            </div>
          )}
          <div className={`border-t border-gray-200 pt-2 flex justify-between font-bold text-base ${adjustment.availableCredit > 0 ? "text-green-700" : "text-red-600"}`}>
            <span>{adjustment.availableCredit > 0 ? "Available Customer Credit" : "Balance Due"}</span>
            <span>{fmt(adjustment.availableCredit)}</span>
          </div>
        </div>
      </div>

      {/* Line Items */}
      {adjustment.items.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Work Items</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wider">
                  <th className="pb-3 font-medium">Description</th>
                  <th className="pb-3 font-medium text-right">Orig. Qty</th>
                  <th className="pb-3 font-medium text-right">Done Qty</th>
                  <th className="pb-3 font-medium text-right">Unit Price</th>
                  <th className="pb-3 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {adjustment.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 text-gray-900">{item.description}</td>
                    <td className="py-3 text-right text-gray-600">{item.originalQty}</td>
                    <td className="py-3 text-right text-gray-600">{item.completedQty}</td>
                    <td className="py-3 text-right text-gray-600">{fmt(item.unitPrice)}</td>
                    <td className="py-3 text-right font-medium">{fmt(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customer Decision */}
      {latestDecision && (
        <div className="bg-white rounded-xl border border-green-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Customer Decision</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs text-gray-500">Decision Type</p>
              <p className="font-medium">{latestDecision.decisionType.replace(/_/g, " ")}</p>
            </div>
            {latestDecision.refundAmount > 0 && (
              <div>
                <p className="text-xs text-gray-500">Refund Amount</p>
                <p className="font-medium text-orange-600">{fmt(latestDecision.refundAmount)}</p>
              </div>
            )}
            {latestDecision.walletAmount > 0 && (
              <div>
                <p className="text-xs text-gray-500">Kept in Wallet</p>
                <p className="font-medium text-blue-600">{fmt(latestDecision.walletAmount)}</p>
              </div>
            )}
            {latestDecision.applyAmount > 0 && (
              <div>
                <p className="text-xs text-gray-500">Applied to Project</p>
                <p className="font-medium text-green-600">{fmt(latestDecision.applyAmount)}</p>
              </div>
            )}
          </div>
          {latestDecision.customerName && (
            <p className="mt-3 text-xs text-gray-500">
              Confirmed by {latestDecision.customerName} on{" "}
              {new Date(latestDecision.confirmedAt).toLocaleString()}
            </p>
          )}
        </div>
      )}

      {/* Notes */}
      {(adjustment.internalNotes || adjustment.customerExplanation) && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          {adjustment.internalNotes && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-1">Internal Notes</h3>
              <p className="text-sm text-gray-600">{adjustment.internalNotes}</p>
            </div>
          )}
          {adjustment.customerExplanation && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-1">Customer Explanation</h3>
              <p className="text-sm text-gray-600">{adjustment.customerExplanation}</p>
            </div>
          )}
        </div>
      )}

      {/* Audit Log */}
      {auditLogs.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Audit Trail</h2>
          <div className="space-y-2">
            {auditLogs.map((log) => (
              <div key={log.id} className="flex items-start gap-3 text-sm">
                <div className="w-1.5 h-1.5 mt-2 rounded-full bg-blue-400 shrink-0" />
                <div className="flex-1">
                  <span className="font-medium text-gray-900">{log.action}</span>
                  <span className="text-gray-500 ml-2">{log.description}</span>
                </div>
                <span className="text-xs text-gray-400 shrink-0">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
