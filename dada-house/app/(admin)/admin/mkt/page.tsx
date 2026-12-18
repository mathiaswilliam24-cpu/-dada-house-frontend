"use client";
import { useEffect, useState, useCallback } from "react";
import {
  Building2, Users2, TrendingUp, DollarSign, Flame, Mail, MousePointer,
  UserCheck, BarChart3, ArrowRight, Loader2, RefreshCw,
} from "lucide-react";
import Link from "next/link";

type Stats = {
  totalProspects: number;
  registered: number;
  hotLeads: number;
  totalSent: number;
  totalClicked: number;
  totalRevenue: number;
};
type StatusCount = { status: string; count: number };
type RecentConversion = {
  id: string; conversionType: string; amount?: number; occurredAt: string;
  company: { name: string; city: string } | null;
  campaign: { name: string } | null;
};
type RecentCampaign = {
  id: string; name: string; status: string;
  totalSent: number; totalClicked: number; totalConversions: number; totalRevenue: number;
  sentAt: string | null;
};

const STATUS_LABELS: Record<string, string> = {
  NEW_PROSPECT: "New Prospect", NOT_CONTACTED: "Not Contacted", EMAIL_SENT: "Email Sent",
  EMAIL_DELIVERED: "Delivered", EMAIL_OPENED: "Opened", LINK_CLICKED: "Link Clicked",
  INTERESTED: "Interested", REGISTRATION_STARTED: "Reg. Started", REGISTERED: "Registered",
  BOOKING_STARTED: "Booking Started", FIRST_BOOKING: "First Booking",
  ACTIVE_CUSTOMER: "Active Customer", REPEAT_CUSTOMER: "Repeat Customer",
  UNSUBSCRIBED: "Unsubscribed", INVALID_EMAIL: "Invalid Email", BOUNCED: "Bounced",
  SUPPRESSED: "Suppressed",
};
const STATUS_COLORS: Record<string, string> = {
  REGISTERED: "bg-green-500", ACTIVE_CUSTOMER: "bg-emerald-500", FIRST_BOOKING: "bg-teal-500",
  LINK_CLICKED: "bg-orange-400", INTERESTED: "bg-amber-400",
  EMAIL_OPENED: "bg-blue-400", EMAIL_DELIVERED: "bg-blue-300", EMAIL_SENT: "bg-slate-300",
  NEW_PROSPECT: "bg-slate-200", BOUNCED: "bg-red-400", UNSUBSCRIBED: "bg-gray-400",
};

