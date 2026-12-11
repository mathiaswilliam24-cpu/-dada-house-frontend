"use client";

import { useState, useMemo } from "react";
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp, DollarSign, AlertCircle } from "lucide-react";
import type { BusinessExpenseRow } from "./page";

const CATEGORIES = [
  { key: "FACILITY",   label: "Facility & Office" },
  { key: "PAYROLL",    label: "Payroll & Employees" },
  { key: "VEHICLES",   label: "Vehicles & Transportation" },
  { key: "INSURANCE",  label: "Insurance & Professional" },
  { key: "MARKETING",  label: "Marketing & Advertising" },
  { key: "TOOLS",      label: "Tools & Equipment" },
  { key: "TECHNOLOGY", label: "Technology & Software" },
  { key: "TAXES",      label: "Taxes & Financial" },
  { key: "OTHER",      label: "Other" },
];

const FREQ_LABELS: Record<string, string> = {
  WEEKLY: "Weekly", MONTHLY: "Monthly", QUARTERLY: "Quarterly",
  SEMI_ANNUAL: "Semi-Annual", ANNUAL: "Annual", ONE_TIME: "One-Time",
};

function toAnnual(amount: number, freq: string) {
  return freq === "WEEKLY" ? amount * 52 : freq === "MONTHLY" ? amount * 12 :
    freq === "QUARTERLY" ? amount * 4 : freq === "SEMI_ANNUAL" ? amount * 2 : amount;
}

const fmt = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

type FormData = {
  name: string; category: string; subcategory: string; amount: string;
  frequency: string; isFixed: boolean; isDirect: boolean; department: string;
  location: string; effectiveDate: string; endDate: string; notes: string; isActive: boolean;
};

const emptyForm = (): FormData => ({
  name: "", category: "FACILITY", subcategory: "", amount: "",
  frequency: "MONTHLY", isFixed: true, isDirect: false, department: "",
  location: "", effectiveDate: new Date().toISOString().slice(0, 10), endDate: "", notes: "", isActive: true,
});

