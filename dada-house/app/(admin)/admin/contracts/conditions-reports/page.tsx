import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { FileSearch, ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

const STATUS_CFG: Record<string, { label: string; color: string }> = {
  DRAFT:    { label: "Draft",    color: "bg-gray-100 text-gray-600" },
  SENT:     { label: "Sent",     color: "bg-blue-100 text-blue-700" },
  VIEWED:   { label: "Viewed",   color: "bg-purple-100 text-purple-700" },
  SIGNED:   { label: "Signed",   color: "bg-green-100 text-green-700" },
  ARCHIVED: { label: "Archived", color: "bg-gray-100 text-gray-500" },
};

export default async function ConditionsReportsPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  if (!["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"].includes(session.user.role)) redirect("/admin");

  const reports = await db.existingConditionsReport.findMany({
    include: {
      contract: { select: { id: true, contractNumber: true, customerName: true } },
      items: { select: { id: true, severity: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Existing Conditions Reports</h1>
          <p className="text-gray-500 text-sm mt-1">Pre-work property condition documentation to protect against liability.</p>
        </div>
        <Link href="/admin/contracts" className="text-sm text-[#1B3FA8] hover:underline">← Contracts</Link>
      </div>

      {reports.length === 0 ? (
        <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl py-16 text-center">
          <FileSearch className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No conditions reports yet</p>
          <p className="text-gray-400 text-sm mt-1">Create them from a contract's detail page before starting work.</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Contract</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Customer</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Address</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Items</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {reports.map((r) => {
                const cfg = STATUS_CFG[r.status] ?? { label: r.status, color: "bg-gray-100 text-gray-600" };
                const severe = r.items.filter((i) => i.severity === "SEVERE").length;
                const moderate = r.items.filter((i) => i.severity === "MODERATE").length;
                return (
                  <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      {r.contract ? (
                        <Link href={`/admin/contracts/${r.contract.id}`} className="font-medium text-[#1B3FA8] hover:underline">
                          {r.contract.contractNumber}
                        </Link>
                      ) : <span className="text-gray-400 italic">No contract</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{r.contract?.customerName ?? "—"}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{r.propertyAddress ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className="text-gray-700">{r.items.length}</span>
                      {severe > 0 && <span className="ml-2 text-xs text-red-600">{severe} severe</span>}
                      {moderate > 0 && <span className="ml-1 text-xs text-orange-600">{moderate} mod.</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${cfg.color}`}>{cfg.label}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{new Date(r.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      {r.contract && (
                        <Link href={`/admin/contracts/${r.contract.id}`} className="text-gray-400 hover:text-[#1B3FA8]" title="View contract">
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      )}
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
