import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { Award, ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

const STATUS_CFG: Record<string, { label: string; color: string }> = {
  DRAFT:              { label: "Draft",              color: "bg-gray-100 text-gray-600" },
  PENDING_CUSTOMER:   { label: "Sent to Customer",   color: "bg-blue-100 text-blue-700" },
  CUSTOMER_ACCEPTED:  { label: "Accepted",           color: "bg-green-100 text-green-700" },
  CUSTOMER_DISPUTED:  { label: "Disputed",           color: "bg-red-100 text-red-700" },
  COMPLETED:          { label: "Completed",          color: "bg-emerald-100 text-emerald-700" },
};

export default async function CompletionCertsPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  if (!["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(session.user.role)) redirect("/admin");

  const certs = await db.completionCertificate.findMany({
    include: {
      contract: { select: { id: true, contractNumber: true, customerName: true, projectName: true, projectAddress: true } },
      punchListItems: { select: { id: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const counts = {
    total: certs.length,
    pending: certs.filter((c) => c.status === "PENDING_CUSTOMER").length,
    accepted: certs.filter((c) => c.status === "CUSTOMER_ACCEPTED" || c.status === "COMPLETED").length,
    disputed: certs.filter((c) => c.status === "CUSTOMER_DISPUTED").length,
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Completion Certificates</h1>
          <p className="text-gray-500 text-sm mt-1">Project completion documents with punch lists and customer sign-off.</p>
        </div>
        <Link href="/admin/contracts" className="text-sm text-[#1B3FA8] hover:underline">← Contracts</Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total", value: counts.total, color: "text-gray-800" },
          { label: "Awaiting Customer", value: counts.pending, color: "text-blue-700" },
          { label: "Accepted", value: counts.accepted, color: "text-green-700" },
          { label: "Disputed", value: counts.disputed, color: "text-red-700" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-4 text-center">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {certs.length === 0 ? (
        <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl py-16 text-center">
          <Award className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No completion certificates yet</p>
          <p className="text-gray-400 text-sm mt-1">Create them from a contract's detail page when work is finished.</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Contract</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Customer</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Project</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Punch List</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Final Amount</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {certs.map((c) => {
                const cfg = STATUS_CFG[c.status] ?? { label: c.status, color: "bg-gray-100 text-gray-600" };
                const openItems = c.punchListItems.filter((p) => p.status === "OPEN").length;
                const doneItems = c.punchListItems.filter((p) => p.status === "COMPLETED").length;
                return (
                  <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      {c.contract ? (
                        <Link href={`/admin/contracts/${c.contract.id}`} className="font-medium text-[#1B3FA8] hover:underline">
                          {c.contract.contractNumber}
                        </Link>
                      ) : <span className="text-gray-400 italic">No contract</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{c.contract?.customerName ?? "—"}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{c.contract?.projectName ?? c.contract?.projectAddress ?? "—"}</td>
                    <td className="px-4 py-3">
                      {c.punchListItems.length === 0 ? (
                        <span className="text-gray-400 text-xs">None</span>
                      ) : (
                        <div>
                          {openItems > 0 && <span className="text-xs text-orange-600">{openItems} open</span>}
                          {doneItems > 0 && <span className="ml-2 text-xs text-green-600">{doneItems} done</span>}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-700 font-medium">
                      {c.finalContractAmount ? `$${Number(c.finalContractAmount).toLocaleString("en-US", { minimumFractionDigits: 2 })}` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${cfg.color}`}>{cfg.label}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      {c.reportToken && (
                        <Link href={`/completion-cert/${c.reportToken}`} target="_blank" className="text-gray-400 hover:text-[#1B3FA8]" title="Customer view">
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
