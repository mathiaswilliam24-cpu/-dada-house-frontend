"use client";

import { useEffect, useState, useCallback } from "react";
import {
  ChevronLeft, ChevronRight, RefreshCw, AlertCircle, TrendingUp,
  TrendingDown, DollarSign, CheckCircle, Package, Clock,
} from "lucide-react";
import Link from "next/link";

type DailyData = {
  snapshot: {
    date: string;
    targetRevenue: number;
    breakEvenTarget: number;
    adjustedTarget: number;
    actualRevenue: number;
    collectedAmt: number;
    materialCosts: number;
    processingFees: number;
    profitEstimate: number;
    surplus: number;
    carryover: number;
    jobsCompleted: number;
    invoicesPaid: number;
    status: string;
  };
  invoices: {
    estimateNumber: string;
    clientName: string;
    total: number;
    paidAt: string;
    paymentMethod: string | null;
    loyaltyDiscount: number;
  }[];
  payments: {
    amount: number;
    method: string;
    reference: string | null;
    createdAt: string;
  }[];
  jobs: { id: string; service: string; totalAmount: number | null }[];
  dailyOpCost: number;
  targets: {
    daily: number;
    breakEven: number;
    payrollAllocation: number;
    overheadAllocation: number;
  };
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

function toDateStr(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function ProgressRing({ pct, size = 96 }: { pct: number; size?: number }) {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const fill = Math.min(pct / 100, 1) * circ;
  const color = pct >= 100 ? "#10b981" : pct >= 70 ? "#f97316" : "#ef4444";
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e5e7eb" strokeWidth={8} />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke={color} strokeWidth={8}
        strokeDasharray={`${fill} ${circ}`}
        strokeLinecap="round"
        style={{ transition: "stroke-dasharray 0.6s ease" }}
      />
      <text
        x={size / 2} y={size / 2}
        dominantBaseline="middle" textAnchor="middle"
        className="rotate-90"
        style={{ transform: `rotate(90deg) translate(0, 0)`, transformOrigin: `${size / 2}px ${size / 2}px`, fill: color, fontSize: 16, fontWeight: 700 }}
      >
        {pct}%
      </text>
    </svg>
  );
}

export default function DailyGoalsPage() {
  const [dateStr, setDateStr] = useState(toDateStr(new Date()));
  const [data, setData] = useState<DailyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (date: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/accounting/daily?date=${date}`);
      if (!res.ok) throw new Error(await res.text());
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(dateStr); }, [dateStr, load]);

  function prevDay() {
    const d = new Date(dateStr + "T12:00:00");
    d.setDate(d.getDate() - 1);
    setDateStr(toDateStr(d));
  }
  function nextDay() {
    const d = new Date(dateStr + "T12:00:00");
    d.setDate(d.getDate() + 1);
    const today = toDateStr(new Date());
    if (toDateStr(d) <= today) setDateStr(toDateStr(d));
  }

  const displayDate = new Date(dateStr + "T12:00:00").toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });

  const snap = data?.snapshot;
  const pct = snap && snap.adjustedTarget > 0
    ? Math.round((snap.actualRevenue / snap.adjustedTarget) * 100)
    : 0;

  const isToday = dateStr === toDateStr(new Date());

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-1 text-sm text-gray-400 mb-1">
            <Link href="/admin/accounting" className="hover:text-orange-500">Financial Performance</Link>
            <span>/</span>
            <span className="text-gray-600">Daily Goals</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Daily Financial Goals</h1>
        </div>
        <button
          onClick={() => load(dateStr)}
          className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50"
        >
          <RefreshCw size={14} />Refresh
        </button>
      </div>

      {/* Date navigator */}
      <div className="flex items-center justify-between bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
        <button onClick={prevDay} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
          <ChevronLeft size={20} className="text-gray-600" />
        </button>
        <div className="text-center">
          <p className="font-semibold text-gray-900">{displayDate}</p>
          {isToday && <span className="text-xs text-orange-500 font-medium">TODAY</span>}
        </div>
        <button
          onClick={nextDay}
          disabled={isToday}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-30"
        >
          <ChevronRight size={20} className="text-gray-600" />
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center py-12 gap-2 text-red-500">
          <AlertCircle size={28} />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {!loading && snap && (
        <>
          {/* Main progress card */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Ring */}
              <div className="relative shrink-0">
                <ProgressRing pct={pct} size={120} />
              </div>
              {/* Numbers */}
              <div className="flex-1 w-full space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="bg-orange-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500">Collected</p>
                    <p className="font-bold text-gray-900">{fmt(snap.actualRevenue)}</p>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500">Target{snap.carryover > 0 ? " (+ carryover)" : ""}</p>
                    <p className="font-bold text-gray-900">{fmt(snap.adjustedTarget)}</p>
                    {snap.carryover > 0 && (
                      <p className="text-xs text-amber-500">+{fmt(snap.carryover)} deficit</p>
                    )}
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500">Break-even</p>
                    <p className="font-bold text-gray-900">{fmt(snap.breakEvenTarget)}</p>
                  </div>
                </div>
                <div className={`rounded-lg p-3 ${snap.surplus >= 0 ? "bg-green-50" : "bg-red-50"}`}>
                  <div className="flex items-center gap-2">
                    {snap.surplus >= 0
                      ? <CheckCircle size={16} className="text-green-500 shrink-0" />
                      : <AlertCircle size={16} className="text-red-500 shrink-0" />}
                    <div>
                      <p className={`font-bold text-sm ${snap.surplus >= 0 ? "text-green-700" : "text-red-600"}`}>
                        {snap.surplus >= 0 ? `Surplus: +${fmt(snap.surplus)}` : `Deficit: ${fmt(snap.surplus)}`}
                      </p>
                      <p className="text-xs text-gray-500">
                        {snap.surplus >= 0
                          ? "Above daily target — great work!"
                          : `Need ${fmt(Math.abs(snap.surplus))} more to reach target`}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Cost allocation */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { icon: Clock, label: "Payroll Alloc.", value: data!.targets.payrollAllocation, color: "text-blue-500", bg: "bg-blue-50" },
              { icon: TrendingUp, label: "Overhead Alloc.", value: data!.targets.overheadAllocation, color: "text-indigo-500", bg: "bg-indigo-50" },
              { icon: Package, label: "Material Costs", value: snap.materialCosts, color: "text-amber-500", bg: "bg-amber-50" },
              { icon: DollarSign, label: "Processing Fees", value: snap.processingFees, color: "text-gray-500", bg: "bg-gray-50" },
            ].map(({ icon: Icon, label, value, color, bg }) => (
              <div key={label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
                  <Icon className={color} size={16} />
                </div>
                <div>
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className="font-semibold text-sm text-gray-900">{fmt(value)}</p>
                </div>
              </div>
            ))}
          </div>

          {/* P&L estimate */}
          <div className="bg-[#0A1628] text-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-3">Estimated P&L — {displayDate}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-white/40 text-xs">Revenue</p>
                <p className="font-bold text-white">{fmt(snap.actualRevenue)}</p>
              </div>
              <div>
                <p className="text-white/40 text-xs">Total Daily Cost</p>
                <p className="font-bold text-red-400">-{fmt(data!.dailyOpCost + snap.materialCosts + snap.processingFees)}</p>
              </div>
              <div>
                <p className="text-white/40 text-xs">Estimated Profit</p>
                <p className={`font-bold ${snap.profitEstimate >= 0 ? "text-green-400" : "text-red-400"}`}>
                  {snap.profitEstimate >= 0 ? "+" : ""}{fmt(snap.profitEstimate)}
                </p>
              </div>
            </div>
            <p className="text-white/25 text-xs mt-3">
              Cost = Payroll alloc. {fmt(data!.targets.payrollAllocation)} + Overhead alloc. {fmt(data!.targets.overheadAllocation)} + Materials {fmt(snap.materialCosts)} + Processing {fmt(snap.processingFees)}
            </p>
          </div>

          {/* Invoices paid today */}
          {data!.invoices.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <h2 className="font-semibold text-gray-800 mb-3">Invoices Paid ({data!.invoices.length})</h2>
              <div className="divide-y divide-gray-50">
                {data!.invoices.map((inv) => (
                  <div key={inv.estimateNumber} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-medium text-gray-800">{inv.clientName}</p>
                      <p className="text-xs text-gray-400">{inv.estimateNumber} · {inv.paymentMethod ?? "—"}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">{fmt(inv.total)}</p>
                      {inv.loyaltyDiscount > 0 && (
                        <p className="text-xs text-amber-500">-{fmt(inv.loyaltyDiscount)} loyalty</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Job payments */}
          {data!.payments.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <h2 className="font-semibold text-gray-800 mb-3">Field Payments ({data!.payments.length})</h2>
              <div className="divide-y divide-gray-50">
                {data!.payments.map((p, i) => (
                  <div key={i} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <span className="inline-block bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full font-medium">{p.method}</span>
                      {p.reference && <span className="ml-2 text-xs text-gray-400">{p.reference}</span>}
                    </div>
                    <p className="font-semibold text-gray-900">{fmt(p.amount)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data!.invoices.length === 0 && data!.payments.length === 0 && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-8 text-center text-gray-400">
              <DollarSign size={28} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No payments recorded for this date.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