function fmt(n: number) { return n.toLocaleString("en-US"); }
function fmtMoney(n: number) { return `$${n.toLocaleString("en-US", { minimumFractionDigits: 0 })}` }
function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function MktOverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [statusCounts, setStatusCounts] = useState<StatusCount[]>([]);
  const [recentConversions, setRecentConversions] = useState<RecentConversion[]>([]);
  const [recentCampaigns, setRecentCampaigns] = useState<RecentCampaign[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/mkt/overview");
      const d = await res.json();
      setStats(d.stats);
      setStatusCounts(d.statusCounts);
      setRecentConversions(d.recentConversions);
      setRecentCampaigns(d.recentCampaigns);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-6 h-6 animate-spin text-[#F97316]" />
    </div>
  );

  const totalStatus = statusCounts.reduce((s, c) => s + c.count, 0) || 1;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">PM Marketing Center</h1>
          <p className="text-slate-500 text-sm mt-0.5">Property Management Prospect & Campaign Analytics</p>
        </div>
        <div className="flex gap-3">
          <button onClick={load} className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-500">
            <RefreshCw size={16} />
          </button>
          <Link href="/admin/mkt/import"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F97316] text-white text-sm font-bold rounded-xl hover:bg-orange-600">
            Import Contacts
          </Link>
          <Link href="/admin/mkt/campaigns"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A1628] text-white text-sm font-bold rounded-xl hover:bg-slate-800">
            New Campaign
          </Link>
        </div>
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: "Total Prospects", value: fmt(stats?.totalProspects ?? 0), icon: Building2, color: "text-[#0A1628] bg-slate-100" },
          { label: "Registered", value: fmt(stats?.registered ?? 0), icon: UserCheck, color: "text-green-700 bg-green-50" },
          { label: "Hot Leads", value: fmt(stats?.hotLeads ?? 0), icon: Flame, color: "text-orange-700 bg-orange-50" },
          { label: "Emails Sent", value: fmt(stats?.totalSent ?? 0), icon: Mail, color: "text-blue-700 bg-blue-50" },
          { label: "Total Clicks", value: fmt(stats?.totalClicked ?? 0), icon: MousePointer, color: "text-purple-700 bg-purple-50" },
          { label: "Revenue", value: fmtMoney(stats?.totalRevenue ?? 0), icon: DollarSign, color: "text-emerald-700 bg-emerald-50" },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${kpi.color}`}>
              <kpi.icon size={18} />
            </div>
            <p className="text-2xl font-black text-[#0A1628]">{kpi.value}</p>
            <p className="text-xs text-slate-400 mt-0.5 font-medium">{kpi.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Prospect funnel */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-black text-[#0A1628] mb-5">Prospect Funnel</h2>
          <div className="space-y-3">
            {statusCounts
              .sort((a, b) => b.count - a.count)
              .slice(0, 10)
              .map((s) => (
                <div key={s.status} className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 w-32 shrink-0">{STATUS_LABELS[s.status] ?? s.status}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${STATUS_COLORS[s.status] ?? "bg-slate-300"}`}
                      style={{ width: `${Math.round((s.count / totalStatus) * 100)}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-slate-700 w-10 text-right">{s.count}</span>
                </div>
              ))}
          </div>
        </div>

        {/* Recent conversions */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-black text-[#0A1628] mb-4">Recent Conversions</h2>
          {recentConversions.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-8">No conversions yet</p>
          ) : (
            <div className="space-y-3">
              {recentConversions.map((c) => (
                <div key={c.id} className="border border-slate-100 rounded-xl p-3">
                  <div className="flex justify-between items-start">
                    <p className="font-semibold text-sm text-[#0A1628]">{c.company?.name ?? "Unknown"}</p>
                    {c.amount && <span className="text-xs font-black text-green-600">${c.amount}</span>}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{c.conversionType} · {fmtDate(c.occurredAt)}</p>
                  {c.campaign && <p className="text-xs text-[#F97316] mt-0.5">via {c.campaign.name}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent campaigns */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-black text-[#0A1628]">Recent Campaigns</h2>
          <Link href="/admin/mkt/campaigns" className="text-[#F97316] text-sm font-bold hover:underline flex items-center gap-1">
            All Campaigns <ArrowRight size={14} />
          </Link>
        </div>
        {recentCampaigns.length === 0 ? (
          <p className="text-slate-400 text-sm text-center py-8">No campaigns yet — <Link href="/admin/mkt/campaigns" className="text-[#F97316] font-semibold">create one</Link></p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  {["Campaign", "Status", "Sent", "Clicked", "Conversions", "Revenue"].map(h => (
                    <th key={h} className="text-xs text-slate-400 font-semibold py-2 text-left pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentCampaigns.map(c => (
                  <tr key={c.id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="py-3 pr-4 font-semibold text-[#0A1628]">{c.name}</td>
                    <td className="py-3 pr-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        c.status === "SENT" ? "bg-green-100 text-green-700" :
                        c.status === "SENDING" ? "bg-blue-100 text-blue-700" :
                        c.status === "DRAFT" ? "bg-slate-100 text-slate-600" :
                        "bg-yellow-100 text-yellow-700"
                      }`}>{c.status}</span>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{fmt(c.totalSent)}</td>
                    <td className="py-3 pr-4 text-purple-600 font-semibold">{fmt(c.totalClicked)}</td>
                    <td className="py-3 pr-4 text-green-600 font-semibold">{fmt(c.totalConversions)}</td>
                    <td className="py-3 font-black text-emerald-600">{fmtMoney(c.totalRevenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick links */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { href: "/admin/mkt/import", label: "Import Contacts", desc: "Upload Excel / CSV", icon: Building2, color: "bg-orange-50 border-orange-200 text-orange-700" },
          { href: "/admin/mkt/prospects", label: "Prospect Database", desc: "Browse & manage leads", icon: Users2, color: "bg-blue-50 border-blue-200 text-blue-700" },
          { href: "/admin/mkt/sequences", label: "Automated Sequences", desc: "Email + SMS drip campaigns", icon: TrendingUp, color: "bg-green-50 border-green-200 text-green-700" },
          { href: "/admin/mkt/sms/campaigns", label: "SMS Campaigns", desc: "Send & track SMS blasts", icon: BarChart3, color: "bg-purple-50 border-purple-200 text-purple-700" },
          { href: "/admin/mkt/sms/inbox", label: "SMS Inbox", desc: "Replies & conversations", icon: Mail, color: "bg-teal-50 border-teal-200 text-teal-700" },
          { href: "/admin/mkt/sms/analytics", label: "SMS Analytics", desc: "Delivery, clicks, ROI", icon: BarChart3, color: "bg-indigo-50 border-indigo-200 text-indigo-700" },
        ].map(item => (
          <Link key={item.href} href={item.href}
            className={`flex items-center gap-4 p-5 rounded-2xl border ${item.color} hover:opacity-90 transition-opacity`}>
            <item.icon size={22} />
            <div>
              <p className="font-black text-sm">{item.label}</p>
              <p className="text-xs opacity-70 mt-0.5">{item.desc}</p>
            </div>
            <ArrowRight size={16} className="ml-auto opacity-50" />
          </Link>
        ))}
      </div>
    </div>
  );
}
