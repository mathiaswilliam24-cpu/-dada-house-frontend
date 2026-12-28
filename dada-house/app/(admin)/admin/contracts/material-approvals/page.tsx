import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { Package, ExternalLink, Clock, CheckCircle, XCircle, Eye } from "lucide-react";

export const dynamic = "force-dynamic";

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  DRAFT:    { label: "Draft",    color: "bg-gray-100 text-gray-600" },
  PENDING:  { label: "Pending",  color: "bg-yellow-100 text-yellow-700" },
  SENT:     { label: "Sent",     color: "bg-blue-100 text-blue-700" },
  VIEWED:   { label: "Viewed",   color: "bg-purple-100 text-purple-700" },
  PARTIAL:  { label: "Partial",  color: "bg-orange-100 text-orange-700" },
  APPROVED: { label: "Approved", color: "bg-green-100 text-green-700" },
  REJECTED: { label: "Rejected", color: "bg-red-100 text-red-700" },
};

export default async function MaterialApprovalsPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  if (!["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(session.user.role)) redirect("/admin");

  const approvals = await db.materialApproval.findMany({
    include: {
      contract: { select: { id: true, contractNumber: true, customerName: true, projectName: true } },
      items: { select: { id: true, status: true, productName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const counts = {
    total: approvals.length,
    pending: approvals.filter((a) => a.status === "PENDING").length,
    sent: approvals.filter((a) => a.status === "SENT" || a.status === "VIEWED").length,
    approved: approvals.filter((a) => a.status === "APPROVED").length,
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Material Approvals</h1>
          <p className="text-gray-500 text-sm mt-1">Customer approval requests for materials and products.</p>
        </div>
        <Link href="/admin/contracts" className="text-sm text-[#1B3FA8] hover:underline">← Contracts</Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total", value: counts.total, color: "text-gray-800" },
          { label: "Pending Response", value: counts.pending, color: "text-yellow-700" },
          { label: "Sent / Viewed", value: counts.sent, color: "text-blue-700" },
          { label: "Approved", value: counts.approved, color: "text-green-700" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-4 text-center">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      {approvals.length === 0 ? (
        <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl py-16 text-center">
          <Package className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No material approvals yet</p>
          <p className="text-gray-400 text-sm mt-1">Create them from a contract's detail page.</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Contract</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Customer</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Items</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Sent</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Response</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {approvals.map((a) => {
                const cfg = STATUS_CONFIG[a.status] ?? { label: a.status, color: "bg-gray-100 text-gray-600" };
                const approved = a.items.filter((i) => i.status === "APPROVED").length;
                const rejected = a.items.filter((i) => i.status === "REJECTED").length;
                return (
                  <tr key={a.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      {a.contract ? (
                        <Link href={`/admin/contracts/${a.contract.id}`} className="font-medium text-[#1B3FA8] hover:underline">
                          {a.contract.contractNumber}
                        </Link>
                      ) : (
                        <span className="text-gray-400 italic">No contract</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{a.contract?.customerName ?? "—"}</td>
                    <td className="px-4 py-3">
                      <div className="text-gray-700">{a.items.length} item{a.items.length !== 1 ? "s" : ""}</div>
                      {(approved > 0 || rejected > 0) && (
                        <div className="flex gap-2 mt-0.5">
                          {approved > 0 && <span className="text-xs text-green-600">{approved} approved</span>}
                          {rejected > 0 && <span className="text-xs text-red-600">{rejected} rejected</span>}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${cfg.color}`}>{cfg.label}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{a.sentAt ? new Date(a.sentAt).toLocaleDateString() : "—"}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{a.respondedAt ? new Date(a.respondedAt).toLocaleDateString() : "—"}</td>
                    <td className="px-4 py-3">
                      <Link href={`/material-approval/${a.id}`} target="_blank" className="text-gray-400 hover:text-[#1B3FA8]" title="Customer view">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
