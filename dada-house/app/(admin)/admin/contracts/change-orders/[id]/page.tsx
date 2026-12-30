import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import ChangeOrderActions from "@/components/contracts/ChangeOrderActions";

export const dynamic = "force-dynamic";

const STATUS_COLORS: Record<string, string> = {
  DRAFT:                "bg-gray-100 text-gray-700",
  PENDING_APPROVAL:     "bg-yellow-100 text-yellow-800",
  APPROVED_FOR_SENDING: "bg-blue-100 text-blue-800",
  SENT:                 "bg-indigo-100 text-indigo-800",
  VIEWED:               "bg-purple-100 text-purple-800",
  PENDING_SIGNATURE:    "bg-orange-100 text-orange-800",
  PARTIALLY_SIGNED:     "bg-orange-100 text-orange-800",
  SIGNED:               "bg-green-100 text-green-800",
  DECLINED:             "bg-red-100 text-red-800",
  CHANGES_REQUESTED:    "bg-red-100 text-red-700",
  EXPIRED:              "bg-gray-100 text-gray-500",
  VOIDED:               "bg-gray-100 text-gray-500",
  SUPERSEDED:           "bg-gray-100 text-gray-500",
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT:                "Draft",
  PENDING_APPROVAL:     "Pending Approval",
  APPROVED_FOR_SENDING: "Approved",
  SENT:                 "Sent to Customer",
  VIEWED:               "Viewed",
  PENDING_SIGNATURE:    "Pending Signature",
  PARTIALLY_SIGNED:     "Partially Signed",
  SIGNED:               "Signed",
  DECLINED:             "Declined",
  CHANGES_REQUESTED:    "Changes Requested",
  EXPIRED:              "Expired",
  VOIDED:               "Voided",
  SUPERSEDED:           "Superseded",
};

const TYPE_LABELS: Record<string, string> = {
  ADDITIONAL_WORK:       "Additional Work",
  MATERIAL_CHANGE:       "Material Change",
  COLOR_CHANGE:          "Color/Finish Change",
  PRODUCT_SUBSTITUTION:  "Product Substitution",
  ADDITIONAL_ROOM:       "Additional Room",
  ROOM_REMOVAL:          "Remove Room",
  QUANTITY_ADJUSTMENT:   "Quantity Adjustment",
  MEASUREMENT_ADJUSTMENT:"Measurement Adjustment",
  HIDDEN_DAMAGE:         "Hidden Damage",
  SUBFLOOR_REPAIR:       "Subfloor Repair",
  SCOPE_REDUCTION:       "Scope Reduction",
  PRICE_ADJUSTMENT:      "Price Adjustment",
  SCHEDULE_ADJUSTMENT:   "Schedule Adjustment",
  DESIGN_MODIFICATION:   "Design Modification",
  EQUIPMENT_CHANGE:      "Equipment Change",
  NO_COST_MODIFICATION:  "No-Cost Modification",
  OTHER:                 "Other",
};

