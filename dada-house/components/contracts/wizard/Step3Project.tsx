"use client";
import type { WizardData } from "../ContractWizard";

type Technician = { id: string; name?: string | null; firstName?: string; lastName?: string };
type Props = { data: WizardData; update: (patch: Partial<WizardData>) => void; technicians: Technician[] };

const PROPERTY_TYPES = ["Residential – Single Family", "Residential – Condo/Apartment", "Residential – Townhouse", "Commercial – Office", "Commercial – Retail", "Commercial – Warehouse", "Commercial – Restaurant", "Multi-Family", "New Construction", "Other"];
const STATES = ["TX", "AL", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "UT", "VT", "VA", "WA", "WV", "WI", "WY"];

export function Step3Project({ data, update, technicians }: Props) {
  const field = (label: string, key: keyof WizardData, type = "text", placeholder = "") => (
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
        <h2 className="text-xl font-bold text-gray-900">Project Details</h2>
        <p className="text-gray-500 mt-1 text-sm">Define the project scope, location, and assigned technician.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {field("Project Name *", "projectName", "text", "e.g. Master Bath Renovation")}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Property Type *</label>
          <select
            value={data.propertyType || ""}
            onChange={(e) => update({ propertyType: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
          >
            <option value="">Select type...</option>
            {PROPERTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        {field("Street Address *", "projectAddress")}
        {field("City *", "projectCity")}

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">State *</label>
          <select
            value={data.projectState || "TX"}
            onChange={(e) => update({ projectState: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
          >
            {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {field("ZIP Code *", "projectZip")}

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Assigned Technician *</label>
          <select
            value={data.technicianId || ""}
            onChange={(e) => update({ technicianId: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
          >
            <option value="">Select technician...</option>
            {technicians.map((t) => <option key={t.id} value={t.id}>{t.name ?? `${t.firstName ?? ""} ${t.lastName ?? ""}`.trim()}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Occupancy Status</label>
          <select
            value={data.occupancyStatus || ""}
            onChange={(e) => update({ occupancyStatus: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
          >
            <option value="">Select...</option>
            <option>Owner Occupied</option>
            <option>Tenant Occupied</option>
            <option>Vacant</option>
            <option>Under Construction</option>
          </select>
        </div>

        {field("Projected Start Date", "startDate", "date")}
        {field("Projected Completion Date", "completionDate", "date")}
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Project Description / Scope Overview</label>
        <textarea
          rows={4}
          value={data.projectDescription || ""}
          onChange={(e) => update({ projectDescription: e.target.value })}
          placeholder="Briefly describe the scope of work..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8] resize-none"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Special Access Instructions / Gate Code / Notes</label>
        <textarea
          rows={2}
          value={data.specialInstructions || ""}
          onChange={(e) => update({ specialInstructions: e.target.value })}
          placeholder="Any special instructions for accessing the property..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8] resize-none"
        />
      </div>
    </div>
  );
}
