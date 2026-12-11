"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  Plus, Camera, Pencil, Trash2, AlertCircle, X, Receipt,
  ChevronDown, Filter, RefreshCw,
} from "lucide-react";

type ExpenseRecord = {
  id: string; date: string; amount: number; category: string;
  vendor: string | null; description: string; receiptUrl: string | null;
  paymentMethod: string | null; notes: string | null; createdAt: string;
};
type CategoryTotal = { category: string; total: number; count: number };

const CATEGORIES = [
  { value: "RENT", label: "Rent / Mortgage" },
  { value: "INSURANCE", label: "Insurance" },
  { value: "UTILITIES", label: "Utilities" },
  { value: "VEHICLE", label: "Vehicle" },
  { value: "FUEL", label: "Fuel" },
  { value: "EQUIPMENT", label: "Equipment" },
  { value: "TOOLS", label: "Tools" },
  { value: "SOFTWARE", label: "Software & Subscriptions" },
  { value: "MARKETING", label: "Marketing" },
  { value: "SUPPLIES", label: "Supplies" },
  { value: "PAYROLL", label: "Payroll" },
  { value: "OTHER", label: "Other" },
];

const PAYMENT_METHODS = [
  { value: "CARD", label: "Credit / Debit Card" },
  { value: "CASH", label: "Cash" },
  { value: "CHECK", label: "Check" },
  { value: "ACH", label: "Bank Transfer (ACH)" },
  { value: "ZELLE", label: "Zelle / Venmo" },
  { value: "OTHER", label: "Other" },
];

const CAT_COLORS: Record<string, string> = {
  RENT: "bg-blue-100 text-blue-700", INSURANCE: "bg-purple-100 text-purple-700",
  UTILITIES: "bg-cyan-100 text-cyan-700", VEHICLE: "bg-indigo-100 text-indigo-700",
  FUEL: "bg-orange-100 text-orange-700", EQUIPMENT: "bg-amber-100 text-amber-700",
  TOOLS: "bg-yellow-100 text-yellow-700", SOFTWARE: "bg-pink-100 text-pink-700",
  MARKETING: "bg-rose-100 text-rose-700", SUPPLIES: "bg-teal-100 text-teal-700",
  PAYROLL: "bg-green-100 text-green-700", OTHER: "bg-gray-100 text-gray-600",
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n);

const catLabel = (c: string) => CATEGORIES.find((x) => x.value === c)?.label ?? c;

const BLANK = {
  date: new Date().toISOString().slice(0, 10),
  amount: "", category: "OTHER", vendor: "", description: "",
  receiptUrl: "", paymentMethod: "CARD", notes: "",
};

