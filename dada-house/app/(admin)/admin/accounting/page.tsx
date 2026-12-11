"use client";

import { useEffect, useState, useCallback } from "react";
import {
  TrendingUp, DollarSign, Target, AlertCircle, CheckCircle,
  RefreshCw, Calendar, BarChart3, ArrowRight, Clock, Briefcase,
  TrendingDown, Zap,
} from "lucide-react";
import Link from "next/link";

type Targets = {
  annualRevTarget: number;
  annualFixedExpenses: number;
  annualPayroll: number;
  annualOperatingCost: number;
  annualTargetProfit: number;
  annualBreakEven: number;
  targetMargin: number;
  paymentFee: number;
  workingDaysPerYear: number;
  billableHoursPerDay: number;
  numTechnicians: number;
  quarterlyRevTarget: number;
  monthlyRevTarget: number;
  weeklyRevTarget: number;
  dailyRevTarget: number;
  hourlyRevTarget: number;
  dailyBreakEven: number;
  monthlyBreakEven: number;
  weeklyBreakEven: number;
  dailyPayrollAllocation: number;
  dailyOverheadAllocation: number;
  laborProfileName: string;
};

type DashboardData = {
  targets: Targets;
  actuals: {
    today: { revenue: number; materialCosts: number; jobsCompleted: number; pctOfTarget: number };
    week: { revenue: number; materialCosts: number; pctOfTarget: number };
    month: { revenue: number; materialCosts: number; jobsCompleted: number; pctOfTarget: number };
    ytd: { revenue: number; target: number; jobsCompleted: number; pctOfTarget: number };
  };
  monthHistory: { month: number; revenue: number; target: number }[];
  generatedAt: string;
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const fmtK = (n: number) => {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return fmt(n);
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function ProgressBar({ pct, color = "bg-orange-500" }: { pct: number; color?: string }) {
  const clamped = Math.min(pct, 100);
  return (
    <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

function KpiCard({
  label, value, sub, pct, icon: Icon, trend, color = "text-orange-500", bg = "bg-orange-50",
}: {
  label: string; value: string; sub?: string; pct?: number; icon: React.ComponentType<{ className?: string; size?: number }>;
  trend?: "up" | "down" | "neutral"; color?: string; bg?: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-500">{label}</span>
        <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center`}>
          <Icon className={color} size={18} />
        </div>
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
      {typeof pct === "number" && (
        <div className="space-y-1">
          <ProgressBar pct={pct} color={pct >= 100 ? "bg-green-500" : pct >= 70 ? "bg-orange-500" : "bg-red-400"} />
          <p className="text-xs text-gray-400">{pct}% of target</p>
        </div>
      )}
    </div>
  );
}

function TargetCard({ label, value, breakEven }: { label: string; value: number; breakEven?: number }) {
  return (
    <div className="bg-[#0A1628] text-white rounded-xl p-4 flex flex-col gap-1">
      <p className="text-xs font-semibold tracking-wider text-white/50 uppercase">{label}</p>
      <p className="text-xl font-bold">{fmtK(value)}</p>
      {breakEven !== undefined && (
        <p className="text-xs text-white/40">Break-even: {fmtK(breakEven)}</p>
      )}
    </div>
  );
}

export default function AccountingDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/accounting/dashboard");
      if (!res.ok) throw new Error(await res.text());
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3 text-red-500">
        <AlertCircle size={32} />
        <p className="text-sm">{error ?? "No data"}</p>
        <button onClick={load} className="text-sm text-gray-500 hover:text-gray-700 underline">Retry</button>
      </div>
    );
  }

  const { targets, actuals, monthHistory } = data;
  const now = new Date();
  const currentMonth = now.getMonth(); // 0-indexed

  const maxBarRevenue = Math.max(...monthHistory.map((m) => Math.max(m.revenue, m.target)), 1);

  const todaySurplus = actuals.today.revenue - targets.dailyRevTarget;
  const monthSurplus = actuals.month.revenue - targets.monthlyRevTarget;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Financial Performance</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            CEO Dashboard · {now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/accounting/daily"
            className="flex items-center gap-1.5 px-3 py-2 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600 transition-colors"
          >
            <Calendar size={15} />
            Daily Goals
          </Link>
          <button
            onClick={load}
            className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50 transition-colors"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {/* Annual Target Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <TargetCard label="Annual Target" value={targets.annualRevTarget} breakEven={targets.annualBreakEven} />
        <TargetCard label="Monthly Target" value={targets.monthlyRevTarget} breakEven={targets.monthlyBreakEven} />
        <TargetCard label="Weekly Target" value={targets.weeklyRevTarget} breakEven={targets.weeklyBreakEven} />
        <TargetCard label="Daily Target" value={targets.dailyRevTarget} breakEven={targets.dailyBreakEven} />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Today's Revenue"
          value={fmt(actuals.today.revenue)}
          sub={`Target: ${fmt(targets.dailyRevTarget)}`}
          pct={actuals.today.pctOfTarget}
          icon={DollarSign}
          color="text-orange-500"
          bg="bg-orange-50"
        />
        <KpiCard
          label="This Week"
          value={fmt(actuals.week.revenue)}
          sub={`Target: ${fmt(targets.weeklyRevTarget)}`}
          pct={actuals.week.pctOfTarget}
          icon={Calendar}
          color="text-blue-500"
          bg="bg-blue-50"
        />
        <KpiCard
          label="This Month"
          value={fmt(actuals.month.revenue)}
          sub={`Target: ${fmt(targets.monthlyRevTarget)}`}
          pct={actuals.month.pctOfTarget}
          icon={BarChart3}
          color="text-indigo-500"
          bg="bg-indigo-50"
        />
        <KpiCard
          label="YTD Revenue"
          value={fmt(actuals.ytd.revenue)}
          sub={`Target to date: ${fmt(actuals.ytd.target)}`}
          pct={actuals.ytd.pctOfTarget}
          icon={TrendingUp}
          color="text-emerald-500"
          bg="bg-emerald-50"
        />
      </div>

      {/* Daily & Monthly Surplus/Deficit + Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Today's snapshot */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">Today&apos;s Snapshot</h2>
            {todaySurplus >= 0
              ? <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full"><CheckCircle size={12} />On Track</span>
              : <span className="inline-flex items-center gap-1 text-xs font-medium text-red-500 bg-red-50 px-2 py-1 rounded-full"><AlertCircle size={12} />Deficit</span>}
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Collected</span><span className="font-semibold">{fmt(actuals.today.revenue)}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Target</span><span>{fmt(targets.dailyRevTarget)}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Break-even</span><span>{fmt(targets.dailyBreakEven)}</span></div>
            <div className="flex justify-between border-t border-gray-100 pt-2">
              <span className="text-gray-500">Material Costs</span><span className="text-red-500">-{fmt(actuals.today.materialCosts)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Jobs Completed</span><span className="font-medium">{actuals.today.jobsCompleted}</span>
            </div>
            <div className={`flex justify-between font-semibold pt-1 ${todaySurplus >= 0 ? "text-green-600" : "text-red-500"}`}>
              <span>{todaySurplus >= 0 ? "Surplus" : "Deficit"}</span>
              <span>{todaySurplus >= 0 ? "+" : ""}{fmt(todaySurplus)}</span>
            </div>
          </div>
        </div>

        {/* Monthly snapshot */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">This Month</h2>
            {monthSurplus >= 0
              ? <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full"><CheckCircle size={12} />Ahead</span>
              : <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 bg-amber-50 px-2 py-1 rounded-full"><TrendingDown size={12} />Behind</span>}
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Revenue</span><span className="font-semibold">{fmt(actuals.month.revenue)}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Monthly Target</span><span>{fmt(targets.monthlyRevTarget)}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Break-even</span><span>{fmt(targets.monthlyBreakEven)}</span></div>
            <div className="flex justify-between border-t border-gray-100 pt-2">
              <span className="text-gray-500">Material Costs</span><span className="text-red-500">-{fmt(actuals.month.materialCosts)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Jobs Completed</span><span className="font-medium">{actuals.month.jobsCompleted}</span>
            </div>
            <div className={`flex justify-between font-semibold pt-1 ${monthSurplus >= 0 ? "text-green-600" : "text-red-500"}`}>
              <span>{monthSurplus >= 0 ? "Surplus" : "Deficit"}</span>
              <span>{monthSurplus >= 0 ? "+" : ""}{fmt(monthSurplus)}</span>
            </div>
          </div>
        </div>

        {/* Operating Cost Breakdown */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-4">
          <h2 className="font-semibold text-gray-800">Operating Cost Breakdown</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Annual Payroll</span><span className="font-medium">{fmtK(targets.annualPayroll)}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Fixed Overhead</span><span>{fmtK(targets.annualFixedExpenses)}</span></div>
            <div className="flex justify-between border-t border-gray-100 pt-1">
              <span className="text-gray-500">Total Annual Cost</span><span className="font-semibold">{fmtK(targets.annualOperatingCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Target Profit Margin</span><span className="text-green-600 font-medium">{(targets.targetMargin * 100).toFixed(0)}%</span>
            </div>
            <div className="flex justify-between border-t border-gray-100 pt-1">
              <span className="text-gray-500">Annual Profit Target</span><span className="font-semibold text-green-600">{fmtK(targets.annualTargetProfit)}</span>
            </div>
          </div>
          <div className="pt-1 border-t border-gray-100 space-y-1 text-xs text-gray-400">
            <div className="flex justify-between"><span>Daily payroll alloc.</span><span>{fmt(targets.dailyPayrollAllocation)}</span></div>
            <div className="flex justify-between"><span>Daily overhead alloc.</span><span>{fmt(targets.dailyOverheadAllocation)}</span></div>
            <div className="flex justify-between"><span>Billable hrs/day ({targets.numTechnicians} tech)</span><span>{targets.billableHoursPerDay.toFixed(1)}h</span></div>
            <div className="flex justify-between"><span>Hourly target</span><span>{fmt(targets.hourlyRevTarget)}/hr</span></div>
          </div>
        </div>
      </div>

      {/* YTD Progress bar */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-800">Year-to-Date Progress</h2>
          <span className="text-sm font-bold text-gray-700">{actuals.ytd.pctOfTarget}%</span>
        </div>
        <ProgressBar
          pct={actuals.ytd.pctOfTarget}
          color={actuals.ytd.pctOfTarget >= 100 ? "bg-green-500" : actuals.ytd.pctOfTarget >= 70 ? "bg-orange-500" : "bg-red-400"}
        />
        <div className="flex justify-between text-xs text-gray-400 mt-2">
          <span>{fmt(actuals.ytd.revenue)} collected</span>
          <span>Target to date: {fmt(actuals.ytd.target)}</span>
          <span>Annual goal: {fmtK(targets.annualRevTarget)}</span>
        </div>
      </div>

      {/* Monthly Revenue Chart */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-semibold text-gray-800 mb-4">Monthly Revenue vs. Target</h2>
        <div className="flex items-end gap-2 h-40">
          {monthHistory.map((m) => {
            const revPct = (m.revenue / maxBarRevenue) * 100;
            const tgtPct = (m.target / maxBarRevenue) * 100;
            const isCurrent = m.month - 1 === currentMonth;
            const isFuture = m.month - 1 > currentMonth;
            return (
              <div key={m.month} className="flex-1 flex flex-col items-center gap-1 group relative">
                <div
                  className="absolute -top-10 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs rounded px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 whitespace-nowrap"
                >
                  {MONTHS[m.month - 1]}: {fmtK(m.revenue)} / target {fmtK(m.target)}
                </div>
                <div className="w-full flex items-end gap-0.5 h-32">
                  {/* Target line */}
                  <div
                    className="flex-1 rounded-t"
                    style={{
                      height: `${tgtPct}%`,
                      backgroundColor: isFuture ? "#e5e7eb" : "#cbd5e1",
                      minHeight: 2,
                    }}
                  />
                  {/* Actual bar */}
                  <div
                    className="flex-1 rounded-t transition-all duration-300"
                    style={{
                      height: `${revPct}%`,
                      backgroundColor: isFuture ? "#fde68a" : isCurrent ? "#f97316" : m.revenue >= m.target ? "#10b981" : "#f97316",
                      minHeight: m.revenue > 0 ? 2 : 0,
                    }}
                  />
                </div>
                <span className={`text-[9px] font-medium ${isCurrent ? "text-orange-500" : "text-gray-400"}`}>
                  {MONTHS[m.month - 1]}
                </span>
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-4 mt-3 text-xs text-gray-400">
          <span className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm bg-orange-500 inline-block" />Actual</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm bg-slate-300 inline-block" />Target</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm bg-green-500 inline-block" />Above target</span>
        </div>
      </div>

      {/* Quick links to sub-pages */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { href: "/admin/accounting/daily", label: "Daily Financial Goals", icon: Calendar, desc: "Today's target vs collected" },
          { href: "/admin/pricing/expenses", label: "Business Expenses", icon: Briefcase, desc: "Fixed & variable costs" },
          { href: "/admin/pricing/labor-rates", label: "Labor Rates", icon: Clock, desc: "Payroll & billing rates" },
          { href: "/admin/pricing/overview", label: "Pricing Overview", icon: Zap, desc: "Smart pricing engine" },
        ].map(({ href, label, icon: Icon, desc }) => (
          <Link
            key={href}
            href={href}
            className="bg-white border border-gray-100 rounded-xl p-4 hover:shadow-md hover:border-orange-200 transition-all group"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-gray-800 text-sm group-hover:text-orange-500 transition-colors">{label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
              </div>
              <ArrowRight size={16} className="text-gray-300 group-hover:text-orange-400 mt-0.5 transition-colors" />
            </div>
          </Link>
        ))}
      </div>

      <p className="text-xs text-gray-300 text-right">
        Last updated: {new Date(data.generatedAt).toLocaleTimeString()}
      </p>
    </div>
  );
}
