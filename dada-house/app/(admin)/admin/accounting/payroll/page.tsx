"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Users, Plus, ChevronDown, ChevronUp, CheckCircle, Clock,
  AlertCircle, RefreshCw, DollarSign, Calendar, Edit2, X, Save,
} from "lucide-react";
import Link from "next/link";

type PayrollConfig = {
  id: string;
  userId: string;
  displayName: string;
  payFrequency: string;
  grossPerPeriod: number;
  taxRate: number;
  nextPayday: string | null;
  notes: string | null;
  user: { id: string; name: string | null; email: string; role: string };
  records: PayrollRecord[];
};

type PayrollRecord = {
  id: string;
  configId: string;
  periodStart: string;
  periodEnd: string;
  payDate: string;
  grossAmount: number;
  taxAmount: number;
  netAmount: number;
  status: string;
  paidAt: string | null;
  notes: string | null;
};

type UnconfiguredUser = { id: string; name: string | null; email: string; role: string };

type Data = { configs: PayrollConfig[]; unconfigured: UnconfiguredUser[] };

const FREQ_LABELS: Record<string, string> = {
  WEEKLY: "Weekly", BIWEEKLY: "Every 2 Weeks", SEMIMONTHLY: "Twice/Month", MONTHLY: "Monthly",
};
const FREQ_PERIODS: Record<string, number> = {
  WEEKLY: 52, BIWEEKLY: 26, SEMIMONTHLY: 24, MONTHLY: 12,
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

type FormState = {
  userId: string;
  displayName: string;
  payFrequency: string;
  grossPerPeriod: string;
  taxRate: string;
  nextPayday: string;
  notes: string;
};

export default function PayrollPage() {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState<string | null>(null);
  const [paying, setPaying] = useState<string | null>(null);

  const emptyForm = (): FormState => ({
    userId: "", displayName: "", payFrequency: "BIWEEKLY",
    grossPerPeriod: "", taxRate: "7.65", nextPayday: "", notes: "",
  });
  const [form, setForm] = useState<FormState>(emptyForm());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/accounting/payroll");
      if (!res.ok) throw new Error(await res.text());
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function saveConfig() {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/accounting/payroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: form.userId,
          displayName: form.displayName,
          payFrequency: form.payFrequency,
          grossPerPeriod: parseFloat(form.grossPerPeriod),
          taxRate: parseFloat(form.taxRate) / 100,
          nextPayday: form.nextPayday || undefined,
          notes: form.notes || undefined,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      setAdding(false);
      setEditing(null);
      setForm(emptyForm());
      load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function generateRecord(configId: string) {
    setGenerating(configId);
    try {
      const res = await fetch("/api/admin/accounting/payroll/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ configId }),
      });
      if (!res.ok) throw new Error(await res.text());
      load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Generate failed");
    } finally {
      setGenerating(null);
    }
  }

  async function markPaid(recordId: string) {
    setPaying(recordId);
    try {
      const res = await fetch("/api/admin/accounting/payroll/records", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: recordId, status: "PAID" }),
      });
      if (!res.ok) throw new Error(await res.text());
      load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Update failed");
    } finally {
      setPaying(null);
    }
  }

  function startEdit(c: PayrollConfig) {
    setForm({
      userId: c.userId,
      displayName: c.displayName,
      payFrequency: c.payFrequency,
      grossPerPeriod: String(c.grossPerPeriod),
      taxRate: String((c.taxRate * 100).toFixed(2)),
      nextPayday: c.nextPayday ? c.nextPayday.substring(0, 10) : "",
      notes: c.notes ?? "",
    });
    setEditing(c.id);
  }

  const totalAnnualPayroll = (data?.configs ?? []).reduce(
    (s, c) => s + c.grossPerPeriod * (FREQ_PERIODS[c.payFrequency] ?? 12),
    0,
  );
  const pendingTotal = (data?.configs ?? [])
    .flatMap((c) => c.records)
    .filter((r) => r.status === "PENDING")
    .reduce((s, r) => s + r.grossAmount, 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-1 text-sm text-gray-400 mb-1">
            <Link href="/admin/accounting" className="hover:text-orange-500">Financial Performance</Link>
            <span>/</span>
            <span className="text-gray-600">Payroll</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Payroll Management</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50">
            <RefreshCw size={14} />
          </button>
          <button
            onClick={() => { setAdding(true); setForm(emptyForm()); }}
            className="flex items-center gap-1.5 px-3 py-2 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600"
          >
            <Plus size={15} />Add Employee
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[#0A1628] text-white rounded-xl p-4">
          <p className="text-xs text-white/50 uppercase tracking-wider">Annual Payroll</p>
          <p className="text-2xl font-bold mt-1">{fmt(totalAnnualPayroll)}</p>
          <p className="text-xs text-white/30 mt-1">{data?.configs.length ?? 0} employees</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500">Pending Payments</p>
          <p className="text-2xl font-bold text-amber-500 mt-1">{fmt(pendingTotal)}</p>
          <p className="text-xs text-gray-400 mt-1">across all employees</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500">Monthly Payroll Cost</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{fmt(totalAnnualPayroll / 12)}</p>
          <p className="text-xs text-gray-400 mt-1">gross including taxes</p>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
        </div>
      )}
      {error && (
        <div className="text-red-500 flex items-center gap-2 text-sm">
          <AlertCircle size={16} />{error}
        </div>
      )}

      {/* Add / Edit Form */}
      {(adding || editing !== null) && (
        <div className="bg-white rounded-xl border border-orange-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800">{adding ? "Add Employee Payroll" : "Edit Payroll Config"}</h2>
            <button onClick={() => { setAdding(false); setEditing(null); }} className="p-1 hover:bg-gray-100 rounded">
              <X size={16} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {adding && (
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Employee</label>
                <select
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  value={form.userId}
                  onChange={(e) => {
                    const user = data?.unconfigured.find((u) => u.id === e.target.value);
                    setForm((f) => ({ ...f, userId: e.target.value, displayName: user?.name ?? user?.email ?? "" }));
                  }}
                >
                  <option value="">— Select employee —</option>
                  {data?.unconfigured.map((u) => (
                    <option key={u.id} value={u.id}>{u.name ?? u.email} ({u.role})</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Display Name</label>
              <input
                type="text"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                value={form.displayName}
                onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Pay Frequency</label>
              <select
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                value={form.payFrequency}
                onChange={(e) => setForm((f) => ({ ...f, payFrequency: e.target.value }))}
              >
                {Object.entries(FREQ_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Gross Pay per Period ($)</label>
              <input
                type="number"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                value={form.grossPerPeriod}
                onChange={(e) => setForm((f) => ({ ...f, grossPerPeriod: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Tax Rate (%)</label>
              <input
                type="number"
                step="0.01"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                value={form.taxRate}
                onChange={(e) => setForm((f) => ({ ...f, taxRate: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Next Payday (optional)</label>
              <input
                type="date"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                value={form.nextPayday}
                onChange={(e) => setForm((f) => ({ ...f, nextPayday: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">Notes (optional)</label>
              <input
                type="text"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </div>
          </div>
          {form.grossPerPeriod && (
            <div className="mt-3 bg-gray-50 rounded-lg p-3 text-xs text-gray-500">
              Annual gross: {fmt(parseFloat(form.grossPerPeriod || "0") * (FREQ_PERIODS[form.payFrequency] ?? 12))} ·
              Per-period tax: {fmt(parseFloat(form.grossPerPeriod || "0") * (parseFloat(form.taxRate || "0") / 100))} ·
              Net per period: {fmt(parseFloat(form.grossPerPeriod || "0") * (1 - parseFloat(form.taxRate || "0") / 100))}
            </div>
          )}
          <div className="flex gap-2 mt-4">
            <button
              onClick={saveConfig}
              disabled={saving || !form.userId || !form.displayName || !form.grossPerPeriod}
              className="flex items-center gap-1.5 px-4 py-2 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600 disabled:opacity-50"
            >
              <Save size={14} />{saving ? "Saving…" : "Save"}
            </button>
            <button onClick={() => { setAdding(false); setEditing(null); }} className="px-4 py-2 bg-gray-100 text-gray-600 text-sm rounded-lg hover:bg-gray-200">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Payroll config cards */}
      {!loading && data && (
        <div className="space-y-3">
          {data.configs.map((c) => {
            const days = daysUntil(c.nextPayday);
            const isOpen = expanded === c.id;
            const annualGross = c.grossPerPeriod * (FREQ_PERIODS[c.payFrequency] ?? 12);
            const urgent = days !== null && days <= 7 && days >= 0;
            return (
              <div key={c.id} className={`bg-white rounded-xl border shadow-sm overflow-hidden ${urgent ? "border-amber-300" : "border-gray-100"}`}>
                <div className="flex items-center gap-4 p-4">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-blue-600">
                      {(c.displayName[0] ?? "?").toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-gray-900 truncate">{c.displayName}</p>
                      {urgent && (
                        <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                          Pay in {days}d
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400">{c.user.email} · {FREQ_LABELS[c.payFrequency]}</p>
                  </div>
                  <div className="text-right hidden sm:block">
                    <p className="font-semibold text-gray-900">{fmt(c.grossPerPeriod)}<span className="text-xs text-gray-400">/period</span></p>
                    <p className="text-xs text-gray-400">{fmt(annualGross)}/yr</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => generateRecord(c.id)}
                      disabled={generating === c.id}
                      title="Generate next payroll record"
                      className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                    >
                      {generating === c.id ? <RefreshCw size={14} className="animate-spin" /> : <Plus size={14} />}
                    </button>
                    <button
                      onClick={() => startEdit(c)}
                      className="p-1.5 text-gray-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => setExpanded(isOpen ? null : c.id)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg">
                      {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                  </div>
                </div>

                {/* Expanded records */}
                {isOpen && (
                  <div className="border-t border-gray-50 px-4 pb-4">
                    <div className="mt-3 space-y-1">
                      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Payroll Records</p>
                      {c.records.length === 0 ? (
                        <p className="text-sm text-gray-400 py-2">No pending records. Click <Plus size={12} className="inline" /> to generate one.</p>
                      ) : (
                        c.records.map((r) => (
                          <div key={r.id} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
                            <div>
                              <p className="text-sm font-medium text-gray-800">
                                {fmtDate(r.periodStart)} — {fmtDate(r.periodEnd)}
                              </p>
                              <p className="text-xs text-gray-400">Pay date: {fmtDate(r.payDate)}</p>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="text-right">
                                <p className="text-sm font-semibold text-gray-900">{fmt(r.grossAmount)}</p>
                                <p className="text-xs text-gray-400">Net: {fmt(r.netAmount)}</p>
                              </div>
                              {r.status === "PENDING" ? (
                                <button
                                  onClick={() => markPaid(r.id)}
                                  disabled={paying === r.id}
                                  className="flex items-center gap-1 px-3 py-1.5 bg-green-500 text-white text-xs font-medium rounded-lg hover:bg-green-600 disabled:opacity-50"
                                >
                                  {paying === r.id ? <RefreshCw size={11} className="animate-spin" /> : <CheckCircle size={11} />}
                                  Mark Paid
                                </button>
                              ) : (
                                <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                                  <CheckCircle size={12} /> Paid
                                </span>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs bg-gray-50 rounded-lg p-3">
                      <div><span className="text-gray-400">Annual gross</span><p className="font-semibold">{fmt(annualGross)}</p></div>
                      <div><span className="text-gray-400">Tax rate</span><p className="font-semibold">{(c.taxRate * 100).toFixed(2)}%</p></div>
                      <div><span className="text-gray-400">Next payday</span><p className="font-semibold">{c.nextPayday ? fmtDate(c.nextPayday) : "—"}</p></div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {data.configs.length === 0 && !adding && (
            <div className="text-center py-16 text-gray-400">
              <Users size={36} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">No payroll configurations yet.</p>
              <button onClick={() => setAdding(true)} className="mt-3 text-sm text-orange-500 hover:underline">
                Add first employee
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
