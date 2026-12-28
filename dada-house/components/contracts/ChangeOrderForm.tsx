"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const CHANGE_TYPES: { value: string; label: string; description: string }[] = [
  { value: "ADDITIONAL_WORK",      label: "Additional Work",        description: "New scope not in original contract" },
  { value: "MATERIAL_CHANGE",      label: "Material Change",        description: "Different material than specified" },
  { value: "COLOR_CHANGE",         label: "Color/Finish Change",    description: "Different color or finish selection" },
  { value: "PRODUCT_SUBSTITUTION", label: "Product Substitution",   description: "Substitute product of equivalent value" },
  { value: "ADDITIONAL_ROOM",      label: "Additional Room",        description: "Add a room to the project scope" },
  { value: "ROOM_REMOVAL",         label: "Remove Room",            description: "Remove a room from the project scope" },
  { value: "QUANTITY_ADJUSTMENT",  label: "Quantity Adjustment",    description: "Change in measured quantities" },
  { value: "MEASUREMENT_ADJUSTMENT", label: "Measurement Adjustment", description: "Updated dimensions or area" },
  { value: "HIDDEN_DAMAGE",        label: "Hidden Damage Found",    description: "Unforeseen damage discovered during work" },
  { value: "SUBFLOOR_REPAIR",      label: "Subfloor/Structural Repair", description: "Repair needed under existing materials" },
  { value: "SCOPE_REDUCTION",      label: "Scope Reduction",        description: "Remove work from original scope (credit)" },
  { value: "PRICE_ADJUSTMENT",     label: "Price Adjustment",       description: "Material or labor cost correction" },
  { value: "SCHEDULE_ADJUSTMENT",  label: "Schedule Adjustment",    description: "Change to timeline only" },
  { value: "DESIGN_MODIFICATION",  label: "Design Modification",    description: "Change to design or layout" },
  { value: "EQUIPMENT_CHANGE",     label: "Equipment Change",       description: "Different equipment or tools required" },
  { value: "NO_COST_MODIFICATION", label: "No-Cost Modification",   description: "Change with no financial impact" },
  { value: "OTHER",                label: "Other",                  description: "Other change order reason" },
];

const ITEM_TYPES = ["ADDITION", "REMOVAL", "SUBSTITUTION", "ADJUSTMENT", "CREDIT"];
const UNITS = ["Each", "Sq Ft", "Lin Ft", "Hour", "Day", "Lump Sum", "Box", "Bag", "Gallon", "Sheet", "Roll"];

type LineItem = {
  id: string;
  type: string;
  description: string;
  originalValue: string;
  newValue: string;
  quantity: string;
  unit: string;
  unitPrice: string;
  notes: string;
};

function newItem(): LineItem {
  return {
    id: Math.random().toString(36).slice(2),
    type: "ADDITION",
    description: "",
    originalValue: "",
    newValue: "",
    quantity: "1",
    unit: "Each",
    unitPrice: "0",
    notes: "",
  };
}

type Props = {
  contractId: string;
  contractNumber: string;
  projectName: string;
  projectAddress: string;
  estimatedEnd: string | null;
};