export default async function ChangeOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  if (!["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"].includes(session.user.role)) redirect("/admin");

  const { id } = await params;

  const co = await db.changeOrder.findUnique({
    where: { id },
    include: {
      items: { orderBy: { sortOrder: "asc" } },
      contractRef: {
        select: {
          id: true,
          contractNumber: true,
          projectName: true,
          projectAddress: true,
          customerName: true,
          customerEmail: true,
          customerPhone: true,
          status: true,
        },
      },
    },
  });

  if (!co) return notFound();

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

  const isEditable = !["SIGNED", "VOIDED", "EXPIRED", "SUPERSEDED", "DECLINED"].includes(co.status);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sticky header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/admin/contracts/change-orders"
              className="text-gray-500 hover:text-gray-700 transition-colors flex-shrink-0"
            >
              ←
            </Link>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-gray-900 truncate">{co.changeOrderNumber}</h1>
              <p className="text-xs text-gray-500 truncate">{co.contractRef.projectName} · {co.contractRef.contractNumber}</p>
            </div>
          </div>
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold flex-shrink-0 ${STATUS_COLORS[co.status] ?? "bg-gray-100 text-gray-700"}`}>
            {STATUS_LABELS[co.status] ?? co.status}
          </span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">

        {/* Contract Reference */}
        <div className="bg-[#0A1628] text-white rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="text-xs text-blue-300 font-mono uppercase tracking-wider mb-0.5">Change Order For</div>
            <div className="font-bold text-lg">{co.contractRef.contractNumber}</div>
            <div className="text-sm text-blue-200">{co.contractRef.projectName}</div>
            <div className="text-xs text-blue-300 mt-1">{co.contractRef.customerName}</div>
          </div>
          <Link
            href={`/admin/contracts/${co.contractRef.id}`}
            className="inline-flex items-center gap-1 text-sm text-blue-300 hover:text-white transition-colors border border-blue-700 hover:border-blue-400 rounded-lg px-3 py-1.5"
          >
            View Contract →
          </Link>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <div className="text-xs text-gray-500 mb-1">Type</div>
            <div className="text-sm font-semibold text-gray-900">{TYPE_LABELS[co.changeType] ?? co.changeType}</div>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <div className="text-xs text-gray-500 mb-1">Net Amount</div>
            <div className={`text-lg font-bold ${co.netAmount < 0 ? "text-green-600" : co.netAmount === 0 ? "text-gray-500" : "text-[#1B3FA8]"}`}>
              {fmt(co.netAmount)}
            </div>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <div className="text-xs text-gray-500 mb-1">Total with Tax</div>
            <div className={`text-lg font-bold ${co.totalAmount < 0 ? "text-green-600" : co.totalAmount === 0 ? "text-gray-500" : "text-gray-900"}`}>
              {fmt(co.totalAmount)}
            </div>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <div className="text-xs text-gray-500 mb-1">Items</div>
            <div className="text-lg font-bold text-gray-900">{co.items.length}</div>
          </div>
        </div>

        {/* Details */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-gray-900">Change Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Reason / Description</span>
              <p className="text-gray-900 mt-1">{co.reason}</p>
            </div>
            {co.affectedRoom && (
              <div>
                <span className="text-gray-500">Affected Room / Area</span>
                <p className="text-gray-900 mt-1">{co.affectedRoom}</p>
              </div>
            )}
            {co.affectedWorkItem && (
              <div>
                <span className="text-gray-500">Affected Work Item</span>
                <p className="text-gray-900 mt-1">{co.affectedWorkItem}</p>
              </div>
            )}
            <div>
              <span className="text-gray-500">Requested By</span>
              <p className="text-gray-900 mt-1">{co.requestedByName ?? co.requestedBy}</p>
            </div>
            <div>
              <span className="text-gray-500">Created</span>
              <p className="text-gray-900 mt-1">{new Date(co.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
            </div>
            {co.additionalDays != null && co.additionalDays > 0 && (
              <div>
                <span className="text-gray-500">Schedule Impact</span>
                <p className="text-gray-900 mt-1">+{co.additionalDays} day{co.additionalDays !== 1 ? "s" : ""}</p>
              </div>
            )}
            {co.revisedCompletionDate && (
              <div>
                <span className="text-gray-500">Revised Completion</span>
                <p className="text-gray-900 mt-1">{new Date(co.revisedCompletionDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
              </div>
            )}
          </div>
        </div>

        {/* Line Items */}
        {co.items.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-900">Line Items</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wider">Type</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wider">Description</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wider">Was → Now</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wider">Qty</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wider">Unit Price</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wider">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {co.items.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700">
                          {item.type}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-gray-900 font-medium">{item.description}</div>
                        {item.notes && <div className="text-xs text-gray-400 mt-0.5">{item.notes}</div>}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {item.originalValue && <span className="line-through">{item.originalValue}</span>}
                        {item.originalValue && item.newValue && " → "}
                        {item.newValue && <span className="text-gray-700">{item.newValue}</span>}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-700">{item.quantity} {item.unit}</td>
                      <td className="px-4 py-3 text-right text-gray-700">{fmt(item.unitPrice)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900">{fmt(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Cost Breakdown */}
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Cost Breakdown</h2>
          <div className="max-w-xs ml-auto space-y-2">
            {[
              { label: "Materials",        amount: co.additionalMaterialCost },
              { label: "Labor",            amount: co.additionalLaborCost },
              { label: "Equipment",        amount: co.additionalEquipCost },
              { label: "Disposal",         amount: co.disposalCost },
              { label: "Restocking Fee",   amount: co.restockingFee },
              { label: "Material Credit",  amount: -co.materialCredit },
              { label: "Labor Credit",     amount: -co.laborCredit },
            ].filter((r) => r.amount !== 0).map((r) => (
              <div key={r.label} className="flex justify-between text-sm text-gray-600">
                <span>{r.label}</span>
                <span className={r.amount < 0 ? "text-green-600" : ""}>{fmt(r.amount)}</span>
              </div>
            ))}
            <div className="flex justify-between text-sm text-gray-700 border-t border-gray-100 pt-2">
              <span>Net Amount</span>
              <span className="font-semibold">{fmt(co.netAmount)}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-600">
              <span>Tax</span>
              <span>{fmt(co.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-gray-900 border-t border-gray-200 pt-2">
              <span>Total Change</span>
              <span className={co.totalAmount < 0 ? "text-green-600" : co.totalAmount === 0 ? "text-gray-500" : "text-[#1B3FA8]"}>
                {fmt(co.totalAmount)}
              </span>
            </div>
          </div>
        </div>

        {/* Signature info (when signed) */}
        {co.status === "SIGNED" && co.customerSignedAt && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-green-700 font-semibold">✓ Customer Signed</span>
            </div>
            <p className="text-sm text-green-700">
              Signed on {new Date(co.customerSignedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}
            </p>
            {co.customerSignatureUrl && (
              <img src={co.customerSignatureUrl} alt="Customer signature" className="mt-3 h-16 object-contain border border-green-200 rounded bg-white p-1" />
            )}
          </div>
        )}

        {/* Internal notes */}
        {co.adminNotes && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5">
            <div className="text-xs font-semibold text-yellow-700 uppercase tracking-wider mb-1">Internal Notes</div>
            <p className="text-sm text-yellow-800">{co.adminNotes}</p>
          </div>
        )}

        {/* Actions (client component) */}
        {isEditable && (
          <ChangeOrderActions
            changeOrderId={co.id}
            status={co.status}
            contractId={co.contractRef.id}
            customerEmail={co.contractRef.customerEmail ?? ""}
            customerName={co.contractRef.customerName}
          />
        )}

        {/* Bottom nav */}
        <div className="flex gap-3 pb-8">
          <Link
            href="/admin/contracts/change-orders"
            className="text-sm text-gray-500 hover:text-gray-700 hover:underline"
          >
            ← All Change Orders
          </Link>
          <span className="text-gray-300">·</span>
          <Link
            href={`/admin/contracts/${co.contractRef.id}`}
            className="text-sm text-[#1B3FA8] hover:underline"
          >
            View Contract
          </Link>
        </div>

      </div>
    </div>
  );
}