export function ExpensesClient({ expenses: initial }: { expenses: BusinessExpenseRow[] }) {
  const [expenses, setExpenses] = useState(initial);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [filterActive, setFilterActive] = useState(true);

  const displayed = filterActive ? expenses.filter(e => e.isActive) : expenses;

  const annual = useMemo(() =>
    displayed.reduce((s, e) => s + toAnnual(e.amount, e.frequency), 0), [displayed]);

  const byCategory = useMemo(() =>
    CATEGORIES.map(c => ({
      ...c,
      items: displayed.filter(e => e.category === c.key),
      total: displayed.filter(e => e.category === c.key).reduce((s, e) => s + toAnnual(e.amount, e.frequency), 0),
    })).filter(c => c.items.length > 0), [displayed]);

  function startCreate() {
    setEditing(null);
    setForm(emptyForm());
    setError("");
    setShowForm(true);
  }

  function startEdit(e: BusinessExpenseRow) {
    setEditing(e.id);
    setForm({
      name: e.name, category: e.category, subcategory: e.subcategory ?? "",
      amount: e.amount.toString(), frequency: e.frequency, isFixed: e.isFixed, isDirect: e.isDirect,
      department: e.department ?? "", location: e.location ?? "",
      effectiveDate: e.effectiveDate instanceof Date ? e.effectiveDate.toISOString().slice(0, 10) : String(e.effectiveDate).slice(0, 10),
      endDate: e.endDate ? (e.endDate instanceof Date ? e.endDate.toISOString().slice(0, 10) : String(e.endDate).slice(0, 10)) : "",
      notes: e.notes ?? "", isActive: e.isActive,
    });
    setError("");
    setShowForm(true);
  }

  async function save() {
    if (!form.name.trim() || !form.amount) { setError("Name and amount are required."); return; }
    setSaving(true); setError("");
    try {
      const payload = { ...form, amount: parseFloat(form.amount) };
      const res = await fetch(editing ? `/api/admin/pricing/expenses/${editing}` : "/api/admin/pricing/expenses", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed");
      const saved: BusinessExpenseRow = await res.json();
      setExpenses(prev => editing ? prev.map(e => e.id === editing ? saved : e) : [saved, ...prev]);
      setShowForm(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally { setSaving(false); }
  }

  async function remove(id: string) {
    if (!confirm("Delete this expense?")) return;
    await fetch(`/api/admin/pricing/expenses/${id}`, { method: "DELETE" });
    setExpenses(prev => prev.filter(e => e.id !== id));
  }

  const field = (k: keyof FormData, v: string | boolean) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Business Expenses</h1>
          <p className="text-gray-500 text-sm mt-0.5">Track all operating costs for overhead calculations</p>
        </div>
        <button onClick={startCreate} className="flex items-center gap-2 px-4 py-2 bg-[#1B3FA8] text-white rounded-lg text-sm font-medium hover:bg-[#163490] transition-colors">
          <Plus size={15} /> Add Expense
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Annual Total", value: fmt(annual) },
          { label: "Monthly Total", value: fmt(annual / 12) },
          { label: "Weekly Total", value: fmt(annual / 52) },
          { label: "Daily Total", value: fmt(annual / 365) },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center mb-2">
              <DollarSign size={15} className="text-blue-600" />
            </div>
            <p className="text-xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
          <input type="checkbox" checked={filterActive} onChange={e => setFilterActive(e.target.checked)} className="rounded" />
          Active only
        </label>
        <span className="text-sm text-gray-400">{displayed.length} expense{displayed.length !== 1 ? "s" : ""}</span>
      </div>

      {byCategory.length === 0 && (
        <div className="bg-white rounded-xl border border-dashed border-gray-300 p-10 text-center">
          <p className="text-gray-500 text-sm">No expenses yet. Click <strong>Add Expense</strong> to start tracking your business costs.</p>
        </div>
      )}

      {byCategory.map(cat => (
        <div key={cat.key} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <button
            onClick={() => setExpanded(p => ({ ...p, [cat.key]: !p[cat.key] }))}
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              {expanded[cat.key] ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
              <span className="font-semibold text-gray-900">{cat.label}</span>
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{cat.items.length}</span>
            </div>
            <span className="text-sm font-bold text-gray-900">{fmt(cat.total)}/yr</span>
          </button>

          {(expanded[cat.key] !== false) && (
            <div className="border-t border-gray-100">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-500 uppercase tracking-wide">Expense</th>
                    <th className="text-right px-4 py-2.5 text-xs font-medium text-gray-500 uppercase tracking-wide">Amount</th>
                    <th className="text-right px-4 py-2.5 text-xs font-medium text-gray-500 uppercase tracking-wide hidden md:table-cell">Annual</th>
                    <th className="text-center px-4 py-2.5 text-xs font-medium text-gray-500 uppercase tracking-wide hidden lg:table-cell">Type</th>
                    <th className="px-4 py-2.5 w-20" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {cat.items.map(e => (
                    <tr key={e.id} className={`hover:bg-gray-50 ${!e.isActive ? "opacity-50" : ""}`}>
                      <td className="px-5 py-3">
                        <p className="font-medium text-gray-900">{e.name}</p>
                        {e.subcategory && <p className="text-xs text-gray-400">{e.subcategory}</p>}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-700">
                        {fmt(e.amount)}<span className="text-gray-400 text-xs ml-1">/{FREQ_LABELS[e.frequency]?.toLowerCase()}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-gray-900 hidden md:table-cell">
                        {fmt(toAnnual(e.amount, e.frequency))}
                      </td>
                      <td className="px-4 py-3 text-center hidden lg:table-cell">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${e.isFixed ? "bg-blue-50 text-blue-700" : "bg-orange-50 text-orange-700"}`}>
                          {e.isFixed ? "Fixed" : "Variable"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => startEdit(e)} className="p-1.5 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-700">
                            <Pencil size={13} />
                          </button>
                          <button onClick={() => remove(e.id)} className="p-1.5 hover:bg-red-50 rounded text-gray-400 hover:text-red-600">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-5 border-b border-gray-100">
              <h2 className="font-bold text-gray-900">{editing ? "Edit Expense" : "Add Business Expense"}</h2>
            </div>
            <div className="px-6 py-5 space-y-4">
              {error && (
                <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  <AlertCircle size={14} /> {error}
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Expense Name *</label>
                  <input value={form.name} onChange={e => field("name", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" placeholder="e.g. Office Rent" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Category *</label>
                  <select value={form.category} onChange={e => field("category", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]">
                    {CATEGORIES.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Subcategory</label>
                  <input value={form.subcategory} onChange={e => field("subcategory", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" placeholder="Optional" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Amount ($) *</label>
                  <input type="number" min="0" step="0.01" value={form.amount} onChange={e => field("amount", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Frequency *</label>
                  <select value={form.frequency} onChange={e => field("frequency", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]">
                    {Object.entries(FREQ_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                {form.amount && (
                  <div className="col-span-2 bg-blue-50 rounded-lg px-3 py-2 text-xs text-blue-700">
                    Annual equivalent: <strong>{fmt(toAnnual(parseFloat(form.amount) || 0, form.frequency))}</strong>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Fixed or Variable</label>
                  <select value={form.isFixed ? "fixed" : "variable"} onChange={e => field("isFixed", e.target.value === "fixed")} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]">
                    <option value="fixed">Fixed</option>
                    <option value="variable">Variable</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Direct or Indirect</label>
                  <select value={form.isDirect ? "direct" : "indirect"} onChange={e => field("isDirect", e.target.value === "direct")} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]">
                    <option value="indirect">Indirect (Overhead)</option>
                    <option value="direct">Direct (Job Cost)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Department</label>
                  <input value={form.department} onChange={e => field("department", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" placeholder="e.g. HVAC, Admin" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Location</label>
                  <input value={form.location} onChange={e => field("location", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" placeholder="e.g. Houston TX" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Effective Date</label>
                  <input type="date" value={form.effectiveDate} onChange={e => field("effectiveDate", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">End Date</label>
                  <input type="date" value={form.endDate} onChange={e => field("endDate", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Notes</label>
                  <textarea value={form.notes} onChange={e => field("notes", e.target.value)} rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8] resize-none" />
                </div>
                <div className="col-span-2 flex items-center gap-2">
                  <input type="checkbox" id="isActive" checked={form.isActive} onChange={e => field("isActive", e.target.checked)} className="rounded" />
                  <label htmlFor="isActive" className="text-sm text-gray-700">Active expense</label>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900">Cancel</button>
              <button onClick={save} disabled={saving} className="px-5 py-2 bg-[#1B3FA8] text-white text-sm font-medium rounded-lg hover:bg-[#163490] disabled:opacity-50 transition-colors">
                {saving ? "Saving…" : editing ? "Save Changes" : "Add Expense"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
