"use client";
import { useEffect, useState } from "react";
import { BarChart3, Loader2, TrendingUp, MessageSquare, MousePointerClick, UserMinus } from "lucide-react";

type Campaign = {
  id: string; name: string; status: string; listName: string | null;
  totalSent: number; totalDelivered: number; totalReplies: number;
  totalClicked: number; totalOptOuts: number; totalFailed: number;
  totalConversions: number; totalRevenue: number;
  clickRate: string; cost: number; sentAt: string | null;
};

type Overview = {
  sent: number; delivered: number; replies: number;
  clicked: number; optOuts: number; cost: number;
  clickRate: string; optOutRate: string;
};

function pct(num: number, den: number) {
  if (!den) return "0%";
  return (num / den * 100).toFixed(1) + "%";
}

function fmt(s: string) {
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const STATUS_COLORS: Record<string, string> = {
  SENT: "bg-green-100 text-green-700",
  SENDING: "bg-blue-100 text-blue-700",
  DRAFT: "bg-slate-100 text-slate-500",
  SCHEDULED: "bg-purple-100 text-purple-700",
  PAUSED: "bg-yellow-100 text-yellow-700",
};

export default function SmsAnalyticsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/mkt/sms/analytics").then(r => r.json()).then(d => {
      setCampaigns(d.campaigns ?? []);
      setOverview(d.overview ?? null);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>;

  const tiles = overview ? [
    { label: "Total Sent", value: overview.sent, icon: MessageSquare, color: "text-blue-600 bg-blue-50" },
    { label: "Delivered", value: overview.delivered, sub: pct(overview.delivered, overview.sent), icon: TrendingUp, color: "text-green-600 bg-green-50" },
    { label: "Clicks", value: overview.clicked, sub: overview.clickRate + "%", icon: MousePointerClick, color: "text-orange-500 bg-orange-50" },
    { label: "Opt-Outs", value: overview.optOuts, sub: overview.optOutRate + "%", icon: UserMinus, color: "text-red-500 bg-red-50" },
  ] : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0A1628]">SMS Analytics</h1>
        <p className="text-slate-400 text-sm mt-0.5">Delivery rates, clicks and opt-outs across all campaigns</p>
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-4 gap-3">
        {tiles.map(t => (
          <div key={t.label} className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${t.color}`}>
              <t.icon size={16} />
            </div>
            <p className="text-2xl font-black text-[#0A1628]">{t.value.toLocaleString()}</p>
            <p className="text-sm text-slate-400 mt-0.5">{t.label}</p>
            {t.sub && <p className="text-xs font-bold text-slate-500 mt-0.5">{t.sub}</p>}
          </div>
        ))}
      </div>

      {/* Campaign table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <BarChart3 size={16} className="text-[#F97316]" />
          <h2 className="font-bold text-[#0A1628]">Campaign Breakdown</h2>
        </div>
        {campaigns.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">No campaigns yet</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 font-semibold uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-3 text-left">Campaign</th>
                  <th className="px-5 py-3 text-left">Status</th>
                  <th className="px-5 py-3 text-right">Sent</th>
                  <th className="px-5 py-3 text-right">Delivered</th>
                  <th className="px-5 py-3 text-right">Clicks</th>
                  <th className="px-5 py-3 text-right">Replies</th>
                  <th className="px-5 py-3 text-right">Opt-Outs</th>
                  <th className="px-5 py-3 text-right">Failed</th>
                  <th className="px-5 py-3 text-left">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {campaigns.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#0A1628]">{c.name}</p>
                      {c.listName && <p className="text-xs text-slate-400">{c.listName}</p>}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${STATUS_COLORS[c.status] ?? "bg-slate-100 text-slate-500"}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono">{c.totalSent}</td>
                    <td className="px-5 py-3 text-right">
                      <span className="font-mono">{c.totalDelivered}</span>
                      <span className="text-xs text-slate-400 ml-1">{pct(c.totalDelivered, c.totalSent)}</span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="font-mono">{c.totalClicked}</span>
                      <span className="text-xs text-slate-400 ml-1">{c.clickRate}%</span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono">{c.totalReplies}</td>
                    <td className="px-5 py-3 text-right">
                      {c.totalOptOuts > 0
                        ? <span className="text-red-600 font-mono">{c.totalOptOuts}</span>
                        : <span className="font-mono text-slate-400">0</span>}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {c.totalFailed > 0
                        ? <span className="text-orange-500 font-mono">{c.totalFailed}</span>
                        : <span className="font-mono text-slate-400">0</span>}
                    </td>
                    <td className="px-5 py-3 text-slate-400 text-xs">{c.sentAt ? fmt(c.sentAt) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
