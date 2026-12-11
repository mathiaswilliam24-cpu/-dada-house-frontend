"use client";

import { useState } from "react";
import { Save, AlertCircle } from "lucide-react";

type PricingSettings = {
  id: string; defaultProfitMargin: number; defaultMaterialMarkup: number;
  minimumServiceCharge: number; minimumProfitPerJob: number; defaultWarrantyReserve: number;
  defaultCommissionRate: number; paymentProcessingFee: number; fixedTransactionFee: number;
  standardLaborRate: number; emergencyLaborRate: number; weekendRate: number; afterHoursRate: number;
  roundingRule: string; currency: string; salesTaxRate: number;
};

type FormData = {
  defaultProfitMargin: string; defaultMaterialMarkup: string; minimumServiceCharge: string;
  minimumProfitPerJob: string; defaultWarrantyReserve: string; defaultCommissionRate: string;
  paymentProcessingFee: string; fixedTransactionFee: string; standardLaborRate: string;
  emergencyLaborRate: string; weekendRate: string; afterHoursRate: string;
  roundingRule: string; salesTaxRate: string;
};

const toForm = (s: PricingSettings): FormData => ({
  defaultProfitMargin: (s.defaultProfitMargin * 100).toString(),
  defaultMaterialMarkup: (s.defaultMaterialMarkup * 100).toString(),
  minimumServiceCharge: s.minimumServiceCharge.toString(),
  minimumProfitPerJob: s.minimumProfitPerJob.toString(),
  defaultWarrantyReserve: (s.defaultWarrantyReserve * 100).toString(),
  defaultCommissionRate: (s.defaultCommissionRate * 100).toString(),
  paymentProcessingFee: (s.paymentProcessingFee * 100).toString(),
  fixedTransactionFee: s.fixedTransactionFee.toString(),
  standardLaborRate: s.standardLaborRate.toString(),
  emergencyLaborRate: s.emergencyLaborRate.toString(),
  weekendRate: s.weekendRate.toString(),
  afterHoursRate: s.afterHoursRate.toString(),
  roundingRule: s.roundingRule,
  salesTaxRate: (s.salesTaxRate * 100).toString(),
});

const defaults = (): FormData => ({
  defaultProfitMargin: "25", defaultMaterialMarkup: "0", minimumServiceCharge: "0",
  minimumProfitPerJob: "0", defaultWarrantyReserve: "2", defaultCommissionRate: "0",
  paymentProcessingFee: "2.9", fixedTransactionFee: "0.30", standardLaborRate: "0",
  emergencyLaborRate: "0", weekendRate: "0", afterHoursRate: "0",
  roundingRule: "NEAREST_DOLLAR", salesTaxRate: "0",
});

const ROUNDING_RULES = [
  { key: "NEAREST_DOLLAR", label: "Nearest Dollar" },
  { key: "NEAREST_5", label: "Nearest $5" },
  { key: "NEAREST_10", label: "Nearest $10" },
  { key: "ROUND_UP", label: "Round Up" },
  { key: "PSYCHOLOGICAL", label: "Psychological (ends in 9)" },
];

