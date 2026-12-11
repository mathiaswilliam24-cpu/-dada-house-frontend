import { db } from "@/lib/db";
export const dynamic = "force-dynamic";

const fmt = (n: number | null) => n != null ? n.toLocaleString("en-US", { style: "currency", currency: "USD" }) : "—";

export default async function PricingHistoryPage() {
  const history = await db.pricingHistory.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Pricing History</h1>
        <p className="text-gray-500 text-sm mt-0.5">Audit log of all price changes</p>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wide">
            <tr>
              <th className="text-left px-5 py-3">Service</th>
              <th className="text-right px-4 py-3">Previous</th>
              <th className="text-right px-4 py-3">New Price</th>
              <th className="text-left px-4 py-3 hidden lg:table-cell">Changed By</th>
              <th className="text-left px-4 py-3 hidden md:table-cell">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {history.map(h => (
              <tr key={h.id} className="hover:bg-gray-50">
                <td className="px-5 py-3 font-medium text-gray-900">{h.serviceName ?? "—"}</td>
                <td className="px-4 py-3 text-right text-gray-500">{fmt(h.previousPrice)}</td>
                <td className="px-4 py-3 text-right font-medium text-gray-900">{fmt(h.newPrice)}</td>
                <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">{h.changedByName ?? "System"}</td>
                <td className="px-4 py-3 text-gray-400 text-xs hidden md:table-cell">{h.createdAt.toLocaleDateString("en-US")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {history.length === 0 && <div className="p-10 text-center text-gray-400 text-sm">No pricing history yet.</div>}
      </div>
    </div>
  );
}
