"use client";
import type { WizardData } from "../ContractWizard";
import { CONTRACT_CATEGORIES } from "@/lib/contracts/constants";
import { CheckCircle, AlertCircle, User, MapPin, Wrench, Package, DollarSign, FileText, Sparkles } from "lucide-react";

type Props = { data: WizardData; onSave: () => Promise<void>; saving: boolean };

function ReviewRow({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="flex items-start gap-2 py-2 border-b border-gray-100 last:border-0">
      {ok ? <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 text-orange-400 mt-0.5 flex-shrink-0" />}
      <div className="flex-1 min-w-0">
        <span className="text-xs text-gray-500">{label}</span>
        <div className="text-sm font-medium text-gray-800 truncate">{value || <span className="text-gray-400 italic">Not specified</span>}</div>
      </div>
    </div>
  );
}

export function Step8Generate({ data, onSave, saving }: Props) {
  const materialsCost = (data.materials || []).reduce((s, m) => s + (m.totalPrice || 0), 0);
  const laborCost = parseFloat(String(data.laborCost)) || 0;
  const subtotal = laborCost + materialsCost + (parseFloat(String(data.equipmentCost)) || 0) + (parseFloat(String(data.disposalCost)) || 0) + (parseFloat(String(data.permitCost)) || 0) + (parseFloat(String(data.transportCost)) || 0) + (parseFloat(String(data.otherCost)) || 0) - (parseFloat(String(data.discount)) || 0);
  const taxRate = parseFloat(String(data.taxRate)) || 0;
  const total = subtotal + (subtotal * taxRate / 100);

  const catLabels = (data.categories || []).map((s) => CONTRACT_CATEGORIES.find((c) => c.slug === s)?.label || s).join(", ");

  const FLOORING_CATS = ["flooring", "vinyl", "lvp", "tile", "ceramic", "hardwood", "laminate", "carpet", "staircase", "gym floor"];
  const isFlooring = (data.categories || []).some((c) => FLOORING_CATS.some((f) => c.toLowerCase().includes(f)));
  const hasRooms = (data.flooringRooms || []).length > 0;

  const checks = [
    { label: "Service Categories", value: catLabels || "", ok: (data.categories || []).length > 0 },
    { label: "Customer Name", value: `${data.customerFirstName || ""} ${data.customerLastName || ""}`.trim(), ok: !!(data.customerFirstName && data.customerLastName) },
    { label: "Customer Email", value: data.customerEmail || "", ok: !!data.customerEmail },
    { label: "Project Name", value: data.projectName || "", ok: !!data.projectName },
    { label: "Project Address", value: `${data.projectAddress || ""}, ${data.projectCity || ""}, ${data.projectState || ""}`.trim().replace(/^,\s*/, ""), ok: !!(data.projectAddress && data.projectCity) },
    { label: "Assigned Technician", value: data.technicianId ? "Assigned" : "", ok: !!data.technicianId },
    { label: "Total Value", value: total > 0 ? `$${total.toFixed(2)}` : "", ok: total > 0 },
    { label: "Workmanship Warranty", value: data.workmanshipWarranty || "", ok: !!data.workmanshipWarranty },
    ...(isFlooring ? [{ label: "Rooms Measured", value: hasRooms ? `${data.flooringRooms.length} room(s)` : "0 rooms — go back to Step 4", ok: hasRooms }] : []),
  ];

  const incomplete = checks.filter((c) => !c.ok).length;
  const allGood = incomplete === 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Review & Generate</h2>
        <p className="text-gray-500 mt-1 text-sm">Review your contract details before saving. The AI will draft the full contract text.</p>
      </div>

      {!allGood && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
          <div className="flex items-center gap-2 text-orange-700 font-medium text-sm mb-1">
            <AlertCircle className="w-4 h-4" />
            {incomplete} field{incomplete !== 1 ? "s" : ""} incomplete
          </div>
          <p className="text-xs text-orange-600">You can still save a draft, but complete all required fields before sending to the customer.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border border-gray-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3 text-gray-700 font-semibold text-sm">
            <User className="w-4 h-4 text-[#1B3FA8]" /> Customer
          </div>
          {checks.slice(0, 3).map((c) => <ReviewRow key={c.label} {...c} />)}
        </div>

        <div className="border border-gray-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3 text-gray-700 font-semibold text-sm">
            <MapPin className="w-4 h-4 text-[#1B3FA8]" /> Project
          </div>
          {checks.slice(3, 6).map((c) => <ReviewRow key={c.label} {...c} />)}
        </div>

        <div className="border border-gray-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3 text-gray-700 font-semibold text-sm">
            <Wrench className="w-4 h-4 text-[#1B3FA8]" /> Work Specs
          </div>
          <ReviewRow label="Service Categories" value={catLabels} ok={(data.categories || []).length > 0} />
          <ReviewRow label="Materials Added" value={`${(data.materials || []).length} material(s) – $${materialsCost.toFixed(2)}`} ok={(data.materials || []).length >= 0} />
          <ReviewRow label="Rooms Measured" value={`${(data.rooms || []).length} room(s)`} ok={true} />
        </div>

        <div className="border border-gray-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3 text-gray-700 font-semibold text-sm">
            <DollarSign className="w-4 h-4 text-[#F97316]" /> Pricing
          </div>
          <ReviewRow label="Labor" value={`$${laborCost.toFixed(2)}`} ok={laborCost > 0} />
          <ReviewRow label="Total Value" value={`$${total.toFixed(2)}`} ok={total > 0} />
          <ReviewRow label="Payment Schedule" value={`${(data.paymentSchedule || []).length} payment(s) defined`} ok={(data.paymentSchedule || []).length >= 0} />
        </div>
      </div>

      <div className="border border-gray-200 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-3 text-gray-700 font-semibold text-sm">
          <Package className="w-4 h-4 text-[#1B3FA8]" /> Warranty
        </div>
        {checks.slice(7).map((c) => <ReviewRow key={c.label} {...c} />)}
        <ReviewRow label="Governing Law" value={data.governingLaw || "Texas"} ok={true} />
      </div>

      <div className="bg-gradient-to-br from-[#0A1628] to-[#1B3FA8] rounded-xl p-6 text-white space-y-4">
        <div className="flex items-center gap-3">
          <Sparkles className="w-6 h-6 text-[#F97316]" />
          <div>
            <h3 className="font-bold">AI Contract Generation</h3>
            <p className="text-xs text-blue-200 mt-0.5">Our AI will generate a professionally worded, legally structured contract based on all the information you've provided.</p>
          </div>
        </div>
        <div className="bg-white/10 rounded-lg p-3 text-xs space-y-1 text-blue-100">
          <div className="flex items-start gap-1.5"><CheckCircle className="w-3.5 h-3.5 text-green-400 mt-0.5 flex-shrink-0" /> Customized scope of work language</div>
          <div className="flex items-start gap-1.5"><CheckCircle className="w-3.5 h-3.5 text-green-400 mt-0.5 flex-shrink-0" /> Texas contractor law compliance clauses</div>
          <div className="flex items-start gap-1.5"><CheckCircle className="w-3.5 h-3.5 text-green-400 mt-0.5 flex-shrink-0" /> Warranty and guarantee language</div>
          <div className="flex items-start gap-1.5"><CheckCircle className="w-3.5 h-3.5 text-green-400 mt-0.5 flex-shrink-0" /> Change order authorization clauses</div>
          <div className="flex items-start gap-1.5"><CheckCircle className="w-3.5 h-3.5 text-green-400 mt-0.5 flex-shrink-0" /> Electronic signature blocks</div>
        </div>
        <div className="flex items-center gap-2 text-xs text-orange-200">
          <FileText className="w-3.5 h-3.5" />
          AI-generated contract will be saved as DRAFT — review and edit before sending to customer
        </div>
      </div>

      <button
        onClick={onSave}
        disabled={saving}
        className="w-full py-4 bg-[#F97316] hover:bg-orange-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold rounded-xl text-base transition-colors flex items-center justify-center gap-2"
      >
        {saving ? (
          <>
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Saving & Generating Contract...
          </>
        ) : (
          <>
            <Sparkles className="w-5 h-5" />
            Save Draft & Generate Contract with AI
          </>
        )}
      </button>
    </div>
  );
}
