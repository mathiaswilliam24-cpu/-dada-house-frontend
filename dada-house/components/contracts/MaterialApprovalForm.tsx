"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const UNITS = ["Each", "Sq Ft", "Lin Ft", "Box", "Bag", "Sheet", "Roll", "Gallon", "Set"];

type ItemDraft = {
  id: string;
  productName: string;
  brand: string;
  model: string;
  sku: string;
  color: string;
  dimensions: string;
  thickness: string;
  imageUrl: string;
  installLocation: string;
  quantity: string;
  unit: string;
};

function newItem(): ItemDraft {
  return {
    id: Math.random().toString(36).slice(2),
    productName: "",
    brand: "",
    model: "",
    sku: "",
    color: "",
    dimensions: "",
    thickness: "",
    imageUrl: "",
    installLocation: "",
    quantity: "1",
    unit: "Each",
  };
}

type Props = {
  contractId: string;
  contractNumber: string;
  projectName: string;
  customerEmail: string | null;
};

export default function MaterialApprovalForm({ contractId, contractNumber, projectName, customerEmail }: Props) {
  const router = useRouter();
  const [items, setItems] = useState<ItemDraft[]>([newItem()]);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  function update(id: string, field: keyof ItemDraft, value: string) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  }

  async function handleSubmit(andSend: boolean) {
    const valid = items.filter((it) => it.productName.trim());
    if (valid.length === 0) { setError("Add at least one material item."); return; }
    setError("");
    andSend ? setSending(true) : setSaving(true);

    try {
      // Create approval
      const res = await fetch(`/api/admin/contracts/${contractId}/material-approvals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: valid.map((it) => ({
            productName: it.productName,
            brand:    it.brand    || null,
            model:    it.model    || null,
            sku:      it.sku      || null,
            color:    it.color    || null,
            dimensions: it.dimensions || null,
            thickness:  it.thickness  || null,
            imageUrl:   it.imageUrl   || null,
            installLocation: it.installLocation || null,
            quantity: parseFloat(it.quantity) || 1,
            unit: it.unit,
          })),
        }),
      });
      if (!res.ok) { setError("Failed to create approval."); return; }
      const { approval } = await res.json();

      if (andSend) {
        const sendRes = await fetch(`/api/admin/material-approvals/${approval.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "send" }),
        });
        if (!sendRes.ok) { setError("Created but failed to send email."); }
      }

      router.push(`/admin/contracts/${contractId}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-[#0A1628] text-white rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div className="text-xs text-blue-300 font-mono uppercase tracking-wider">Material Approval For</div>
          <div className="font-bold text-lg">{contractNumber}</div>
          <div className="text-sm text-blue-200">{projectName}</div>
        </div>
        {customerEmail && <div className="text-sm text-blue-300">📧 {customerEmail}</div>}
      </div>

      {/* Items */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-gray-900">Materials for Customer Approval</h2>
          <button
            type="button"
            onClick={() => setItems((prev) => [...prev, newItem()])}
            className="text-sm text-[#1B3FA8] font-medium hover:underline"
          >
            + Add Material
          </button>
        </div>

        <div className="space-y-6">
          {items.map((item, idx) => (
            <div key={item.id} className="border border-gray-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Material {idx + 1}
                </span>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))}
                    className="text-red-500 text-xs hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>

              {/* Row 1: Product name + brand */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Product Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={item.productName}
                    onChange={(e) => update(item.id, "productName", e.target.value)}
                    placeholder="e.g. Luxury Vinyl Plank Flooring"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Brand</label>
                  <input
                    type="text"
                    value={item.brand}
                    onChange={(e) => update(item.id, "brand", e.target.value)}
                    placeholder="e.g. LifeProof, Shaw, Armstrong"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
              </div>

              {/* Row 2: Model + SKU + Color */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Model / Style</label>
                  <input
                    type="text"
                    value={item.model}
                    onChange={(e) => update(item.id, "model", e.target.value)}
                    placeholder="Model name or number"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">SKU / Item #</label>
                  <input
                    type="text"
                    value={item.sku}
                    onChange={(e) => update(item.id, "sku", e.target.value)}
                    placeholder="SKU or catalog number"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Color / Finish</label>
                  <input
                    type="text"
                    value={item.color}
                    onChange={(e) => update(item.id, "color", e.target.value)}
                    placeholder="e.g. Dark Oak, Griege"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
              </div>

              {/* Row 3: Dimensions + Thickness + Qty + Unit */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Dimensions</label>
                  <input
                    type="text"
                    value={item.dimensions}
                    onChange={(e) => update(item.id, "dimensions", e.target.value)}
                    placeholder='e.g. 7"×48"'
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Thickness</label>
                  <input
                    type="text"
                    value={item.thickness}
                    onChange={(e) => update(item.id, "thickness", e.target.value)}
                    placeholder='e.g. 12 mil, 5/8"'
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Quantity</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.quantity}
                    onChange={(e) => update(item.id, "quantity", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Unit</label>
                  <select
                    value={item.unit}
                    onChange={(e) => update(item.id, "unit", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  >
                    {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>

              {/* Row 4: Install location + Image URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Install Location</label>
                  <input
                    type="text"
                    value={item.installLocation}
                    onChange={(e) => update(item.id, "installLocation", e.target.value)}
                    placeholder="e.g. Master Bedroom, Kitchen"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Product Image URL</label>
                  <input
                    type="url"
                    value={item.imageUrl}
                    onChange={(e) => update(item.id, "imageUrl", e.target.value)}
                    placeholder="https://…"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
              </div>

              {/* Preview image if URL set */}
              {item.imageUrl && (
                <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-20 h-20 object-cover rounded-lg border border-gray-200 shrink-0"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                  />
                  <div className="text-xs text-gray-500">
                    <p className="font-medium text-gray-700">{item.productName || "Product preview"}</p>
                    {item.brand && <p>{item.brand}{item.model ? ` · ${item.model}` : ""}</p>}
                    {item.color && <p>Color: {item.color}</p>}
                    {item.dimensions && <p>Size: {item.dimensions}{item.thickness ? ` · ${item.thickness}` : ""}</p>}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 pb-8">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => handleSubmit(false)}
          disabled={saving || sending}
          className="px-6 py-2.5 border border-[#1B3FA8] text-[#1B3FA8] rounded-lg text-sm font-semibold hover:bg-blue-50 disabled:opacity-60 transition-colors"
        >
          {saving ? "Saving…" : "Save Draft"}
        </button>
        <button
          type="button"
          onClick={() => handleSubmit(true)}
          disabled={saving || sending || !customerEmail}
          className="flex-1 sm:flex-initial px-6 py-2.5 bg-[#1B3FA8] text-white rounded-lg text-sm font-semibold hover:bg-[#1535A0] disabled:opacity-60 transition-colors"
          title={!customerEmail ? "No customer email on file" : undefined}
        >
          {sending ? "Sending…" : "Save & Send to Customer"}
        </button>
      </div>
      {!customerEmail && (
        <p className="text-xs text-amber-600">No customer email on file — save as draft and send manually.</p>
      )}
    </div>
  );
}
