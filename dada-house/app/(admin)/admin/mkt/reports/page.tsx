"use client";
import { useEffect, useState } from "react";
import { BarChart3, Loader2, TrendingUp, Mail, MousePointer, UserCheck, DollarSign } from "lucide-react";

type Report = {
  period: string;
  emailsSent: number;
  delivered: number;
  opened: number;
  clicked: number;
  conversions: number;
  revenue: number;
};

type Stats = {
  deliveryRate: number;
  openRate: number;
  clickRate: number;
  conversionRate: number;
  revenuePerEmail: number;
  topSequence?: string;
  topCampaign?: string;
};

export default function ReportsPage() {
  const [weekly, setWeekly] = useState<Report[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/admin/mkt/reports")
      .then(r => r.json())
      .then(d => { setWeekly(d.weekly ?? []); setStats(d.stats ?? null); })
      .finally(() => setLoading(false));
  }, []);

  const maxSent = Math.max(...weekly.map(w => w.emailsSent), 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0A1628]">Marketing Reports</h1>
        <p className="text-sm text-slate-400 mt-1">Email performance, funnel analytics, and campaign ROI</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
      ) : (
        <>
          {/* KPI tiles */}
          {stats && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: "Delivery Rate", value: `${stats.deliveryRate.toFixed(1)}%`, icon: Mail, color: "text-blue-600 bg-blue-50" },
                { label: "Open Rate", value: `${stats.openRate.toFixed(1)}%`, icon: TrendingUp, color: "text-orange-600 bg-orange-50" },
                { label: "Click Rate", value: `${stats.clickRate.toFixed(1)}%`, icon: MousePointer, color: "text-purple-600 bg-purple-50" },
                { label: "Conversion Rate", value: `${stats.conversionRate.toFixed(1)}%`, icon: UserCheck, color: "text-emerald-600 bg-emerald-50" },
                { label: "Revenue / Email", value: `$${stats.revenuePerEmail.toFixed(2)}`, icon: DollarSign, color: "text-green-600 bg-green-50" },
              ].map(k => (
                <div key={k.label} className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${k.color}`}>
                    <k.icon size={16} />
                  </div>
                  <p className="text-xs text-slate-400">{k.label}</p>
                  <p className="text-2xl font-black text-[#0A1628]">{k.value}</p>
                </div>
              ))}
            </div>
          )}

          {/* Highlights */}
          {stats && (stats.topSequence || stats.topCampaign) && (
            <div className="grid sm:grid-cols-2 gap-4">
              {stats.topSequence && (
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <p className="text-xs text-slate-400 mb-1">Top Performing Sequence</p>
                  <p className="font-black text-[#0A1628]">{stats.topSequence}</p>
                </div>
              )}
              {stats.topCampaign && (
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <p className="text-xs text-slate-400 mb-1">Top Performing Campaign</p>
                  <p className="font-black text-[#0A1628]">{stats.topCampaign}</p>
                </div>
              )}
            </div>
          )}

          {/* Weekly chart */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="font-black text-[#0A1628] mb-5">Weekly Email Volume (Last 8 Weeks)</h2>
            {weekly.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <BarChart3 size={36} className="text-slate-200 mb-3" />
                <p className="text-slate-400">No email data yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {weekly.map(w => (
                  <div key={w.period} className="grid grid-cols-[6rem_1fr_auto] items-center gap-3">
                    <span className="text-xs text-slate-400 font-mono">{w.period}</span>
                    <div className="relative h-6 bg-slate-100 rounded-full overflow-hidden">
                      {/* sent bar */}
                      <div className="absolute inset-y-0 left-0 bg-slate-200 rounded-full"
                        style={{ width: `${(w.emailsSent / maxSent) * 100}%` }} />
                      {/* opened bar */}
                      {w.emailsSent > 0 && (
                        <div className="absolute inset-y-0 left-0 bg-orange-300 rounded-full"
                          style={{ width: `${(w.opened / maxSent) * 100}%` }} />
                      )}
                      {/* clicked bar */}
                      {w.emailsSent > 0 && (
                        <div className="absolute inset-y-0 left-0 bg-orange-500 rounded-full"
                          style={{ width: `${(w.clicked / maxSent) * 100}%` }} />
                      )}
                    </div>
                    <div className="text-xs text-slate-500 text-right whitespace-nowrap">
                      <span className="font-bold text-[#0A1628]">{w.emailsSent}</span> sent · <span className="text-orange-500">{w.opened}</span> opened · <span className="text-orange-600 font-bold">{w.clicked}</span> clicked
                    </div>
                  </div>
                ))}
                <div className="flex items-center gap-4 mt-2 text-xs text-slate-400">
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-slate-200 inline-block" /> Sent</span>
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-orange-300 inline-block" /> Opened</span>
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-orange-500 inline-block" /> Clicked</span>
                </div>
              </div>
            )}
          </div>

          {/* Funnel */}
          {weekly.length > 0 && (() => {
            const totals = weekly.reduce((acc, w) => ({
              sent: acc.sent + w.emailsSent,
              delivered: acc.delivered + w.delivered,
              opened: acc.opened + w.opened,
              clicked: acc.clicked + w.clicked,
              conversions: acc.conversions + w.conversions,
            }), { sent: 0, delivered: 0, opened: 0, clicked: 0, conversions: 0 });
            const max = Math.max(totals.sent, 1);
            return (
              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <h2 className="font-black text-[#0A1628] mb-5">Email Funnel (All Time)</h2>
                <div className="space-y-3">
                  {[
                    { label: "Sent", value: totals.sent, color: "bg-slate-300" },
                    { label: "Delivered", value: totals.delivered, color: "bg-blue-300" },
                    { label: "Opened", value: totals.opened, color: "bg-orange-300" },
                    { label: "Clicked", value: totals.clicked, color: "bg-orange-500" },
                    { label: "Converted", value: totals.conversions, color: "bg-emerald-500" },
                  ].map(step => (
                    <div key={step.label} className="flex items-center gap-3">
                      <span className="text-xs text-slate-400 w-20 text-right">{step.label}</span>
                      <div className="flex-1 h-7 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full ${step.color} rounded-full transition-all`}
                          style={{ width: `${(step.value / max) * 100}%` }} />
                      </div>
                      <span className="text-xs font-bold text-[#0A1628] w-12">{step.value.toLocaleString()}</span>
                      <span className="text-xs text-slate-400 w-10">{max > 0 ? ((step.value / max) * 100).toFixed(0) : 0}%</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}