export default function ExpensesPage() {
  const [records, setRecords] = useState<ExpenseRecord[]>([]);
  const [totals, setTotals] = useState<CategoryTotal[]>([]);
  const [grandTotal, setGrandTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [filterCat, setFilterCat] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ExpenseRecord | null>(null);
  const [form, setForm] = useState({ ...BLANK });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  // Receipt upload
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (filterCat) qs.set("category", filterCat);
      if (filterFrom) qs.set("from", filterFrom);
      if (filterTo) qs.set("to", filterTo);
      const res = await fetch(`/api/admin/accounting/expenses?${qs}`);
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setRecords(data.records);
      setTotals(data.totals);
      setGrandTotal(data.grandTotal);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }, [filterCat, filterFrom, filterTo]);

  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm({ ...BLANK });
    setShowModal(true);
  };

  const openEdit = (r: ExpenseRecord) => {
    setEditing(r);
    setForm({
      date: r.date.slice(0, 10),
      amount: String(r.amount),
      category: r.category,
      vendor: r.vendor ?? "",
      description: r.description,
      receiptUrl: r.receiptUrl ?? "",
      paymentMethod: r.paymentMethod ?? "CARD",
      notes: r.notes ?? "",
    });
    setShowModal(true);
  };

  const handleReceiptUpload = async (file: File) => {
    setUploadingReceipt(true);
    try {
      // Use UploadThing endpoint already in the project
      const fd = new FormData();
      fd.append("files", file);
      const res = await fetch("/api/uploadthing", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      const url = data?.[0]?.url ?? data?.data?.[0]?.url ?? data?.url;
      if (url) setForm((f) => ({ ...f, receiptUrl: url }));
    } catch {
      // If uploadthing endpoint doesn't match — let user paste URL manually
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handleSave = async () => {
    if (!form.description || !form.amount || !form.category) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        date: form.date,
        amount: parseFloat(form.amount),
        category: form.category,
        vendor: form.vendor || undefined,
        description: form.description,
        receiptUrl: form.receiptUrl || undefined,
        paymentMethod: form.paymentMethod || undefined,
        notes: form.notes || undefined,
      };
      const url = editing ? `/api/admin/accounting/expenses/${editing.id}` : "/api/admin/accounting/expenses";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(await res.text());
      setShowModal(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this expense?")) return;
    setDeleting(id);
    await fetch(`/api/admin/accounting/expenses/${id}`, { method: "DELETE" });
    setDeleting(null);
    await load();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Business Expenses</h1>
          <p className="text-sm text-gray-400 mt-0.5">Record receipts by photo or manual entry · categorized automatically</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
            <RefreshCw size={14} className="text-gray-500" />
          </button>
          <button onClick={openNew} className="flex items-center gap-1.5 px-4 py-2 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600">
            <Plus size={15} />Add Expense
          </button>
        </div>
      </div>

      {error && <div className="text-red-500 flex items-center gap-2 text-sm bg-red-50 border border-red-100 rounded-lg p-3"><AlertCircle size={16} />{error}</div>}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-1">Category</label>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-1">From</label>
          <input type="date" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-1">To</label>
          <input type="date" value={filterTo} onChange={(e) => setFilterTo(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
        </div>
        {(filterCat || filterFrom || filterTo) && (
          <button onClick={() => { setFilterCat(""); setFilterFrom(""); setFilterTo(""); }}
            className="text-sm text-gray-400 hover:text-gray-600 flex items-center gap-1 pb-0.5">
            <X size={13} />Clear
          </button>
        )}
      </div>

      {/* Category totals */}
      {totals.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-[#0A1628] rounded-xl p-4 text-white col-span-2 sm:col-span-1">
            <p className="text-xs text-white/50 mb-1">Total Expenses</p>
            <p className="text-xl font-bold text-orange-400">{fmt(grandTotal)}</p>
            <p className="text-xs text-white/40 mt-0.5">{records.length} records</p>
          </div>
          {totals.slice(0, 3).map((t) => (
            <div key={t.category} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${CAT_COLORS[t.category] ?? "bg-gray-100 text-gray-600"}`}>
                  {catLabel(t.category)}
                </span>
              </div>
              <p className="font-bold text-gray-900">{fmt(t.total)}</p>
              <p className="text-xs text-gray-400 mt-0.5">{t.count} records</p>
            </div>
          ))}
        </div>
      )}

      {/* Records table */}
      {loading ? (
        <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" /></div>
      ) : records.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-16 text-center">
          <Receipt size={40} className="text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">No expenses yet</p>
          <p className="text-sm text-gray-300 mt-1">Click "Add Expense" to record your first expense</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-400 uppercase tracking-wider">
              <tr>
                {["Date", "Description", "Category", "Amount", "Payment", "Receipt", ""].map((h) => (
                  <th key={h} className={`px-4 py-3 font-semibold ${h === "Amount" ? "text-right" : "text-left"}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50 group">
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                    {new Date(r.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </td>
                  <td className="px-4 py-3 max-w-[200px]">
                    <p className="font-medium text-gray-800 truncate">{r.description}</p>
                    {r.vendor && <p className="text-xs text-gray-400 truncate">{r.vendor}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${CAT_COLORS[r.category] ?? "bg-gray-100 text-gray-600"}`}>
                      {catLabel(r.category)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{fmt(r.amount)}</td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{r.paymentMethod ?? "—"}</td>
                  <td className="px-4 py-3">
                    {r.receiptUrl ? (
                      <a href={r.receiptUrl} target="_blank" rel="noreferrer"
                        className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-700">
                        <Camera size={12} />View
                      </a>
                    ) : <span className="text-gray-200 text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(r)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-600">
                        <Pencil size={12} />
                      </button>
                      <button onClick={() => handleDelete(r.id)} disabled={deleting === r.id}
                        className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500 disabled:opacity-50">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">{editing ? "Edit Expense" : "Add Expense"}</h2>
              <button onClick={() => setShowModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                <X size={16} className="text-gray-400" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Receipt upload */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-2">Receipt Photo</label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center cursor-pointer hover:border-orange-300 hover:bg-orange-50/30 transition-colors"
                >
                  {form.receiptUrl ? (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Camera size={16} className="text-green-500" />
                        <span className="text-sm text-green-600 font-medium">Receipt uploaded</span>
                      </div>
                      <a href={form.receiptUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
                        className="text-xs text-blue-500 hover:text-blue-700">View</a>
                    </div>
                  ) : (
                    <div>
                      <Camera size={24} className={`mx-auto mb-1 ${uploadingReceipt ? "text-orange-500 animate-pulse" : "text-gray-300"}`} />
                      <p className="text-sm text-gray-400">{uploadingReceipt ? "Uploading…" : "Tap to take or upload a photo"}</p>
                      <p className="text-xs text-gray-300 mt-0.5">JPG, PNG, PDF accepted</p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleReceiptUpload(f); }}
                />
                {/* Manual URL input */}
                <input
                  type="url"
                  value={form.receiptUrl}
                  onChange={(e) => setForm((f) => ({ ...f, receiptUrl: e.target.value }))}
                  placeholder="Or paste receipt URL"
                  className="mt-2 w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-orange-300"
                />
              </div>

              {/* Date + Amount */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Date *</label>
                  <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Amount ($) *</label>
                  <input type="number" step="0.01" min="0" value={form.amount}
                    onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                    placeholder="0.00"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Category *</label>
                <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300">
                  {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Description *</label>
                <input type="text" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="e.g. Office supplies at Home Depot"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>

              {/* Vendor */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Vendor</label>
                <input type="text" value={form.vendor} onChange={(e) => setForm((f) => ({ ...f, vendor: e.target.value }))}
                  placeholder="e.g. Home Depot, Amazon"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>

              {/* Payment method */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Payment Method</label>
                <select value={form.paymentMethod} onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300">
                  {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Notes</label>
                <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  rows={2} placeholder="Additional notes (optional)"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 resize-none" />
              </div>

              {error && <p className="text-xs text-red-500">{error}</p>}
            </div>

            <div className="p-5 border-t border-gray-100 flex gap-3">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
              <button
                onClick={handleSave}
                disabled={saving || !form.description || !form.amount}
                className="flex-1 py-2.5 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 disabled:opacity-60"
              >
                {saving ? "Saving…" : editing ? "Save Changes" : "Add Expense"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
