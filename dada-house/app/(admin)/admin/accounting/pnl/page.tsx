"use client";

import { useEffect, useState, useCallback } from "react";
import {
  TrendingUp, TrendingDown, AlertCircle, RefreshCw,
  DollarSign, ChevronLeft, ChevronRight, FileBarChart,
} from "lucide-react";
import Link from "next/link";

type PnLData = {
  label: string;
  from: string;
  to: string;
  workDays: number;
  jobs: number;
  revenue: {
    invoices: number;
    fieldPayments: number;
    total: number;
    byMethod: Record<string, number>;
    invoiceCount: number;
  };
  cogs: { materials: number; total: number };
  grossProfit: number;
  grossMarginPct: number;
  opex: {
    payroll: number;
    payrollSource: "actual" | "allocated";
    overhead: number;
    processingFees: number;
    total: number;
  };
  operatingProfit: number;
  operatingMarginPct: number;
  targets: {
    revenue: number;
    breakEven: number;
    targetMargin: number;
    pctOfTarget: number;
    achievedBreakEven: boolean;
  };
  generatedAt: string;
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const fmtPct = (n: number) => `${n >= 0 ? "" : ""}${n.toFixed(1)}%`;

function Row({
  label, value, indent = false, bold = false, top = false, positive,
  note,
}: {
  label: string; value: number; indent?: boolean; bold?: boolean; top?: boolean; positive?: boolean; note?: string;
}) {
  const isPositive = positive !== undefined ? positive : value >= 0;
  return (
    <div className={`flex items-center justify-between py-2 ${top ? "border-t border-gray-200 mt-1" : ""} ${indent ? "pl-6" : ""}`}>
      <div className="flex items-center gap-2">
        <span className={`text-sm ${bold ? "font-semibold text-gray-900" : "text-gray-500"}`}>{label}</span>
        {note && <span className="text-xs text-gray-400 italic">({note})</span>}
      </div>
      <span className={`text-sm tabular-nums ${bold ? "font-bold" : "font-medium"} ${isPositive ? (bold ? "text-gray-900" : "text-gray-700") : "text-red-500"}`}>
        {value < 0 ? `-${fmt(Math.abs(value))}` : fmt(value)}
      </span>
    </div>
  );
}

function Section({ title, children, color = "bg-gray-50" }: { title: string; children: React.ReactNode; color?: string }) {
  return (
    <div className={`rounded-xl border border-gray-100 overflow-hidden mb-4`}>
      <div className={`${color} px-4 py-2.5 border-b border-gray-100`}>
        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">{title}</h3>
      </div>
      <div className="bg-white px-4 divide-y divide-gray-50">{children}</div>
    </div>
  );
}

function KPICard({ label, value, sub, positive, color }: { label: string; value: string; sub?: string; positive?: boolean; color?: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className={`text-xl font-bold ${color ?? (positive === false ? "text-red-500" : positive ? "text-green-600" : "text-gray-900")}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function PnLPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1); // 1-12
  const [viewYTD, setViewYTD] = useState(false);
  const [data, setData] = useState<PnLData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = viewYTD ? `?year=${year}` : `?month=${year}-${String(month).padStart(2, "0")}`;
      const res = await fetch(`/api/admin/accounting/pnl${qs}`);
      if (!res.ok) throw new Error(await res.text());
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [year, month, viewYTD]);

  useEffect(() => { load(); }, [load]);

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;
    if (isCurrentMonth) return;
    if (month === 12) { setMonth(1); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;

  const d = data;
  const methodLabels: Record<string, string> = {
    CREDIT_CARD: "Credit Card", CASH: "Cash", CHECK: "Check",
    ZELLE: "Zelle", FINANCING: "Financing", UNKNOWN: "Other",
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-1 text-sm text-gray-400 mb-1">
            <Link href="/admin/accounting" className="hover:text-orange-500">Financial Performance</Link>
            <span>/</span>
            <span className="text-gray-600">P&L Statement</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">P&L Statement</h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/admin/accounting/reports" className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-50">
            <FileBarChart size={14} />Reports
          </Link>
          <button onClick={load} className="p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
            <RefreshCw size={14} className="text-gray-500" />
          </button>
        </div>
      </div>

      {/* Period selector */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3 flex-wrap">
        <div className="flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setViewYTD(false)}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${!viewYTD ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"}`}
          >Monthly</button>
          <button
            onClick={() => setViewYTD(true)}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${viewYTD ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"}`}
          >YTD</button>
        </div>

        {!viewYTD ? (
          <div className="flex items-center gap-2">
            <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
              <ChevronLeft size={16} />
            </button>
            <span className="font-semibold text-gray-800 min-w-[140px] text-center">
              {new Date(year, month - 1).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </span>
            <button onClick={nextMonth} disabled={isCurrentMonth} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 disabled:opacity-30">
              <ChevronRight size={16} />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button onClick={() => setYear((y) => y - 1)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
              <ChevronLeft size={16} />
            </button>
            <span className="font-semibold text-gray-800 min-w-[80px] text-center">{year}</span>
            <button onClick={() => setYear((y) => y + 1)} disabled={year >= now.getFullYear()} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 disabled:opacity-30">
              <ChevronRight size={16} />
            </button>
          </div>
        )}

        {d && (
          <span className="text-xs text-gray-400 ml-auto">{d.workDays} work days · {d.jobs} jobs</span>
        )}
      </div>

      {loading && (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
        </div>
      )}
      {error && <div className="text-red-500 flex items-center gap-2 text-sm"><AlertCircle size={16} />{error}</div>}

      {d && !loading && (
        <>
          {/* KPI summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <KPICard
              label="Revenue"
              value={fmt(d.revenue.total)}
              sub={`${d.targets.pctOfTarget}% of target`}
              color="text-gray-900"
            />
            <KPICard
              label="Gross Profit"
              value={fmt(d.grossProfit)}
              sub={`${fmtPct(d.grossMarginPct)} margin`}
              positive={d.grossProfit >= 0}
            />
            <KPICard
              label="Net Income"
              value={fmt(d.operatingProfit)}
              sub={`${fmtPct(d.operatingMarginPct)} margin`}
              positive={d.operatingProfit >= 0}
            />
            <KPICard
              label="vs Target"
              value={`${d.targets.pctOfTarget}%`}
              sub={d.targets.achievedBreakEven ? "Break-even ✓" : `Need ${fmt(d.targets.breakEven - d.revenue.total)} more`}
              positive={d.targets.pctOfTarget >= 100}
            />
          </div>

          {/* P&L Statement */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="bg-[#0A1628] px-5 py-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-white">Income Statement</h2>
                  <p className="text-xs text-white/50">{d.label}</p>
                </div>
                {d.operatingProfit >= 0
                  ? <TrendingUp className="text-green-400" size={20} />
                  : <TrendingDown className="text-red-400" size={20} />}
              </div>
            </div>

            <div className="px-5 py-2">
              {/* Revenue */}
              <div className="pb-2">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider pt-3 pb-1">Revenue</p>
                {d.revenue.invoices > 0 && (
                  <Row label="Invoice payments" value={d.revenue.invoices} indent />
                )}
                {d.revenue.fieldPayments > 0 && (
                  <Row label="Field payments" value={d.revenue.fieldPayments} indent />
                )}
                {Object.entries(d.revenue.byMethod).length > 0 && (
                  <div className="pl-6 space-y-0.5 mt-1 mb-1">
                    <p className="text-[11px] text-gray-300 font-medium uppercase tracking-wider">By method</p>
                    {Object.entries(d.revenue.byMethod).map(([m, v]) => (
                      <div key={m} className="flex justify-between text-xs text-gray-400">
                        <span className="pl-3">{methodLabels[m] ?? m}</span>
                        <span className="tabular-nums">{fmt(v)}</span>
                      </div>
                    ))}
                  </div>
                )}
                <Row label="Total Revenue" value={d.revenue.total} bold top />
              </div>

              {/* COGS */}
              <div className="border-t border-gray-100 pb-2">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider pt-3 pb-1">Cost of Goods Sold</p>
                <Row label="Parts & Materials" value={-d.cogs.materials} indent positive={false} />
                <Row label="Gross Profit" value={d.grossProfit} bold top positive={d.grossProfit >= 0} />
                <div className="pb-1">
                  <div className="flex justify-between text-xs text-gray-400 mt-0.5 pl-6">
                    <span>Gross margin</span>
                    <span className="tabular-nums">{fmtPct(d.grossMarginPct)}</span>
                  </div>
                </div>
              </div>

              {/* OpEx */}
              <div className="border-t border-gray-100 pb-2">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider pt-3 pb-1">Operating Expenses</p>
                <Row
                  label="Payroll"
                  value={-d.opex.payroll}
                  indent
                  positive={false}
                  note={d.opex.payrollSource === "allocated" ? "allocated" : "actual"}
                />
                <Row label="Overhead (fixed)" value={-d.opex.overhead} indent positive={false} note="allocated" />
                <Row label="Processing fees" value={-d.opex.processingFees} indent positive={false} />
                <Row label="Total OpEx" value={-d.opex.total} bold top positive={false} />
              </div>

              {/* Net */}
              <div className="border-t-2 border-gray-900 pb-3">
                <div className="flex items-center justify-between py-3">
                  <span className="font-bold text-gray-900 text-base">Net Operating Income</span>
                  <span className={`text-base font-bold tabular-nums ${d.operatingProfit >= 0 ? "text-green-600" : "text-red-500"}`}>
                    {d.operatingProfit >= 0 ? "" : "-"}{fmt(Math.abs(d.operatingProfit))}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-gray-400">
                  <span>Operating margin</span>
                  <span className="tabular-nums">{fmtPct(d.operatingMarginPct)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* vs Target */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold text-gray-800 mb-4">vs Targets</h3>
            <div className="space-y-3">
              {[
                {
                  label: "Revenue vs Target",
                  actual: d.revenue.total,
                  target: d.targets.revenue,
                  pct: d.targets.pctOfTarget,
                },
                {
                  label: "Revenue vs Break-even",
                  actual: d.revenue.total,
                  target: d.targets.breakEven,
                  pct: d.targets.breakEven > 0 ? Math.round((d.revenue.total / d.targets.breakEven) * 100) : 0,
                },
              ].map(({ label, actual, target, pct }) => {
                const color = pct >= 100 ? "#10b981" : pct >= 70 ? "#f97316" : "#ef4444";
                return (
                  <div key={label}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-500">{label}</span>
                      <span className="font-semibold text-gray-900">{fmt(actual)} / {fmt(target)}</span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: color }}
                      />
                    </div>
                    <p className="text-right text-xs mt-0.5" style={{ color }}>{pct}%</p>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
