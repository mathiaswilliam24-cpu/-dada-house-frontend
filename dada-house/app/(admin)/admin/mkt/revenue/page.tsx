"use client";
import { useEffect, useState } from "react";
import { DollarSign, TrendingUp, Users, Loader2, ExternalLink } from "lucide-react";
import Link from "next/link";

type Attribution = {
  id: string;
  amount: number;
  attributedAt: string;
  note?: string;
  company: { id: string; name: string; city?: string };
  campaign?: { id: string; name: string } | null;
  sequence?: { id: string; name: string } | null;
  pmCompany?: { id: string; companyName: string; accountNumber: string } | null;
};

type Stats = {
  totalRevenue: number;
  attributedRevenue: number;
  conversions: number;
  topCampaigns: { name: string; revenue: number; count: number }[];
};

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function RevenuePage() {
  const [attributions, setAttributions] = useState<Attribution[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/admin/mkt/revenue")
      .then(r => r.json())
      .then(d => {
        setAttributions(d.attributions ?? []);
        setStats(d.stats ?? null);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0A1628]">Revenue Attribution</h1>
        <p className="text-sm text-slate-400 mt-1">Track revenue generated from marketing campaigns and sequences</p>
      </div>

      {/* KPI tiles */}
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { label: "Total Attributed Revenue", value: stats ? `$${stats.attributedRevenue.toLocaleString()}` : "—", icon: DollarSign, color: "text-emerald-600 bg-emerald-50" },
          { label: "Marketing Conversions", value: stats ? String(stats.conversions) : "—", icon: TrendingUp, color: "text-orange-600 bg-orange-50" },
          { label: "Attributed Accounts", value: stats ? String(attributions.length) : "—", icon: Users, color: "text-blue-600 bg-blue-50" },
        ].map(k => (
          <div key={k.label} className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${k.color}`}>
              <k.icon size={20} />
            </div>
            <div>
              <p className="text-xs text-slate-400">{k.label}</p>
              <p className="text-2xl font-black text-[#0A1628]">{k.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Top campaigns */}
        {stats && stats.topCampaigns.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="font-black text-[#0A1628] mb-4">Top Campaigns by Revenue</h2>
            <div className="space-y-3">
              {stats.topCampaigns.map((c, i) => (
                <div key={c.name} className="flex items-center gap-3">
                  <span className="text-xs font-black text-slate-300 w-4">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#0A1628] truncate">{c.name}</p>
                    <p className="text-xs text-slate-400">{c.count} conversion{c.count !== 1 ? "s" : ""}</p>
                  </div>
                  <span className="font-black text-sm text-emerald-600">${c.revenue.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Attribution table */}
        <div className={`bg-white border border-slate-200 rounded-2xl ${stats?.topCampaigns.length ? "lg:col-span-2" : "lg:col-span-3"}`}>
          <div className="p-5 border-b border-slate-100">
            <h2 className="font-black text-[#0A1628]">Attribution Records</h2>
          </div>
          {loading ? (
            <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
          ) : attributions.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-16">No revenue attributed yet. Revenue is logged when a marketing prospect registers as a PM agency.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-slate-400 border-b border-slate-100">
                    <th className="text-left px-5 py-3">Company</th>
                    <th className="text-left px-5 py-3">Source</th>
                    <th className="text-left px-5 py-3">Date</th>
                    <th className="text-right px-5 py-3">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {attributions.map(a => (
                    <tr key={a.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                      <td className="px-5 py-3">
                        <Link href={`/admin/mkt/prospects/${a.company.id}`} className="font-semibold text-[#0A1628] hover:text-[#F97316] flex items-center gap-1">
                          {a.company.name} <ExternalLink size={10} className="opacity-40" />
                        </Link>
                        {a.company.city && <span className="text-xs text-slate-400">{a.company.city}</span>}
                      </td>
                      <td className="px-5 py-3">
                        {a.campaign && <span className="text-xs bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full font-semibold">Campaign: {a.campaign.name}</span>}
                        {a.sequence && <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-semibold">Sequence: {a.sequence.name}</span>}
                        {!a.campaign && !a.sequence && <span className="text-xs text-slate-400">Direct</span>}
                      </td>
                      <td className="px-5 py-3 text-slate-400">{fmtDate(a.attributedAt)}</td>
                      <td className="px-5 py-3 text-right font-black text-emerald-600">${a.amount.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} className="px-5 py-3 text-sm font-bold text-slate-500 text-right">Total</td>
                    <td className="px-5 py-3 text-right font-black text-emerald-700">
                      ${attributions.reduce((s, a) => s + a.amount, 0).toLocaleString()}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
