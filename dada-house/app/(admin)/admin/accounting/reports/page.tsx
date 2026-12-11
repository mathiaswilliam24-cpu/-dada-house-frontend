"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Calendar, TrendingUp, TrendingDown, RefreshCw, AlertCircle,
  CheckCircle, BarChart3, Package, DollarSign,
} from "lucide-react";
import Link from "next/link";

type PeriodSummary = {
  label: string;
  from: string;
  to: string;
  revenue: number;
  invoiceRevenue: number;
  fieldPayments: number;
  materialCosts: number;
  processingFees: number;
  grossProfit: number;
  grossMargin: number;
  netProfit: number;
  netMargin: number;
  jobsCompleted: number;
  invoicesPaid: number;
  avgRevenuePerJob: number;
  target: number;
  breakEven: number;
  pctOfTarget: number;
  achievedBreakEven: boolean;
  dailyOpCost: number;
};

type ReportData = { type: string; results: PeriodSummary[]; generatedAt: string };

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const fmtPct = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1)}%`;

function PctBadge({ pct }: { pct: number }) {
  const color = pct >= 100 ? "bg-green-100 text-green-700"
    : pct >= 70 ? "bg-amber-100 text-amber-700"
    : "bg-red-100 text-red-600";
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${color}`}>{pct}%</span>;
}

function MiniBar({ value, max, color = "#f97316" }: { value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mt-1">
      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
    </div>
  );
}

