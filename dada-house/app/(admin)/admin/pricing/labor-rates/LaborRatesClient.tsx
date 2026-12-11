"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, AlertCircle, HardHat } from "lucide-react";

type LaborProfile = {
  id: string; name: string; description: string | null;
  baseHourlyWage: number; payrollTaxRate: number; benefitsRate: number;
  workersCompRate: number; otherBurdenRate: number; fullyLoadedRate: number;
  standardBillingRate: number | null;
  overtimeMultiplier: number; weekendMultiplier: number; emergencyMultiplier: number;
  isActive: boolean;
};

type FormData = {
  name: string; description: string; baseHourlyWage: string;
  payrollTaxRate: string; benefitsRate: string; workersCompRate: string; otherBurdenRate: string;
  standardBillingRate: string;
  overtimeMultiplier: string; weekendMultiplier: string; emergencyMultiplier: string;
  isActive: boolean;
};

const emptyForm = (): FormData => ({
  name: "", description: "", baseHourlyWage: "", payrollTaxRate: "7.65",
  benefitsRate: "0", workersCompRate: "0", otherBurdenRate: "0",
  standardBillingRate: "", overtimeMultiplier: "1.5", weekendMultiplier: "1.0", emergencyMultiplier: "2.0",
  isActive: true,
});

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;
const fmt = (n: number) => `$${n.toFixed(2)}`;

function computeLoaded(form: FormData) {
  const base = parseFloat(form.baseHourlyWage) || 0;
  const burden = (parseFloat(form.payrollTaxRate) || 0) + (parseFloat(form.benefitsRate) || 0) +
    (parseFloat(form.workersCompRate) || 0) + (parseFloat(form.otherBurdenRate) || 0);
  return base * (1 + burden / 100);
}

