"use client";
import type { WizardData } from "../ContractWizard";

type Props = { data: WizardData; update: (patch: Partial<WizardData>) => void };

const WARRANTY_PERIODS = ["3 months", "6 months", "1 year", "2 years", "3 years", "5 years", "10 years", "Lifetime"];

export function Step7Warranty({ data, update }: Props) {
  const field = (label: string, key: keyof WizardData, placeholder = "", type = "text") => (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <input
        type={type}
        placeholder={placeholder}
        value={(data[key] as string) || ""}
        onChange={(e) => update({ [key]: e.target.value })}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Warranty & Terms</h2>
        <p className="text-gray-500 mt-1 text-sm">Define warranty coverage, terms, and cancellation policy.</p>
      </div>

      <div className="border border-gray-200 rounded-xl p-5 space-y-4">
        <h3 className="font-semibold text-gray-800">Workmanship Warranty</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Warranty Period</label>
            <select
              value={data.workmanshipWarranty || ""}
              onChange={(e) => update({ workmanshipWarranty: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
            >
              <option value="">Select period...</option>
              {WARRANTY_PERIODS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          {field("Warranty Coverage Details", "workmanshipCoverage", "What is covered under workmanship warranty...")}
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Warranty Exclusions</label>
          <textarea
            rows={3}
            value={data.warrantyExclusions || ""}
            onChange={(e) => update({ warrantyExclusions: e.target.value })}
            placeholder="e.g. Normal wear and tear, damage caused by customer or third parties, water damage from pre-existing conditions..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8] resize-none"
          />
        </div>
      </div>

      <div className="border border-gray-200 rounded-xl p-5 space-y-4">
        <h3 className="font-semibold text-gray-800">Manufacturer Warranty</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {field("Manufacturer Warranty Period", "manufacturerWarranty", "e.g. 10-year manufacturer warranty")}
          {field("Manufacturer Name / Reference", "manufacturerWarrantyRef", "e.g. Armstrong Flooring Warranty #XYZ")}
        </div>
      </div>

      <div className="border border-gray-200 rounded-xl p-5 space-y-4">
        <h3 className="font-semibold text-gray-800">Contract Terms</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Cancellation Window (days)</label>
            <input
              type="number"
              min="0"
              value={data.cancellationDays || ""}
              onChange={(e) => update({ cancellationDays: parseInt(e.target.value) || 0 })}
              placeholder="e.g. 3"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Cancellation Fee (%)</label>
            <div className="relative">
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={data.cancellationFee || ""}
                onChange={(e) => update({ cancellationFee: parseFloat(e.target.value) || 0 })}
                placeholder="e.g. 20"
                className="w-full pr-7 pl-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
            </div>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Cancellation Policy</label>
          <textarea
            rows={3}
            value={data.cancellationPolicy || ""}
            onChange={(e) => update({ cancellationPolicy: e.target.value })}
            placeholder="Describe the cancellation terms and any associated fees..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8] resize-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Dispute Resolution</label>
          <select
            value={data.disputeResolution || ""}
            onChange={(e) => update({ disputeResolution: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
          >
            <option value="">Select...</option>
            <option>Mediation</option>
            <option>Arbitration – Binding</option>
            <option>Arbitration – Non-Binding</option>
            <option>Litigation (Court)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Governing Law (State)</label>
          <input
            value={data.governingLaw || "Texas"}
            onChange={(e) => update({ governingLaw: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
          />
        </div>
      </div>

      <div className="border border-gray-200 rounded-xl p-5">
        <h3 className="font-semibold text-gray-800 mb-3">Insurance & Licensing</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {field("License Number", "licenseNumber", "Texas contractor license #")}
          {field("Insurance Policy Number", "insurancePolicy", "General liability policy #")}
          {field("Insurance Provider", "insuranceProvider", "e.g. State Farm")}
          {field("Insurance Expiry", "insuranceExpiry", "", "date")}
        </div>
      </div>
    </div>
  );
}
