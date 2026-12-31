"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2, Calculator, ChevronDown } from "lucide-react";

type Customer = { id: string | null; name?: string; firstName?: string; lastName?: string | null; phone?: string; email: string | null; address?: string | null; city?: string | null; state?: string | null; zipCode?: string | null };
type Project = { id: string; name: string; address: string | null };
type LineItem = { description: string; originalQty: number; completedQty: number; unitPrice: number; total: number; notes: string };

const REASONS = [
  { value: "PARTIAL_SERVICE_COMPLETION", label: "Partial Service Completion" },
  { value: "SERVICE_CANCELLATION", label: "Service Cancellation" },
  { value: "CUSTOMER_OVERPAYMENT", label: "Customer Overpayment" },
  { value: "SCOPE_MODIFICATION", label: "Scope of Work Modification" },
  { value: "MATERIAL_ADJUSTMENT", label: "Material Adjustment" },
  { value: "DUPLICATE_PAYMENT", label: "Duplicate Payment" },
  { value: "BILLING_CORRECTION", label: "Billing Correction" },
  { value: "GOODWILL_CREDIT", label: "Goodwill Credit" },
  { value: "OTHER", label: "Other" },
];

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

export default function CreateAdjustmentPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [showCustomerList, setShowCustomerList] = useState(false);

  const [form, setForm] = useState({
    customerId: "",
    customerName: "",
    projectId: "",
    serviceName: "",
    propertyAddress: "",
    reason: "PARTIAL_SERVICE_COMPLETION",
    reasonOther: "",
    internalNotes: "",
    customerExplanation: "",
    originalContractAmount: 0,
    totalAlreadyPaid: 0,
    completedWorkAmount: 0,
    additionalMaterialsApproved: 0,
    additionalLaborApproved: 0,
    discounts: 0,
    applicableTaxes: 0,
    previousAdjustments: 0,
  });

  const [items, setItems] = useState<LineItem[]>([]);

  useEffect(() => {
    if (customerSearch.length < 2) { setCustomers([]); return; }
    fetch(`/api/admin/customers/search?q=${encodeURIComponent(customerSearch)}`)
      .then((r) => r.json())
      .then((data) => setCustomers(Array.isArray(data) ? data : []))
      .catch(() => setCustomers([]));
  }, [customerSearch]);

  useEffect(() => {
    if (!form.customerId) { setProjects([]); return; }
    fetch(`/api/admin/customers/${form.customerId}/projects`)
      .then((r) => r.json())
      .then((data) => setProjects(Array.isArray(data) ? data : []))
      .catch(() => setProjects([]));
  }, [form.customerId]);

  const revisedTotal =
    form.completedWorkAmount +
    form.additionalMaterialsApproved +
    form.additionalLaborApproved +
    form.applicableTaxes -
    form.discounts;

  const availableCredit = Math.max(0, form.totalAlreadyPaid - revisedTotal - form.previousAdjustments);
  const balance = form.totalAlreadyPaid - revisedTotal - form.previousAdjustments;

  const addItem = () =>
    setItems((p) => [...p, { description: "", originalQty: 1, completedQty: 1, unitPrice: 0, total: 0, notes: "" }]);

  const updateItem = (i: number, field: keyof LineItem, value: string | number) =>
    setItems((p) => {
      const next = [...p];
      next[i] = { ...next[i], [field]: value };
      if (field === "completedQty" || field === "unitPrice") {
        next[i].total = next[i].completedQty * next[i].unitPrice;
      }
      return next;
    });

  const removeItem = (i: number) => setItems((p) => p.filter((_, idx) => idx !== i));

  const handleSave = async (asDraft = true) => {
    if (!form.customerId) { alert("Please select a customer."); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/finance/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items }),
      });
      if (!res.ok) throw new Error(await res.text());
      const adj = await res.json();
      router.push(`/admin/accounting/credits/${adj.id}`);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Error saving adjustment");
    } finally {
      setSaving(false);
    }
  };

  const setNum = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [field]: parseFloat(e.target.value) || 0 }));

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/accounting/credits" className="text-gray-400 hover:text-gray-600">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Create Financial Adjustment</h1>
          <p className="text-sm text-gray-500">Record a service adjustment and calculate available customer credit</p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Customer & Project */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Customer & Project</h2>

          {/* Customer search */}
          <div className="relative">
            <label className="block text-sm font-medium text-gray-700 mb-1">Customer *</label>
            <input
              type="text"
              placeholder="Search by name or phone…"
              value={form.customerId ? form.customerName : customerSearch}
              onChange={(e) => {
                if (form.customerId) {
                  setForm((p) => ({ ...p, customerId: "", customerName: "" }));
                }
                setCustomerSearch(e.target.value);
                setShowCustomerList(true);
              }}
              onFocus={() => setShowCustomerList(true)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {showCustomerList && customers.length > 0 && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                {customers.map((c) => (
                  <button
                    key={c.id ?? `${c.email}-${c.phone}`}
                    type="button"
                    className="w-full text-left px-4 py-2.5 hover:bg-gray-50 text-sm"
                    onClick={async () => {
                      const displayName =
                        (c.name && c.name !== "(No name)" && c.name !== "")
                          ? c.name
                          : (`${c.firstName ?? ""} ${c.lastName ?? ""}`.trim() || c.email || c.phone || "(No name)");
                      setCustomerSearch("");
                      setShowCustomerList(false);
                      let customerId = c.id;
                      if (!customerId) {
                        // Client exists in User/AppointmentClient but not Customer — create on the fly
                        const res = await fetch("/api/admin/customers/resolve", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone }),
                        });
                        const data = await res.json();
                        customerId = data.customerId ?? null;
                      }
                      if (!customerId) return;
                      const fullAddress = [c.address, c.city, c.state, c.zipCode].filter(Boolean).join(", ");
                      setForm((p) => ({ ...p, customerId, customerName: displayName, propertyAddress: fullAddress || p.propertyAddress }));
                    }}
                  >
                    <div className="flex flex-col">
                      <span className="font-medium text-gray-900">
                        {(c.name && c.name !== "(No name)" && c.name !== "")
                          ? c.name
                          : (`${c.firstName ?? ""} ${c.lastName ?? ""}`.trim() || c.email || c.phone || "(No name)")}
                      </span>
                      <span className="text-gray-400 text-xs">{c.phone}{c.email ? ` · ${c.email}` : ""}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Project (optional)</label>
              <select
                value={form.projectId}
                onChange={(e) => setForm((p) => ({ ...p, projectId: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">None</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Service Name</label>
              <input
                type="text"
                placeholder="e.g. Flooring Installation"
                value={form.serviceName}
                onChange={(e) => setForm((p) => ({ ...p, serviceName: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Property Address</label>
              <input
                type="text"
                placeholder="Service address"
                value={form.propertyAddress}
                onChange={(e) => setForm((p) => ({ ...p, propertyAddress: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </section>

        {/* Adjustment Reason */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Adjustment Reason</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
              <select
                value={form.reason}
                onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            {form.reason === "OTHER" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Specify reason *</label>
                <input
                  type="text"
                  value={form.reasonOther}
                  onChange={(e) => setForm((p) => ({ ...p, reasonOther: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Internal Notes</label>
            <textarea
              rows={2}
              value={form.internalNotes}
              onChange={(e) => setForm((p) => ({ ...p, internalNotes: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="Notes visible to admin only…"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Customer-Facing Explanation</label>
            <textarea
              rows={3}
              value={form.customerExplanation}
              onChange={(e) => setForm((p) => ({ ...p, customerExplanation: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="Explanation shown to customer on the decision page…"
            />
          </div>
        </section>

        {/* Financial Details */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Financial Details</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { label: "Original Contract Amount", field: "originalContractAmount" },
              { label: "Total Already Paid", field: "totalAlreadyPaid" },
              { label: "Completed Work Amount", field: "completedWorkAmount" },
              { label: "Additional Materials (approved)", field: "additionalMaterialsApproved" },
              { label: "Additional Labor (approved)", field: "additionalLaborApproved" },
              { label: "Discounts", field: "discounts" },
              { label: "Applicable Taxes", field: "applicableTaxes" },
              { label: "Previous Adjustments / Refunds", field: "previousAdjustments" },
            ].map(({ label, field }) => (
              <div key={field}>
                <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={(form as unknown as Record<string, number>)[field]}
                    onChange={setNum(field as keyof typeof form)}
                    className="w-full pl-6 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Calculation Summary */}
          <div className="mt-4 bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Revised Invoice Total</span>
              <span className="font-medium">{fmt(revisedTotal)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Total Paid</span>
              <span className="font-medium">{fmt(form.totalAlreadyPaid)}</span>
            </div>
            <div className="border-t border-gray-200 pt-2 flex justify-between">
              <span className="font-semibold text-gray-900">
                {balance >= 0 ? "Available Customer Credit" : "Balance Due from Customer"}
              </span>
              <span className={`font-bold text-lg ${balance >= 0 ? "text-green-600" : "text-red-600"}`}>
                {fmt(Math.abs(balance))}
              </span>
            </div>
          </div>
        </section>

        {/* Line Items */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Work Items (optional)</h2>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-800"
            >
              <Plus size={15} /> Add Item
            </button>
          </div>
          {items.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No line items — click &ldquo;Add Item&rdquo; to detail the work</p>
          ) : (
            <div className="space-y-3">
              {items.map((item, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-start">
                  <div className="col-span-4">
                    <input
                      type="text"
                      placeholder="Description"
                      value={item.description}
                      onChange={(e) => updateItem(i, "description", e.target.value)}
                      className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number" min="0" step="0.01" placeholder="Orig. Qty"
                      value={item.originalQty}
                      onChange={(e) => updateItem(i, "originalQty", parseFloat(e.target.value) || 0)}
                      className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number" min="0" step="0.01" placeholder="Done Qty"
                      value={item.completedQty}
                      onChange={(e) => updateItem(i, "completedQty", parseFloat(e.target.value) || 0)}
                      className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number" min="0" step="0.01" placeholder="Unit $"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(i, "unitPrice", parseFloat(e.target.value) || 0)}
                      className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-1 py-1.5 text-sm font-medium text-right text-gray-700">
                    {fmt(item.total)}
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button type="button" onClick={() => removeItem(i)} className="text-red-400 hover:text-red-600 p-1">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <Link href="/admin/accounting/credits" className="text-sm text-gray-500 hover:text-gray-700">
            Cancel
          </Link>
          <div className="flex gap-3">
            <button
              type="button"
              disabled={saving || !form.customerId}
              onClick={() => handleSave(true)}
              className="px-4 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Save as Draft
            </button>
            <button
              type="button"
              disabled={saving || !form.customerId}
              onClick={() => handleSave(false)}
              className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
            >
              <Calculator size={15} />
              {saving ? "Saving…" : "Create Adjustment"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