export function PricingSettingsClient({ settings }: { settings: PricingSettings | null }) {
  const [form, setForm] = useState<FormData>(settings ? toForm(settings) : defaults());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const field = (k: keyof FormData, v: string) => setForm(f => ({ ...f, [k]: v }));

  async function save() {
    setSaving(true); setError("");
    try {
      const payload = {
        defaultProfitMargin: parseFloat(form.defaultProfitMargin) / 100,
        defaultMaterialMarkup: parseFloat(form.defaultMaterialMarkup) / 100,
        minimumServiceCharge: parseFloat(form.minimumServiceCharge) || 0,
        minimumProfitPerJob: parseFloat(form.minimumProfitPerJob) || 0,
        defaultWarrantyReserve: parseFloat(form.defaultWarrantyReserve) / 100,
        defaultCommissionRate: parseFloat(form.defaultCommissionRate) / 100,
        paymentProcessingFee: parseFloat(form.paymentProcessingFee) / 100,
        fixedTransactionFee: parseFloat(form.fixedTransactionFee) || 0.30,
        standardLaborRate: parseFloat(form.standardLaborRate) || 0,
        emergencyLaborRate: parseFloat(form.emergencyLaborRate) || 0,
        weekendRate: parseFloat(form.weekendRate) || 0,
        afterHoursRate: parseFloat(form.afterHoursRate) || 0,
        roundingRule: form.roundingRule,
        salesTaxRate: parseFloat(form.salesTaxRate) / 100,
      };
      const url = settings ? `/api/admin/pricing/settings/${settings.id}` : "/api/admin/pricing/settings";
      const res = await fetch(url, { method: settings ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed");
      setSaved(true); setTimeout(() => setSaved(false), 3000);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Failed"); }
    finally { setSaving(false); }
  }

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="font-semibold text-gray-900 mb-4">{title}</h2>
      <div className="grid grid-cols-2 gap-4">{children}</div>
    </div>
  );

  const Field = ({ k, label, suffix }: { k: keyof FormData; label: string; suffix?: string }) => (
    <div>
      <label className="block text-xs font-medium text-gray-700 mb-1">{label}</label>
      <div className="relative">
        <input type="number" min="0" step="0.01" value={form[k] as string} onChange={e => field(k, e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8] pr-8" />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">{suffix}</span>}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Pricing Settings</h1>
        <p className="text-gray-500 text-sm mt-0.5">Default values used throughout the pricing engine</p>
      </div>
      {error && <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"><AlertCircle size={14} /> {error}</div>}
      {saved && <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">Settings saved successfully.</div>}

      <Section title="Profit & Margins">
        <Field k="defaultProfitMargin" label="Default Profit Margin" suffix="%" />
        <Field k="defaultMaterialMarkup" label="Default Material Markup" suffix="%" />
        <Field k="minimumServiceCharge" label="Minimum Service Charge" suffix="$" />
        <Field k="minimumProfitPerJob" label="Minimum Profit per Job" suffix="$" />
        <Field k="defaultWarrantyReserve" label="Warranty Reserve" suffix="%" />
      </Section>

      <Section title="Fees & Commissions">
        <Field k="defaultCommissionRate" label="Default Commission" suffix="%" />
        <Field k="paymentProcessingFee" label="Payment Processing Fee" suffix="%" />
        <Field k="fixedTransactionFee" label="Fixed Transaction Fee" suffix="$" />
        <Field k="salesTaxRate" label="Sales Tax Rate" suffix="%" />
      </Section>

      <Section title="Labor Rate Defaults">
        <Field k="standardLaborRate" label="Standard Labor Rate" suffix="$/hr" />
        <Field k="emergencyLaborRate" label="Emergency Labor Rate" suffix="$/hr" />
        <Field k="weekendRate" label="Weekend Rate" suffix="$/hr" />
        <Field k="afterHoursRate" label="After-Hours Rate" suffix="$/hr" />
      </Section>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Rounding Rule</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {ROUNDING_RULES.map(r => (
            <label key={r.key} className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border cursor-pointer transition-colors ${form.roundingRule === r.key ? "border-[#1B3FA8] bg-blue-50" : "border-gray-200 hover:border-gray-300"}`}>
              <input type="radio" name="rounding" value={r.key} checked={form.roundingRule === r.key} onChange={() => field("roundingRule", r.key)} className="accent-[#1B3FA8]" />
              <span className="text-sm text-gray-700">{r.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={save} disabled={saving} className="flex items-center gap-2 px-6 py-2.5 bg-[#1B3FA8] text-white text-sm font-medium rounded-lg hover:bg-[#163490] disabled:opacity-50 transition-colors">
          <Save size={15} /> {saving ? "Saving…" : "Save Settings"}
        </button>
      </div>
    </div>
  );
}
