"use client";

import { useState } from "react";
import { Clock, AlertCircle, Save } from "lucide-react";

type Config = {
  id: string; label: string; numTechnicians: number; workDaysPerWeek: number;
  workHoursPerDay: number; workWeeksPerYear: number; vacationDays: number;
  holidayDays: number; trainingHours: number; adminHoursPerWeek: number;
  nonBillableTravelHours: number; billableUtilizationRate: number; isActive: boolean;
};

type FormData = {
  label: string; numTechnicians: string; workDaysPerWeek: string; workHoursPerDay: string;
  workWeeksPerYear: string; vacationDays: string; holidayDays: string; trainingHours: string;
  adminHoursPerWeek: string; nonBillableTravelHours: string; billableUtilizationRate: string;
};

function toForm(c: Config): FormData {
  return {
    label: c.label, numTechnicians: c.numTechnicians.toString(), workDaysPerWeek: c.workDaysPerWeek.toString(),
    workHoursPerDay: c.workHoursPerDay.toString(), workWeeksPerYear: c.workWeeksPerYear.toString(),
    vacationDays: c.vacationDays.toString(), holidayDays: c.holidayDays.toString(),
    trainingHours: c.trainingHours.toString(), adminHoursPerWeek: c.adminHoursPerWeek.toString(),
    nonBillableTravelHours: c.nonBillableTravelHours.toString(),
    billableUtilizationRate: (c.billableUtilizationRate * 100).toString(),
  };
}

const defaultForm = (): FormData => ({
  label: "Default", numTechnicians: "1", workDaysPerWeek: "5", workHoursPerDay: "8",
  workWeeksPerYear: "52", vacationDays: "10", holidayDays: "8", trainingHours: "0",
  adminHoursPerWeek: "0", nonBillableTravelHours: "0", billableUtilizationRate: "60",
});

export function BillableHoursClient({ config, annualOverhead }: { config: Config | null; annualOverhead: number }) {
  const [form, setForm] = useState<FormData>(config ? toForm(config) : defaultForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const n = (k: keyof FormData) => parseFloat(form[k] as string) || 0;

  const availablePerTech = n("workDaysPerWeek") * n("workHoursPerDay") * n("workWeeksPerYear")
    - n("vacationDays") * n("workHoursPerDay")
    - n("holidayDays") * n("workHoursPerDay")
    - n("trainingHours");
  const totalAvailable = availablePerTech * n("numTechnicians");
  const totalBillable = totalAvailable * (n("billableUtilizationRate") / 100);
  const overheadPerHour = totalBillable > 0 ? annualOverhead / totalBillable : 0;

  const field = (k: keyof FormData, v: string) => setForm(f => ({ ...f, [k]: v }));

  async function save() {
    setSaving(true); setError("");
    try {
      const payload = {
        label: form.label, numTechnicians: parseInt(form.numTechnicians),
        workDaysPerWeek: n("workDaysPerWeek"), workHoursPerDay: n("workHoursPerDay"),
        workWeeksPerYear: n("workWeeksPerYear"), vacationDays: n("vacationDays"),
        holidayDays: n("holidayDays"), trainingHours: n("trainingHours"),
        adminHoursPerWeek: n("adminHoursPerWeek"), nonBillableTravelHours: n("nonBillableTravelHours"),
        billableUtilizationRate: n("billableUtilizationRate") / 100,
      };
      const url = config ? `/api/admin/pricing/billable-hours/${config.id}` : "/api/admin/pricing/billable-hours";
      const res = await fetch(url, { method: config ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed");
      setSaved(true); setTimeout(() => setSaved(false), 3000);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Failed"); }
    finally { setSaving(false); }
  }

  const Row = ({ label, value, bold }: { label: string; value: string; bold?: boolean }) => (
    <div className={`flex justify-between text-sm py-1.5 ${bold ? "border-t border-gray-200 mt-1 pt-2" : ""}`}>
      <span className="text-gray-600">{label}</span>
      <span className={bold ? "font-bold text-gray-900" : "text-gray-800"}>{value}</span>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Billable Hours</h1>
        <p className="text-gray-500 text-sm mt-0.5">Configure technician utilization to calculate overhead per hour</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Configuration</h2>
          {error && <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"><AlertCircle size={14} /> {error}</div>}
          {saved && <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">Saved successfully.</div>}
          <div className="grid grid-cols-2 gap-4">
            {[
              { key: "numTechnicians", label: "Number of Technicians", step: "1", min: "1" },
              { key: "workDaysPerWeek", label: "Work Days / Week", step: "0.5", min: "1" },
              { key: "workHoursPerDay", label: "Work Hours / Day", step: "0.5", min: "1" },
              { key: "workWeeksPerYear", label: "Work Weeks / Year", step: "1", min: "1" },
              { key: "vacationDays", label: "Vacation Days / Year", step: "1", min: "0" },
              { key: "holidayDays", label: "Holiday Days / Year", step: "1", min: "0" },
              { key: "trainingHours", label: "Training Hours / Year", step: "1", min: "0" },
              { key: "adminHoursPerWeek", label: "Admin Hours / Week", step: "0.5", min: "0" },
              { key: "nonBillableTravelHours", label: "Non-Billable Travel Hrs/Wk", step: "0.5", min: "0" },
              { key: "billableUtilizationRate", label: "Billable Utilization Rate (%)", step: "1", min: "1" },
            ].map(({ key, label, step, min }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-gray-700 mb-1">{label}</label>
                <input type="number" min={min} step={step} value={form[key as keyof FormData] as string}
                  onChange={e => field(key as keyof FormData, e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
              </div>
            ))}
          </div>
          <button onClick={save} disabled={saving} className="flex items-center gap-2 px-5 py-2 bg-[#1B3FA8] text-white text-sm font-medium rounded-lg hover:bg-[#163490] disabled:opacity-50 transition-colors">
            <Save size={14} /> {saving ? "Saving…" : "Save Configuration"}
          </button>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Calculated Results</h2>
          <div className="bg-gray-50 rounded-lg p-4 space-y-0.5">
            <Row label="Available hrs / technician / year" value={availablePerTech.toLocaleString("en-US", { maximumFractionDigits: 0 })} />
            <Row label="Total technicians" value={form.numTechnicians} />
            <Row label="Total available technician-hours" value={totalAvailable.toLocaleString("en-US", { maximumFractionDigits: 0 })} />
            <Row label={`Billable utilization (${form.billableUtilizationRate}%)`} value="" />
            <Row label="Total annual billable technician-hours" value={totalBillable.toLocaleString("en-US", { maximumFractionDigits: 0 })} bold />
          </div>

          <div className="mt-5 bg-[#1B3FA8]/5 border border-[#1B3FA8]/20 rounded-xl p-5 text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Clock size={18} className="text-[#1B3FA8]" />
              <p className="text-sm font-medium text-gray-700">Overhead Cost per Technician-Hour</p>
            </div>
            <p className="text-4xl font-bold text-[#1B3FA8]">
              {overheadPerHour > 0 ? `$${overheadPerHour.toFixed(2)}` : "—"}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {annualOverhead > 0
                ? `Based on $${annualOverhead.toLocaleString("en-US", { maximumFractionDigits: 0 })} annual overhead`
                : "Configure Business Expenses to calculate"}
            </p>
          </div>

          <p className="text-xs text-gray-400 mt-4">
            Every billable technician-hour must absorb ${overheadPerHour > 0 ? overheadPerHour.toFixed(2) : "0.00"} in overhead costs to break even.
          </p>
        </div>
      </div>
    </div>
  );
}
