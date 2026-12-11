import { db } from "@/lib/db";
import { AlertTriangle, CheckCircle, XCircle, HelpCircle } from "lucide-react";
export const dynamic = "force-dynamic";

const fmt = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

export default async function PricebookPage() {
  const [items, configs, settings] = await Promise.all([
    db.priceBookItem.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] }),
    db.servicePricingConfig.findMany(),
    db.pricingSettings.findFirst(),
  ]);

  const targetMargin = settings?.defaultProfitMargin ?? 0.25;
  const configMap = new Map(configs.map(c => [c.priceBookItemId ?? "", c]));

  const rows = items.map(item => {
    const config = configMap.get(item.id);
    const hasData = config && config.totalJobCost > 0;
    const profit = hasData ? item.price - config!.totalJobCost : null;
    const margin = hasData && item.price > 0 ? profit! / item.price : null;
    let status: "profitable" | "below_target" | "unprofitable" | "missing" =
      !hasData ? "missing" : profit! < 0 ? "unprofitable" : margin! < targetMargin ? "below_target" : "profitable";
    return { ...item, config, profit, margin, status };
  });

  const StatusBadge = ({ status }: { status: string }) => {
    if (status === "profitable") return <span className="flex items-center gap-1 text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded-full"><CheckCircle size={11} /> At Target</span>;
    if (status === "below_target") return <span className="flex items-center gap-1 text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full"><AlertTriangle size={11} /> Below Target</span>;
    if (status === "unprofitable") return <span className="flex items-center gap-1 text-xs text-red-700 bg-red-50 px-2 py-0.5 rounded-full"><XCircle size={11} /> Unprofitable</span>;
    return <span className="flex items-center gap-1 text-xs text-gray-500 bg-gray-50 px-2 py-0.5 rounded-full"><HelpCircle size={11} /> No Cost Data</span>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Service Pricebook</h1>
        <p className="text-gray-500 text-sm mt-0.5">Profitability status of all services — target margin: {(targetMargin * 100).toFixed(0)}%</p>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wide">
            <tr>
              <th className="text-left px-5 py-3">Service</th>
              <th className="text-right px-4 py-3">Current Price</th>
              <th className="text-right px-4 py-3 hidden md:table-cell">Job Cost</th>
              <th className="text-right px-4 py-3 hidden lg:table-cell">Profit</th>
              <th className="text-right px-4 py-3 hidden lg:table-cell">Margin</th>
              <th className="text-center px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rows.map(r => (
              <tr key={r.id} className="hover:bg-gray-50">
                <td className="px-5 py-3">
                  <p className="font-medium text-gray-900">{r.name}</p>
                  <p className="text-xs text-gray-400">{r.category}{r.subcategory1 ? ` › ${r.subcategory1}` : ""}</p>
                </td>
                <td className="px-4 py-3 text-right font-medium text-gray-900">{fmt(r.price)}</td>
                <td className="px-4 py-3 text-right text-gray-500 hidden md:table-cell">{r.config?.totalJobCost ? fmt(r.config.totalJobCost) : "—"}</td>
                <td className={`px-4 py-3 text-right hidden lg:table-cell ${r.profit != null && r.profit < 0 ? "text-red-600 font-medium" : "text-gray-700"}`}>
                  {r.profit != null ? fmt(r.profit) : "—"}
                </td>
                <td className="px-4 py-3 text-right hidden lg:table-cell text-gray-700">
                  {r.margin != null ? `${(r.margin * 100).toFixed(1)}%` : "—"}
                </td>
                <td className="px-4 py-3 text-center"><StatusBadge status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && <div className="p-10 text-center text-gray-400 text-sm">No services in the pricebook yet.</div>}
      </div>
    </div>
  );
}
