"use client";
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Step1Categories } from "./wizard/Step1Categories";
import { Step2Customer } from "./wizard/Step2Customer";
import { Step3Project } from "./wizard/Step3Project";
import { Step4WorkSpecs } from "./wizard/Step4WorkSpecs";
import { Step5Materials } from "./wizard/Step5Materials";
import { Step6Pricing } from "./wizard/Step6Pricing";
import { Step7Warranty } from "./wizard/Step7Warranty";
import { Step8Generate } from "./wizard/Step8Generate";
import { Step4FlooringRooms, type FlooringRoom, DEFAULT_INCLUDED, DEFAULT_EXCLUDED } from "./wizard/Step4FlooringRooms";
import { ChevronRight, ChevronLeft, Check } from "lucide-react";

const FLOORING_CATEGORIES = ["Flooring", "Flooring Installation", "Flooring Replacement", "Hardwood", "Tile & Grout", "Carpet", "Vinyl / LVP", "Luxury Vinyl Plank"];

export type WizardData = {
  // Step 1
  categories: string[];
  // Step 2
  customerId: string;
  customerFirstName: string;
  customerLastName: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  signerRole: string;
  // Step 3
  projectName: string;
  projectAddress: string;
  projectCity: string;
  projectState: string;
  projectZip: string;
  propertyType: string;
  occupancyStatus: string;
  startDate: string;
  completionDate: string;
  estimatedStart: string;
  estimatedEnd: string;
  technicianId: string;
  assignedTechName: string;
  stateCode: string;
  permitRequired: boolean;
  customerInstructions: string;
  projectDescription: string;
  specialInstructions: string;
  // Step 4
  formData: Record<string, unknown>;
  workSpecs: Record<string, unknown>;
  rooms: RoomData[];
  flooringRooms: FlooringRoom[];
  includedServices: string[];
  excludedServices: string[];
  // Step 5
  materials: MaterialData[];
  // Step 6
  pricingDisplay: "separate" | "combined";
  laborCost: number;
  materialCost: number;
  equipmentCost: number;
  disposalCost: number;
  disposalFee: number;
  permitCost: number;
  permitFee: number;
  transportCost: number;
  transportFee: number;
  otherCost: number;
  discount: number;
  taxRate: number;
  contingencyPercent: number;
  depositAmount: number;
  pricingMethod: string;
  paymentSchedule: PaymentScheduleItem[];
  // Step 7
  workmanshipWarranty: string;
  workmanshipWarrantyMonths: number;
  workmanshipCoverage: string;
  manufacturerWarranty: string;
  manufacturerWarrantyRef: string;
  warrantyExclusions: string;
  cancellationDays: number;
  cancellationFee: number;
  cancellationPolicy: string;
  cancellationTerms: string;
  disputeResolution: string;
  governingLaw: string;
  licenseNumber: string;
  insurancePolicy: string;
  insuranceProvider: string;
  insuranceExpiry: string;
  customerResponsibilities: string;
  contractorResponsibilities: string;
  unforeseen: string;
};

export type RoomData = {
  id?: string;
  floorLevel?: string;
  name: string;
  roomName?: string;
  roomType?: string;
  length: number;
  width: number;
  sqft: number;
  flooringType?: string;
  existingFloor?: string;
  newFloorType?: string;
  materialRef?: string;
  services?: string[];
  notes: string;
};

export type MaterialData = {
  id?: string;
  category?: string;
  roomId?: string;
  name: string;
  materialName?: string;
  manufacturer: string;
  brand: string;
  productName?: string;
  model?: string;
  modelNumber?: string;
  sku: string;
  color: string;
  finish?: string;
  dimensions?: string;
  thickness?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  providedBy?: string;
  imageUrl?: string;
  notes: string;
};

export type PaymentScheduleItem = {
  label?: string;
  description: string;
  amount: number;
  dueDate: string;
  dueEvent?: string;
};

const STEPS = [
  "Service Type",
  "Customer Info",
  "Project Details",
  "Work Specifications",
  "Materials",
  "Pricing",
  "Warranty & Terms",
  "Generate Contract",
];

type Props = {
  customers: { id: string; firstName: string; lastName: string | null; email?: string | null; phone: string; address?: string | null; city?: string | null; state?: string | null; zipCode?: string | null }[];
  technicians: { id: string; name?: string | null; email?: string | null }[];
  linkedAppointmentId?: string | null;
  linkedAppointmentNumber?: string | null;
};

const DEFAULT_DATA: WizardData = {
  categories: [],
  customerId: "", customerFirstName: "", customerLastName: "", customerName: "",
  customerEmail: "", customerPhone: "", customerAddress: "", signerRole: "Property Owner",
  projectName: "", projectAddress: "", projectCity: "", projectState: "TX", projectZip: "",
  propertyType: "Residential – Single Family", occupancyStatus: "Owner Occupied",
  startDate: "", completionDate: "", estimatedStart: "", estimatedEnd: "",
  technicianId: "", assignedTechName: "", stateCode: "TX",
  permitRequired: false, customerInstructions: "", projectDescription: "", specialInstructions: "",
  formData: {}, workSpecs: {}, rooms: [], flooringRooms: [],
  includedServices: DEFAULT_INCLUDED, excludedServices: DEFAULT_EXCLUDED,
  materials: [],
  pricingDisplay: "separate",
  laborCost: 0, materialCost: 0, equipmentCost: 0,
  disposalCost: 0, disposalFee: 0, permitCost: 0, permitFee: 0,
  transportCost: 0, transportFee: 0, otherCost: 0,
  discount: 0, taxRate: 0, contingencyPercent: 0, depositAmount: 0,
  pricingMethod: "FIXED_PRICE", paymentSchedule: [],
  workmanshipWarranty: "1 year", workmanshipWarrantyMonths: 12, workmanshipCoverage: "",
  manufacturerWarranty: "", manufacturerWarrantyRef: "",
  warrantyExclusions: "", cancellationDays: 3, cancellationFee: 0,
  cancellationPolicy: "", cancellationTerms: "",
  disputeResolution: "Mediation", governingLaw: "Texas",
  licenseNumber: "", insurancePolicy: "", insuranceProvider: "", insuranceExpiry: "",
  customerResponsibilities: "", contractorResponsibilities: "", unforeseen: "",
};

