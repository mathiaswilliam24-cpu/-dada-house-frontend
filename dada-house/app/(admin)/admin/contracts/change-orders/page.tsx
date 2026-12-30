import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";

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
  SENT:                 "Sent",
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

export default async function ChangeOrdersPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  if (!["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"].includes(session.user.role)) redirect("/admin");

  const changeOrders = await db.changeOrder.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      contractRef: {
        select: { contractNumber: true, projectName: true, projectAddress: true, customerName: true },
      },
      items: { select: { id: true } },
    },
  });

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

  const counts = {
    all: changeOrders.length,
    active: changeOrders.filter((co) => !["SIGNED", "VOIDED", "EXPIRED", "SUPERSEDED", "DECLINED"].includes(co.status)).length,
    pending: changeOrders.filter((co) => ["PENDING_APPROVAL", "PENDING_SIGNATURE", "PARTIALLY_SIGNED"].includes(co.status)).length,
    signed: changeOrders.filter((co) => co.status === "SIGNED").length,
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Change Orders</h1>
          <p className="text-gray-500 text-sm mt-0.5">Track and manage all change orders across contracts.</p>
        </div>
        <Link
          href="/admin/contracts"
          className="text-sm text-[#1B3FA8] hover:underline font-medium"
        >
          ← Back to Contracts
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total", value: counts.all, color: "text-gray-900" },
          { label: "Active", value: counts.active, color: "text-blue-700" },
          { label: "Needs Action", value: counts.pending, color: "text-orange-700" },
          { label: "Signed", value: counts.signed, color: "text-green-700" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-4 text-center">
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      {changeOrders.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
          <div className="text-4xl mb-3">📋</div>
          <p className="text-gray-500 font-medium">No change orders yet.</p>
          <p className="text-sm text-gray-400 mt-1">
            Create a change order from a contract&apos;s detail page.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">CO #</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Contract</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Project</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Type</th>
                  <th className="text-right px-4 py-3 font-semibold text-gray-700">Amount</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Status</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Date</th>
                  <th className="text-right px-4 py-3 font-semibold text-gray-700"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {changeOrders.map((co) => (
                  <tr key={co.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-[#1B3FA8] font-semibold whitespace-nowrap">
                      {co.changeOrderNumber}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Link
                        href={`/admin/contracts/${co.contractId}`}
                        className="text-gray-700 hover:text-[#1B3FA8] hover:underline font-medium"
                      >
                        {co.contractRef.contractNumber}
                      </Link>
                      <div className="text-xs text-gray-400">{co.contractRef.customerName}</div>
                    </td>
                    <td className="px-4 py-3 max-w-[180px]">
                      <div className="text-gray-700 truncate">{co.contractRef.projectName}</div>
                      <div className="text-xs text-gray-400 truncate">{co.contractRef.projectAddress}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-gray-600">{TYPE_LABELS[co.changeType] ?? co.changeType}</span>
                      <div className="text-xs text-gray-400">{co.items.length} item{co.items.length !== 1 ? "s" : ""}</div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap font-semibold">
                      <span className={co.totalAmount < 0 ? "text-green-600" : co.totalAmount === 0 ? "text-gray-500" : "text-gray-900"}>
                        {fmt(co.totalAmount)}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[co.status] ?? "bg-gray-100 text-gray-700"}`}>
                        {STATUS_LABELS[co.status] ?? co.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                      {new Date(co.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/contracts/change-orders/${co.id}`}
                        className="text-xs text-[#1B3FA8] hover:underline font-medium"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