export default function ChangeOrderForm({ contractId, contractNumber, projectName, projectAddress, estimatedEnd }: Props) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Form state
  const [changeType, setChangeType] = useState("ADDITIONAL_WORK");
  const [reason, setReason] = useState("");
  const [affectedRoom, setAffectedRoom] = useState("");
  const [affectedWorkItem, setAffectedWorkItem] = useState("");
  const [items, setItems] = useState<LineItem[]>([newItem()]);

  // Cost breakdown
  const [materialCost, setMaterialCost] = useState("0");
  const [laborCost, setLaborCost] = useState("0");
  const [equipCost, setEquipCost] = useState("0");
  const [disposalCost, setDisposalCost] = useState("0");
  const [restockingFee, setRestockingFee] = useState("0");
  const [materialCredit, setMaterialCredit] = useState("0");
  const [laborCredit, setLaborCredit] = useState("0");
  const [taxRate, setTaxRate] = useState("8.25");

  // Schedule
  const [additionalDays, setAdditionalDays] = useState("");
  const [revisedCompletionDate, setRevisedCompletionDate] = useState(estimatedEnd ?? "");

  // Notes
  const [adminNotes, setAdminNotes] = useState("");

  // Computed totals
  const mat   = parseFloat(materialCost)   || 0;
  const lab   = parseFloat(laborCost)      || 0;
  const equip = parseFloat(equipCost)      || 0;
  const disp  = parseFloat(disposalCost)   || 0;
  const rest  = parseFloat(restockingFee)  || 0;
  const mCred = parseFloat(materialCredit) || 0;
  const lCred = parseFloat(laborCredit)    || 0;
  const tax   = parseFloat(taxRate)        || 0;
  const net   = mat + lab + equip + disp + rest - mCred - lCred;
  const taxAmt = net * (tax / 100);
  const total  = net + taxAmt;

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

  function updateItem(id: string, field: keyof LineItem, value: string) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason.trim()) { setError("Please describe the reason for this change order."); return; }
    setSaving(true);
    setError("");

    try {
      const res = await fetch(`/api/admin/contracts/${contractId}/change-orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          changeType,
          reason,
          affectedRoom: affectedRoom || null,
          affectedWorkItem: affectedWorkItem || null,
          items: items
            .filter((it) => it.description.trim())
            .map((it) => ({
              type: it.type,
              description: it.description,
              originalValue: it.originalValue || null,
              newValue: it.newValue || null,
              quantity: parseFloat(it.quantity) || 1,
              unit: it.unit,
              unitPrice: parseFloat(it.unitPrice) || 0,
              notes: it.notes || null,
            })),
          additionalMaterialCost: mat,
          additionalLaborCost: lab,
          additionalEquipCost: equip,
          disposalCost: disp,
          restockingFee: rest,
          materialCredit: mCred,
          laborCredit: lCred,
          taxRate: tax,
          additionalDays: additionalDays ? parseInt(additionalDays) : null,
          revisedCompletionDate: revisedCompletionDate || null,
          adminNotes: adminNotes || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Failed to create change order");
        setSaving(false);
        return;
      }

      router.push(`/admin/contracts/${contractId}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">

      {/* Contract context banner */}
      <div className="bg-[#0A1628] text-white rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div className="text-xs text-blue-300 font-mono uppercase tracking-wider">Change Order For</div>
          <div className="font-bold text-lg">{contractNumber}</div>
          <div className="text-sm text-blue-200">{projectName}</div>
        </div>
        <div className="text-sm text-blue-300">{projectAddress}</div>
      </div>

      {/* Change Type */}
      <section className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Change Type</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {CHANGE_TYPES.map((ct) => (
            <label
              key={ct.value}
              className={`cursor-pointer rounded-lg border-2 p-3 transition-colors ${
                changeType === ct.value
                  ? "border-[#1B3FA8] bg-blue-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <input
                type="radio"
                name="changeType"
                value={ct.value}
                checked={changeType === ct.value}
                onChange={(e) => setChangeType(e.target.value)}
                className="sr-only"
              />
              <div className="font-medium text-sm text-gray-900">{ct.label}</div>
              <div className="text-xs text-gray-500 mt-0.5">{ct.description}</div>
            </label>
          ))}
        </div>
      </section>

      {/* Description & Affected Area */}
      <section className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Change Description</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reason / Description <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe what is changing and why…"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Affected Room / Area</label>
              <input
                type="text"
                value={affectedRoom}
                onChange={(e) => setAffectedRoom(e.target.value)}
                placeholder="e.g. Master Bedroom, Kitchen"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Affected Work Item</label>
              <input
                type="text"
                value={affectedWorkItem}
                onChange={(e) => setAffectedWorkItem(e.target.value)}
                placeholder="e.g. LVP Installation, Subfloor"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Line Items */}
      <section className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-900">Line Items</h2>
          <button
            type="button"
            onClick={() => setItems((prev) => [...prev, newItem()])}
            className="text-sm text-[#1B3FA8] font-medium hover:underline"
          >
            + Add Item
          </button>
        </div>
        <div className="space-y-4">
          {items.map((item, idx) => (
            <div key={item.id} className="border border-gray-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Item {idx + 1}</span>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="text-red-500 text-xs hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Type</label>
                  <select
                    value={item.type}
                    onChange={(e) => updateItem(item.id, "type", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  >
                    {ITEM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="col-span-2 sm:col-span-3">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Description <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateItem(item.id, "description", e.target.value)}
                    placeholder="Describe the change item…"
                    className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Original Value</label>
                  <input
                    type="text"
                    value={item.originalValue}
                    onChange={(e) => updateItem(item.id, "originalValue", e.target.value)}
                    placeholder="Was…"
                    className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">New Value</label>
                  <input
                    type="text"
                    value={item.newValue}
                    onChange={(e) => updateItem(item.id, "newValue", e.target.value)}
                    placeholder="Now…"
                    className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Qty</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.quantity}
                    onChange={(e) => updateItem(item.id, "quantity", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Unit</label>
                  <select
                    value={item.unit}
                    onChange={(e) => updateItem(item.id, "unit", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  >
                    {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Unit Price ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.unitPrice}
                    onChange={(e) => updateItem(item.id, "unitPrice", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Line Total</label>
                  <div className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-gray-50 text-gray-700">
                    {fmt((parseFloat(item.quantity) || 0) * (parseFloat(item.unitPrice) || 0))}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
                  <input
                    type="text"
                    value={item.notes}
                    onChange={(e) => updateItem(item.id, "notes", e.target.value)}
                    placeholder="Optional…"
                    className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Cost Breakdown */}
      <section className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Cost Breakdown</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { label: "Additional Material Cost ($)", value: materialCost, set: setMaterialCost },
            { label: "Additional Labor Cost ($)",    value: laborCost,    set: setLaborCost },
            { label: "Additional Equipment Cost ($)", value: equipCost,   set: setEquipCost },
            { label: "Disposal / Haul-Away ($)",     value: disposalCost, set: setDisposalCost },
            { label: "Restocking Fee ($)",           value: restockingFee, set: setRestockingFee },
            { label: "Material Credit ($)",          value: materialCredit, set: setMaterialCredit },
            { label: "Labor Credit ($)",             value: laborCredit,  set: setLaborCredit },
            { label: "Tax Rate (%)",                 value: taxRate,      set: setTaxRate },
          ].map(({ label, value, set }) => (
            <div key={label}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={value}
                onChange={(e) => set(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
              />
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="mt-6 border-t border-gray-100 pt-4 space-y-1.5 max-w-xs ml-auto">
          {[
            { label: "Materials",   amount: mat },
            { label: "Labor",       amount: lab },
            { label: "Equipment",   amount: equip },
            { label: "Disposal",    amount: disp },
            { label: "Restocking",  amount: rest },
            { label: "Mat. Credit", amount: -mCred },
            { label: "Lab. Credit", amount: -lCred },
          ].filter((r) => r.amount !== 0).map((r) => (
            <div key={r.label} className="flex justify-between text-sm text-gray-600">
              <span>{r.label}</span>
              <span className={r.amount < 0 ? "text-green-600" : ""}>{fmt(r.amount)}</span>
            </div>
          ))}
          <div className="flex justify-between text-sm text-gray-600 border-t border-gray-100 pt-1.5">
            <span>Net Amount</span>
            <span>{fmt(net)}</span>
          </div>
          <div className="flex justify-between text-sm text-gray-600">
            <span>Tax ({taxRate}%)</span>
            <span>{fmt(taxAmt)}</span>
          </div>
          <div className="flex justify-between text-base font-bold text-gray-900 border-t border-gray-200 pt-2">
            <span>Total Change</span>
            <span className={total < 0 ? "text-green-600" : total > 0 ? "text-[#1B3FA8]" : "text-gray-700"}>{fmt(total)}</span>
          </div>
        </div>
      </section>

      {/* Schedule Impact */}
      <section className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Schedule Impact</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Additional Days</label>
            <input
              type="number"
              min="0"
              value={additionalDays}
              onChange={(e) => setAdditionalDays(e.target.value)}
              placeholder="0"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
            />
            <p className="text-xs text-gray-400 mt-1">Leave blank for no schedule change</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Revised Completion Date</label>
            <input
              type="date"
              value={revisedCompletionDate}
              onChange={(e) => setRevisedCompletionDate(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
            />
          </div>
        </div>
      </section>

      {/* Internal Notes */}
      <section className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Internal Notes</h2>
        <textarea
          rows={3}
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          placeholder="Notes visible only to admin staff…"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
        />
      </section>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-8">
        <button
          type="button"
          onClick={() => router.back()}
          className="w-full sm:w-auto px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <div className="flex gap-3 w-full sm:w-auto">
          <div className="flex-1 sm:flex-initial border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-600 bg-gray-50 font-mono">
            Total: <span className="font-bold text-gray-900">{fmt(total)}</span>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 sm:flex-initial px-6 py-2.5 bg-[#1B3FA8] text-white rounded-lg text-sm font-semibold hover:bg-[#1535A0] disabled:opacity-60 transition-colors"
          >
            {saving ? "Saving…" : "Save as Draft"}
          </button>
        </div>
      </div>
    </form>
  );
}