export function LaborRatesClient({ profiles: initial }: { profiles: LaborProfile[] }) {
  const [profiles, setProfiles] = useState(initial);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function startCreate() { setEditing(null); setForm(emptyForm()); setError(""); setShowForm(true); }
  function startEdit(p: LaborProfile) {
    setEditing(p.id);
    setForm({
      name: p.name, description: p.description ?? "", baseHourlyWage: p.baseHourlyWage.toString(),
      payrollTaxRate: (p.payrollTaxRate * 100).toString(), benefitsRate: (p.benefitsRate * 100).toString(),
      workersCompRate: (p.workersCompRate * 100).toString(), otherBurdenRate: (p.otherBurdenRate * 100).toString(),
      standardBillingRate: p.standardBillingRate?.toString() ?? "",
      overtimeMultiplier: p.overtimeMultiplier.toString(), weekendMultiplier: p.weekendMultiplier.toString(),
      emergencyMultiplier: p.emergencyMultiplier.toString(), isActive: p.isActive,
    });
    setError(""); setShowForm(true);
  }

  async function save() {
    if (!form.name.trim() || !form.baseHourlyWage) { setError("Name and base wage are required."); return; }
    setSaving(true); setError("");
    try {
      const payload = {
        name: form.name, description: form.description,
        baseHourlyWage: parseFloat(form.baseHourlyWage),
        payrollTaxRate: parseFloat(form.payrollTaxRate) / 100,
        benefitsRate: parseFloat(form.benefitsRate) / 100,
        workersCompRate: parseFloat(form.workersCompRate) / 100,
        otherBurdenRate: parseFloat(form.otherBurdenRate) / 100,
        fullyLoadedRate: computeLoaded(form),
        standardBillingRate: form.standardBillingRate ? parseFloat(form.standardBillingRate) : null,
        overtimeMultiplier: parseFloat(form.overtimeMultiplier) || 1.5,
        weekendMultiplier: parseFloat(form.weekendMultiplier) || 1.0,
        emergencyMultiplier: parseFloat(form.emergencyMultiplier) || 2.0,
        isActive: form.isActive,
      };
      const res = await fetch(editing ? `/api/admin/pricing/labor/${editing}` : "/api/admin/pricing/labor", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed");
      const saved: LaborProfile = await res.json();
      setProfiles(prev => editing ? prev.map(p => p.id === editing ? saved : p) : [saved, ...prev]);
      setShowForm(false);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Failed"); }
    finally { setSaving(false); }
  }

  async function remove(id: string) {
    if (!confirm("Delete this labor profile?")) return;
    await fetch(`/api/admin/pricing/labor/${id}`, { method: "DELETE" });
    setProfiles(prev => prev.filter(p => p.id !== id));
  }

  const field = (k: keyof FormData, v: string | boolean) => setForm(f => ({ ...f, [k]: v }));
  const loaded = computeLoaded(form);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Labor Rates</h1>
          <p className="text-gray-500 text-sm mt-0.5">Define labor cost profiles for each role</p>
        </div>
        <button onClick={startCreate} className="flex items-center gap-2 px-4 py-2 bg-[#1B3FA8] text-white rounded-lg text-sm font-medium hover:bg-[#163490] transition-colors">
          <Plus size={15} /> Add Profile
        </button>
      </div>

      {profiles.length === 0 && (
        <div className="bg-white rounded-xl border border-dashed border-gray-300 p-10 text-center">
          <HardHat className="mx-auto text-gray-300 mb-3" size={32} />
          <p className="text-gray-500 text-sm">No labor profiles yet. Add a profile to start calculating labor costs.</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {profiles.map(p => (
          <div key={p.id} className={`bg-white rounded-xl border border-gray-200 p-5 ${!p.isActive ? "opacity-60" : ""}`}>
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="font-semibold text-gray-900">{p.name}</p>
                {p.description && <p className="text-xs text-gray-400 mt-0.5">{p.description}</p>}
              </div>
              <div className="flex gap-1">
                <button onClick={() => startEdit(p)} className="p-1.5 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-700"><Pencil size={13} /></button>
                <button onClick={() => remove(p.id)} className="p-1.5 hover:bg-red-50 rounded text-gray-400 hover:text-red-600"><Trash2 size={13} /></button>
              </div>
            </div>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Base Wage</span><span className="font-medium">{fmt(p.baseHourlyWage)}/hr</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Payroll Tax</span><span>{pct(p.payrollTaxRate)}</span></div>
              <div className="flex justify-between text-xs border-t border-gray-100 pt-1.5 mt-1.5">
                <span className="text-gray-600 font-medium">Fully Loaded Cost</span>
                <span className="font-bold text-gray-900">{fmt(p.fullyLoadedRate)}/hr</span>
              </div>
              {p.standardBillingRate && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Customer Billing Rate</span>
                  <span className="font-medium text-green-700">{fmt(p.standardBillingRate)}/hr</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-5 border-b border-gray-100">
              <h2 className="font-bold text-gray-900">{editing ? "Edit Labor Profile" : "Add Labor Profile"}</h2>
            </div>
            <div className="px-6 py-5 space-y-4">
              {error && <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"><AlertCircle size={14} /> {error}</div>}
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Role Name *</label>
                  <input value={form.name} onChange={e => field("name", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" placeholder="e.g. HVAC Technician" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                  <input value={form.description} onChange={e => field("description", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Base Hourly Wage ($) *</label>
                  <input type="number" min="0" step="0.01" value={form.baseHourlyWage} onChange={e => field("baseHourlyWage", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Customer Billing Rate ($)</label>
                  <input type="number" min="0" step="0.01" value={form.standardBillingRate} onChange={e => field("standardBillingRate", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" placeholder="Optional" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Payroll Tax (%)</label>
                  <input type="number" min="0" step="0.01" value={form.payrollTaxRate} onChange={e => field("payrollTaxRate", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Benefits (%)</label>
                  <input type="number" min="0" step="0.01" value={form.benefitsRate} onChange={e => field("benefitsRate", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Workers Comp (%)</label>
                  <input type="number" min="0" step="0.01" value={form.workersCompRate} onChange={e => field("workersCompRate", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Other Burden (%)</label>
                  <input type="number" min="0" step="0.01" value={form.otherBurdenRate} onChange={e => field("otherBurdenRate", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                {form.baseHourlyWage && (
                  <div className="col-span-2 bg-blue-50 rounded-lg px-3 py-2 text-xs text-blue-700">
                    Fully loaded cost: <strong>${loaded.toFixed(2)}/hr</strong>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Overtime Multiplier</label>
                  <input type="number" min="1" step="0.01" value={form.overtimeMultiplier} onChange={e => field("overtimeMultiplier", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Emergency Multiplier</label>
                  <input type="number" min="1" step="0.01" value={form.emergencyMultiplier} onChange={e => field("emergencyMultiplier", e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div className="col-span-2 flex items-center gap-2">
                  <input type="checkbox" id="isActiveLP" checked={form.isActive} onChange={e => field("isActive", e.target.checked)} className="rounded" />
                  <label htmlFor="isActiveLP" className="text-sm text-gray-700">Active profile</label>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900">Cancel</button>
              <button onClick={save} disabled={saving} className="px-5 py-2 bg-[#1B3FA8] text-white text-sm font-medium rounded-lg hover:bg-[#163490] disabled:opacity-50 transition-colors">
                {saving ? "Saving…" : editing ? "Save Changes" : "Add Profile"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