function PeriodRow({ s, maxRev, isFirst }: { s: PeriodSummary; maxRev: number; isFirst: boolean }) {
  const [expanded, setExpanded] = useState(isFirst);
  const trend = s.netProfit >= 0 ? "up" : "down";

  return (
    <div className={`bg-white rounded-xl border shadow-sm overflow-hidden ${isFirst ? "border-orange-200" : "border-gray-100"}`}>
      <button
        onClick={() => setExpanded((p) => !p)}
        className="w-full flex items-center gap-4 p-4 text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-gray-800">{s.label}</p>
            {isFirst && <span className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full font-medium">Current</span>}
          </div>
          <MiniBar value={s.revenue} max={maxRev} color={s.pctOfTarget >= 100 ? "#10b981" : "#f97316"} />
        </div>
        <div className="text-right hidden sm:block w-28">
          <p className="font-semibold text-gray-900">{fmt(s.revenue)}</p>
          <PctBadge pct={s.pctOfTarget} />
        </div>
        <div className="text-right hidden md:block w-24">
          <p className={`font-semibold text-sm ${s.netProfit >= 0 ? "text-green-600" : "text-red-500"}`}>
            {s.netProfit >= 0 ? "+" : ""}{fmt(s.netProfit)}
          </p>
          <p className="text-xs text-gray-400">net profit</p>
        </div>
        <div className="flex items-center gap-2">
          {s.achievedBreakEven
            ? <CheckCircle size={14} className="text-green-500" />
            : <AlertCircle size={14} className="text-amber-500" />}
          {trend === "up"
            ? <TrendingUp size={14} className="text-green-500" />
            : <TrendingDown size={14} className="text-red-400" />}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-gray-50 p-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {[
              { label: "Revenue", value: fmt(s.revenue), sub: `Target: ${fmt(s.target)}` },
              { label: "Gross Profit", value: fmt(s.grossProfit), sub: `Margin: ${s.grossMargin}%` },
              { label: "Net Profit", value: fmt(s.netProfit), sub: `Margin: ${s.netMargin}%`, color: s.netProfit >= 0 ? "text-green-600" : "text-red-500" },
              { label: "Jobs Done", value: String(s.jobsCompleted), sub: `Avg: ${fmt(s.avgRevenuePerJob)}/job` },
            ].map(({ label, value, sub, color }) => (
              <div key={label} className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-400">{label}</p>
                <p className={`font-bold text-sm ${color ?? "text-gray-900"}`}>{value}</p>
                <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            {/* Revenue breakdown */}
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Revenue</p>
              <div className="space-y-1.5">
                <div className="flex justify-between"><span className="text-gray-500">Invoices paid</span><span className="font-medium">{fmt(s.invoiceRevenue)}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Field payments</span><span className="font-medium">{fmt(s.fieldPayments)}</span></div>
                <div className="flex justify-between font-semibold border-t border-gray-100 pt-1"><span>Total collected</span><span>{fmt(s.revenue)}</span></div>
              </div>
            </div>

            {/* Cost breakdown */}
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Costs</p>
              <div className="space-y-1.5">
                <div className="flex justify-between"><span className="text-gray-500">Material costs</span><span className="text-red-400">-{fmt(s.materialCosts)}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Operating alloc.</span><span className="text-red-400">-{fmt(s.dailyOpCost)}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Processing fees</span><span className="text-red-400">-{fmt(s.processingFees)}</span></div>
                <div className="flex justify-between font-semibold border-t border-gray-100 pt-1">
                  <span>Net profit</span>
                  <span className={s.netProfit >= 0 ? "text-green-600" : "text-red-500"}>{fmt(s.netProfit)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-3 text-xs">
            {s.achievedBreakEven
              ? <span className="flex items-center gap-1 text-green-600 font-medium"><CheckCircle size={12} />Break-even achieved</span>
              : <span className="flex items-center gap-1 text-amber-600 font-medium"><AlertCircle size={12} />Break-even NOT reached (need {fmt(s.breakEven - s.revenue)} more)</span>}
            <span className="text-gray-400">·</span>
            <span className="text-gray-400">{s.invoicesPaid} invoices paid</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReportsPage() {
  const [type, setType] = useState<"weekly" | "monthly">("weekly");
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (t: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/accounting/reports?type=${t}`);
      if (!res.ok) throw new Error(await res.text());
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(type); }, [type, load]);

  const results = data?.results ?? [];
  const maxRev = Math.max(...results.map((r) => Math.max(r.revenue, r.target)), 1);

  // Summary stats across all periods shown
  const totalRev = results.reduce((s, r) => s + r.revenue, 0);
  const totalJobs = results.reduce((s, r) => s + r.jobsCompleted, 0);
  const totalProfit = results.reduce((s, r) => s + r.netProfit, 0);
  const breakEvenCount = results.filter((r) => r.achievedBreakEven).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-1 text-sm text-gray-400 mb-1">
            <Link href="/admin/accounting" className="hover:text-orange-500">Financial Performance</Link>
            <span>/</span>
            <span className="text-gray-600">Reports</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Financial Reports</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-100 rounded-lg p-1">
            {(["weekly", "monthly"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${type === t ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"}`}
              >
                {t === "weekly" ? "Weekly" : "Monthly"}
              </button>
            ))}
          </div>
          <button onClick={() => load(type)} className="p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
            <RefreshCw size={14} className="text-gray-500" />
          </button>
          <Link href="/admin/accounting/pnl" className="flex items-center gap-1.5 px-3 py-2 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600">
            <BarChart3 size={14} />P&L Statement
          </Link>
        </div>
      </div>

      {/* Aggregate summary */}
      {!loading && results.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { icon: DollarSign, label: `${results.length}-${type === "weekly" ? "Week" : "Month"} Revenue`, value: fmt(totalRev), color: "text-orange-500", bg: "bg-orange-50" },
            { icon: TrendingUp, label: "Net Profit (total)", value: fmt(totalProfit), color: totalProfit >= 0 ? "text-green-500" : "text-red-500", bg: totalProfit >= 0 ? "bg-green-50" : "bg-red-50" },
            { icon: Calendar, label: "Jobs Completed", value: totalJobs.toLocaleString(), color: "text-blue-500", bg: "bg-blue-50" },
            { icon: CheckCircle, label: "Break-even Achieved", value: `${breakEvenCount}/${results.length}`, color: "text-indigo-500", bg: "bg-indigo-50" },
          ].map(({ icon: Icon, label, value, color, bg }) => (
            <div key={label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
              <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
                <Icon className={color} size={16} />
              </div>
              <div>
                <p className="text-xs text-gray-400">{label}</p>
                <p className={`font-bold text-sm ${color}`}>{value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Chart: revenue bars */}
      {!loading && results.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-800 mb-4">{type === "weekly" ? "Last 10 Weeks" : "Last 12 Months"}</h2>
          <div className="flex items-end gap-1.5 h-28">
            {[...results].reverse().map((r, i) => {
              const revH = maxRev > 0 ? (r.revenue / maxRev) * 100 : 0;
              const tgtH = maxRev > 0 ? (r.target / maxRev) * 100 : 0;
              const isLast = i === results.length - 1;
              return (
                <div key={r.from} className="flex-1 flex flex-col items-center gap-0.5 group relative">
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs rounded px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 whitespace-nowrap">
                    {r.label}: {fmt(r.revenue)}
                  </div>
                  <div className="w-full flex items-end gap-px h-24">
                    <div className="flex-1 rounded-t bg-slate-200" style={{ height: `${tgtH}%`, minHeight: 2 }} />
                    <div
                      className="flex-1 rounded-t transition-all"
                      style={{ height: `${revH}%`, backgroundColor: isLast ? "#f97316" : r.revenue >= r.target ? "#10b981" : "#f97316", minHeight: r.revenue > 0 ? 2 : 0 }}
                    />
                  </div>
                  <span className={`text-[9px] truncate max-w-full ${isLast ? "text-orange-500 font-semibold" : "text-gray-400"}`}>
                    {r.label.replace("This ", "").replace("Last ", "↩")}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
            <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded bg-orange-500 inline-block" />Actual</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded bg-slate-200 inline-block" />Target</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded bg-green-500 inline-block" />Above target</span>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
        </div>
      )}
      {error && <div className="text-red-500 flex items-center gap-2 text-sm"><AlertCircle size={16} />{error}</div>}

      {/* Period rows */}
      {!loading && (
        <div className="space-y-3">
          {results.map((r, i) => (
            <PeriodRow key={r.from} s={r} maxRev={maxRev} isFirst={i === 0} />
          ))}
        </div>
      )}
    </div>
  );
}
