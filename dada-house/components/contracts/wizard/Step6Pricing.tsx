"use client";
import type { WizardData, PaymentScheduleItem } from "../ContractWizard";
import { Plus, Trash2 } from "lucide-react";

type Props = { data: WizardData; update: (patch: Partial<WizardData>) => void };

export function Step6Pricing({ data, update }: Props) {
  const materialsCost = (data.materials || []).reduce((s, m) => s + (m.totalPrice || 0), 0);

  const num = (key: keyof WizardData) => (parseFloat(String(data[key])) || 0);
  const laborCost = num("laborCost");
  const equipmentCost = num("equipmentCost");
  const disposalCost = num("disposalCost");
  const permitCost = num("permitCost");
  const transportCost = num("transportCost");
  const otherCost = num("otherCost");
  const discount = num("discount");
  const taxRate = num("taxRate");

  const subtotal = laborCost + materialsCost + equipmentCost + disposalCost + permitCost + transportCost + otherCost - discount;
  const taxAmount = (subtotal * taxRate) / 100;
  const total = subtotal + taxAmount;

  const paymentSchedule = data.paymentSchedule || [];

  const addPayment = () => {
    update({ paymentSchedule: [...paymentSchedule, { description: "", amount: 0, dueDate: "", dueEvent: "" }] });
  };
  const removePayment = (i: number) => update({ paymentSchedule: paymentSchedule.filter((_, idx) => idx !== i) });
  const updatePayment = (i: number, patch: Partial<PaymentScheduleItem>) => {
    update({ paymentSchedule: paymentSchedule.map((p, idx) => idx === i ? { ...p, ...patch } : p) });
  };

  const paidSoFar = paymentSchedule.reduce((s, p) => s + (parseFloat(String(p.amount)) || 0), 0);
  const remaining = total - paidSoFar;

  const field = (label: string, key: keyof WizardData, placeholder = "") => (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
        <input
          type="number"
          min="0"
          step="0.01"
          placeholder={placeholder}
          value={(data[key] as number) || ""}
          onChange={(e) => update({ [key]: parseFloat(e.target.value) || 0 })}
          className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Pricing & Payment</h2>
        <p className="text-gray-500 mt-1 text-sm">Set the costs, taxes, and payment schedule for this contract.</p>
      </div>

      {/* Pricing display mode toggle */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
        <p className="text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">How to show price breakdown on the contract</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => update({ pricingDisplay: "separate" })}
            className={`flex-1 py-2.5 px-3 rounded-lg border-2 text-sm font-medium transition-colors text-left ${data.pricingDisplay !== "combined" ? "border-[#1B3FA8] bg-[#1B3FA8]/5 text-[#1B3FA8]" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}
          >
            <span className="block font-semibold">Separate</span>
            <span className="text-xs opacity-70">Labor: $X — Materials: $Y</span>
          </button>
          <button
            type="button"
            onClick={() => update({ pricingDisplay: "combined" })}
            className={`flex-1 py-2.5 px-3 rounded-lg border-2 text-sm font-medium transition-colors text-left ${data.pricingDisplay === "combined" ? "border-[#F97316] bg-orange-50 text-orange-700" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}
          >
            <span className="block font-semibold">Combined</span>
            <span className="text-xs opacity-70">Labor &amp; Materials: $X+Y</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {field("Labor Cost", "laborCost")}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Materials Cost (auto-calculated from Step 5)</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
            <div className="pl-7 pr-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm font-medium text-gray-700">{materialsCost.toFixed(2)}</div>
          </div>
          {data.pricingDisplay === "combined" && (
            <p className="text-xs text-orange-600 mt-1">Will be combined with Labor on the contract: <strong>${(laborCost + materialsCost).toFixed(2)}</strong></p>
          )}
        </div>
        {field("Equipment / Tool Rental", "equipmentCost")}
        {field("Disposal / Hauling", "disposalCost")}
        {field("Permit Fees", "permitCost")}
        {field("Transport / Travel", "transportCost")}
        {field("Other Fees", "otherCost")}
        {field("Discount", "discount")}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Tax Rate (%)</label>
          <div className="relative">
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={data.taxRate || ""}
              onChange={(e) => update({ taxRate: parseFloat(e.target.value) || 0 })}
              className="w-full pr-7 pl-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Contingency (%)</label>
          <div className="relative">
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={data.contingencyPercent || ""}
              onChange={(e) => update({ contingencyPercent: parseFloat(e.target.value) || 0 })}
              className="w-full pr-7 pl-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
          </div>
        </div>
      </div>

      <div className="bg-[#0A1628] rounded-xl p-4 text-white space-y-2">
        <div className="flex justify-between text-sm"><span className="text-gray-400">Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
        <div className="flex justify-between text-sm"><span className="text-gray-400">Tax ({taxRate}%)</span><span>${taxAmount.toFixed(2)}</span></div>
        <div className="border-t border-gray-700 pt-2 flex justify-between font-bold"><span>Total Contract Value</span><span className="text-[#F97316] text-lg">${total.toFixed(2)}</span></div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-semibold text-gray-800">Payment Schedule</h3>
            <p className="text-xs text-gray-500">Define when each payment is due (deposit, progress, final).</p>
          </div>
          <button onClick={addPayment} className="flex items-center gap-1.5 bg-[#1B3FA8] text-white text-sm px-3 py-1.5 rounded-lg hover:bg-blue-800 transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add Payment
          </button>
        </div>

        {paymentSchedule.length === 0 && (
          <div className="border-2 border-dashed border-gray-200 rounded-xl py-6 text-center">
            <p className="text-gray-400 text-sm">No payment schedule defined. AI will suggest one, or add manually.</p>
          </div>
        )}

        {paymentSchedule.map((p, i) => (
          <div key={i} className="border border-gray-200 rounded-xl p-3 mb-3 grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="text-xs text-gray-500 mb-1 block">Description</label>
              <input value={p.description} onChange={(e) => updatePayment(i, { description: e.target.value })} placeholder="e.g. Deposit – 30% upon signing" className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Amount ($)</label>
              <input type="number" value={p.amount || ""} onChange={(e) => updatePayment(i, { amount: parseFloat(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="text-xs text-gray-500 mb-1 block">Due Date</label>
                <input type="date" value={p.dueDate || ""} onChange={(e) => updatePayment(i, { dueDate: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
              </div>
              <button onClick={() => removePayment(i)} className="text-red-400 hover:text-red-600 mb-1"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}

        {paymentSchedule.length > 0 && (
          <div className={`mt-2 p-3 rounded-lg text-sm font-medium flex justify-between ${Math.abs(remaining) < 0.01 ? "bg-green-50 text-green-700" : "bg-yellow-50 text-yellow-700"}`}>
            <span>Scheduled: ${paidSoFar.toFixed(2)} / Total: ${total.toFixed(2)}</span>
            <span>{Math.abs(remaining) < 0.01 ? "✓ Balanced" : `Remaining: $${remaining.toFixed(2)}`}</span>
          </div>
        )}
      </div>
    </div>
  );
}
