"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Wallet, RefreshCw, AlertCircle, CheckCircle, TrendingUp, Edit2, Save, X,
} from "lucide-react";
import Link from "next/link";

type Reserve = {
  id: string;
  category: string;
  label: string;
  targetAmount: number;
  fundedAmount: number;
  paidAmount: number;
  periodType: string;
  periodDate: string;
  notes: string | null;
  color: string;
  desc: string;
};

type ReserveData = {
  monthly: Reserve[];
  weekly: Reserve[];
  categories: { key: string; label: string; color: string; desc: string }[];
  allocations: Record<string, number>;
  targets: { monthly: number; daily: number; targetMargin: number };
  generatedAt: string;
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

function ReserveCard({
  reserve,
  onEdit,
}: {
  reserve: Reserve;
  onEdit: (r: Reserve) => void;
}) {
  const pct = reserve.targetAmount > 0
    ? Math.min(Math.round((reserve.fundedAmount / reserve.targetAmount) * 100), 100)
    : 0;
  const remaining = Math.max(reserve.targetAmount - reserve.fundedAmount, 0);
  const overfunded = reserve.fundedAmount > reserve.targetAmount;

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: reserve.color }} />
          <div>
            <p className="font-semibold text-gray-800 text-sm">{reserve.label}</p>
            <p className="text-xs text-gray-400">{reserve.desc}</p>
          </div>
        </div>
        <button
          onClick={() => onEdit(reserve)}
          className="p-1.5 text-gray-300 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors shrink-0"
        >
          <Edit2 size={13} />
        </button>
      </div>

      {/* Progress bar */}
      <div>
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>Funded: {fmt(reserve.fundedAmount)}</span>
          <span>Target: {fmt(reserve.targetAmount)}</span>
        </div>
        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${pct}%`,
              backgroundColor: overfunded ? "#10b981" : pct >= 80 ? "#f97316" : pct >= 50 ? "#f59e0b" : "#ef4444",
            }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className={`text-xs font-semibold ${overfunded ? "text-green-600" : pct >= 80 ? "text-orange-500" : "text-red-500"}`}>
            {pct}%
          </span>
          {remaining > 0 && <span className="text-xs text-gray-400">Need {fmt(remaining)} more</span>}
          {overfunded && <span className="text-xs text-green-500 flex items-center gap-1"><CheckCircle size={11} />Fully funded</span>}
        </div>
      </div>

      {/* Paid out */}
      {reserve.paidAmount > 0 && (
        <div className="flex justify-between text-xs border-t border-gray-50 pt-2">
          <span className="text-gray-400">Paid out</span>
          <span className="font-medium text-gray-600">{fmt(reserve.paidAmount)}</span>
        </div>
      )}
    </div>
  );
}

function EditModal({
  reserve,
  onSave,
  onClose,
}: {
  reserve: Reserve;
  onSave: (id: string, fundedAmount: number, paidAmount: number, notes: string) => Promise<void>;
  onClose: () => void;
}) {
  const [funded, setFunded] = useState(String(reserve.fundedAmount));
  const [paid, setPaid] = useState(String(reserve.paidAmount));
  const [notes, setNotes] = useState(reserve.notes ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    await onSave(reserve.id, parseFloat(funded) || 0, parseFloat(paid) || 0, notes);
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: reserve.color }} />
            <h2 className="font-semibold text-gray-800">{reserve.label}</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded"><X size={16} /></button>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Target (auto-calculated)</label>
            <input
              readOnly
              value={fmt(reserve.targetAmount)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Funded Amount ($)</label>
            <input
              type="number"
              value={funded}
              onChange={(e) => setFunded(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Paid Out Amount ($)</label>
            <input
              type="number"
              value={paid}
              onChange={(e) => setPaid(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600 disabled:opacity-50"
          >
            <Save size={14} />{saving ? "Saving…" : "Save"}
          </button>
          <button onClick={onClose} className="px-4 py-2 bg-gray-100 text-gray-600 text-sm rounded-lg">Cancel</button>
        </div>
      </div>
    </div>
  );
}

export default function ReservesPage() {
  const [data, setData] = useState<ReserveData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingReserve, setEditingReserve] = useState<Reserve | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/accounting/reserves");
      if (!res.ok) throw new Error(await res.text());
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function saveReserve(id: string, fundedAmount: number, paidAmount: number, notes: string) {
    const res = await fetch("/api/admin/accounting/reserves", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, fundedAmount, paidAmount, notes }),
    });
    if (!res.ok) throw new Error(await res.text());
    setEditingReserve(null);
    load();
  }

  const totalTarget = data?.monthly.reduce((s, r) => s + r.targetAmount, 0) ?? 0;
  const totalFunded = data?.monthly.reduce((s, r) => s + r.fundedAmount, 0) ?? 0;
  const totalPaid = data?.monthly.reduce((s, r) => s + r.paidAmount, 0) ?? 0;
  const overallPct = totalTarget > 0 ? Math.round((totalFunded / totalTarget) * 100) : 0;

  const monthLabel = data
    ? new Date(data.monthly[0]?.periodDate ?? Date.now()).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : "";

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-1 text-sm text-gray-400 mb-1">
            <Link href="/admin/accounting" className="hover:text-orange-500">Financial Performance</Link>
            <span>/</span>
            <span className="text-gray-600">Reserves</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Financial Reserves</h1>
          <p className="text-sm text-gray-400 mt-0.5">Virtual envelope system — allocate collected revenue to each expense category</p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50">
          <RefreshCw size={14} />Refresh
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
        </div>
      )}
      {error && (
        <div className="text-red-500 flex items-center gap-2 text-sm"><AlertCircle size={16} />{error}</div>
      )}

      {!loading && data && (
        <>
          {/* Monthly summary */}
          <div className="bg-[#0A1628] text-white rounded-xl p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="text-xs text-white/50 uppercase tracking-wider">Monthly Envelopes — {monthLabel}</p>
                <p className="text-2xl font-bold mt-1">{fmt(totalFunded)} <span className="text-sm font-normal text-white/50">funded of {fmt(totalTarget)}</span></p>
              </div>
              <div className="text-right">
                <p className={`text-2xl font-bold ${overallPct >= 80 ? "text-green-400" : "text-amber-400"}`}>{overallPct}%</p>
                <p className="text-xs text-white/40">overall funded</p>
              </div>
            </div>
            <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${overallPct}%`, backgroundColor: overallPct >= 80 ? "#10b981" : "#f97316" }}
              />
            </div>
            <div className="flex justify-between text-xs text-white/30 mt-2">
              <span>Paid out: {fmt(totalPaid)}</span>
              <span>Monthly revenue target: {fmt(data.targets.monthly)}</span>
            </div>
          </div>

          {/* How to use this */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-700">
            <p className="font-semibold mb-1 flex items-center gap-2"><TrendingUp size={15} />How the envelope system works</p>
            <p>Each time you collect revenue, allocate a portion to each envelope. The targets below are auto-calculated from your Financial Target Engine. Click the edit icon to record how much you&apos;ve funded and paid out for this month.</p>
          </div>

          {/* Reserve cards grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.monthly.map((r) => (
              <ReserveCard key={r.id} reserve={r} onEdit={setEditingReserve} />
            ))}
          </div>

          {/* Allocation guide */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-semibold text-gray-800 mb-3">Monthly Allocation Guide</h2>
            <p className="text-xs text-gray-400 mb-3">Based on your Financial Target Engine — for every {fmt(data.targets.monthly)} in monthly revenue, allocate:</p>
            <div className="space-y-2">
              {data.monthly.map((r) => {
                const pct = data.targets.monthly > 0
                  ? ((r.targetAmount / data.targets.monthly) * 100).toFixed(1)
                  : "0.0";
                return (
                  <div key={r.category} className="flex items-center gap-3 text-sm">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: r.color }} />
                    <span className="flex-1 text-gray-600">{r.label}</span>
                    <span className="text-gray-400">{pct}%</span>
                    <span className="font-semibold text-gray-800 w-24 text-right">{fmt(r.targetAmount)}</span>
                  </div>
                );
              })}
              <div className="flex items-center gap-3 text-sm border-t border-gray-100 pt-2 font-semibold">
                <div className="w-2.5 h-2.5 shrink-0" />
                <span className="flex-1 text-gray-800">Total</span>
                <span className="text-gray-600">
                  {data.targets.monthly > 0 ? ((totalTarget / data.targets.monthly) * 100).toFixed(1) : "0"}%
                </span>
                <span className="text-gray-900 w-24 text-right">{fmt(totalTarget)}</span>
              </div>
            </div>
          </div>
        </>
      )}

      {editingReserve && (
        <EditModal
          reserve={editingReserve}
          onSave={saveReserve}
          onClose={() => setEditingReserve(null)}
        />
      )}
    </div>
  );
}