export function ContractWizard({ customers, technicians, linkedAppointmentId, linkedAppointmentNumber }: Props) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<WizardData>(DEFAULT_DATA);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = useCallback((patch: Partial<WizardData>) => {
    setData((prev) => ({ ...prev, ...patch }));
  }, []);

  const canNext = useCallback(() => {
    if (step === 0) return data.categories.length > 0;
    if (step === 1) return !!(data.customerFirstName || data.customerName).trim();
    if (step === 2) return data.projectAddress.trim().length > 0;
    return true;
  }, [step, data]);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const matCost = (data.materials || []).reduce((s, m) => s + (m.totalPrice || 0), 0);
      const subtotal = data.laborCost + matCost + data.equipmentCost + (data.disposalCost || data.disposalFee) + (data.permitCost || data.permitFee) + (data.transportCost || data.transportFee) + (data.otherCost || 0) - data.discount;
      const taxAmount = subtotal * ((data.taxRate || 0) / 100);
      const total = subtotal + taxAmount;
      const customerName = `${data.customerFirstName || ""} ${data.customerLastName || ""}`.trim() || data.customerName;

      const res = await fetch("/api/admin/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          customerName,
          materialCost: matCost,
          taxAmount,
          subtotal,
          total,
          ...(linkedAppointmentId ? { appointmentId: linkedAppointmentId } : {}),
        }),
      });
      if (!res.ok) throw new Error("Failed to create contract");
      const json = await res.json();
      router.push(`/admin/contracts/${json.contract.id}`);
    } catch {
      setError("Failed to save contract. Please try again.");
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-[#0A1628] text-white px-6 py-4">
        <h1 className="text-lg font-bold">Create New Contract</h1>
        <p className="text-sm text-blue-200 mt-0.5">Step {step + 1} of {STEPS.length}: {STEPS[step]}</p>
        {linkedAppointmentNumber && (
          <p className="text-xs text-amber-300 mt-1">📋 Linked to Appointment #{linkedAppointmentNumber}</p>
        )}
      </div>

      {/* Progress bar */}
      <div className="bg-[#0A1628] px-6 pb-4">
        <div className="flex gap-1">
          {STEPS.map((s, i) => (
            <div key={i} className="flex-1 relative">
              <div className={`h-1.5 rounded-full transition-colors ${i <= step ? "bg-[#F97316]" : "bg-white/20"}`} />
              <div className="hidden md:flex items-center gap-1 mt-2">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${i < step ? "bg-[#F97316] text-white" : i === step ? "bg-white text-[#0A1628]" : "bg-white/20 text-white/50"}`}>
                  {i < step ? <Check className="w-3 h-3" /> : i + 1}
                </div>
                <span className={`text-xs truncate ${i === step ? "text-white font-medium" : "text-white/50"}`}>{s}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Step content */}
      <div className="max-w-4xl mx-auto p-6">
        {step === 0 && <Step1Categories data={data} update={update} />}
        {step === 1 && <Step2Customer data={data} update={update} customers={customers} />}
        {step === 2 && <Step3Project data={data} update={update} technicians={technicians} />}
        {step === 3 && (() => {
          const isFlooring = data.categories.some((c) => FLOORING_CATEGORIES.some((f) => c.toLowerCase().includes(f.toLowerCase())));
          return isFlooring ? (
            <Step4FlooringRooms
              rooms={data.flooringRooms}
              onRoomsChange={(rooms) => update({ flooringRooms: rooms })}
              includedServices={data.includedServices}
              excludedServices={data.excludedServices}
              onIncludedChange={(s) => update({ includedServices: s })}
              onExcludedChange={(s) => update({ excludedServices: s })}
            />
          ) : (
            <Step4WorkSpecs data={data} update={update} />
          );
        })()}
        {step === 4 && <Step5Materials data={data} update={update} />}
        {step === 5 && <Step6Pricing data={data} update={update} />}
        {step === 6 && <Step7Warranty data={data} update={update} />}
        {step === 7 && <Step8Generate data={data} onSave={handleSave} saving={saving} />}

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>
        )}

        {/* Navigation */}
        <div className="flex justify-between mt-8 pt-6 border-t border-gray-200">
          <button
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              onClick={() => setStep((s) => s + 1)}
              disabled={!canNext()}
              className="flex items-center gap-2 px-6 py-2 bg-[#1B3FA8] text-white rounded-lg hover:bg-[#1a3a9e] disabled:opacity-40 disabled:cursor-not-allowed transition font-medium"
            >
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2 bg-[#F97316] text-white rounded-lg hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed transition font-medium"
            >
              {saving ? "Saving..." : "Save & Continue to Editor"}
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
