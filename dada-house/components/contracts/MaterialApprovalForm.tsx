"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const UNITS = ["Each", "Sq Ft", "Lin Ft", "Box", "Bag", "Sheet", "Roll", "Gallon", "Set"];

type OptionDraft = {
  id: string;
  productName: string;
  brand: string;
  model: string;
  sku: string;
  color: string;
  dimensions: string;
  thickness: string;
  imageUrl: string;
  unitPrice: string;
  notes: string;
};

type ItemDraft = {
  id: string;
  installLocation: string;
  quantity: string;
  unit: string;
  options: OptionDraft[];
};

function newOption(): OptionDraft {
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
    unitPrice: "",
    notes: "",
  };
}

function newItem(): ItemDraft {
  return {
    id: Math.random().toString(36).slice(2),
    installLocation: "",
    quantity: "1",
    unit: "Sq Ft",
    options: [newOption()],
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

  function updateItem(itemId: string, field: keyof Omit<ItemDraft, "options">, value: string) {
    setItems((prev) => prev.map((it) => (it.id === itemId ? { ...it, [field]: value } : it)));
  }

  function addOption(itemId: string) {
    setItems((prev) =>
      prev.map((it) => it.id === itemId ? { ...it, options: [...it.options, newOption()] } : it)
    );
  }

  function removeOption(itemId: string, optId: string) {
    setItems((prev) =>
      prev.map((it) =>
        it.id === itemId
          ? { ...it, options: it.options.filter((o) => o.id !== optId) }
          : it
      )
    );
  }

  function updateOption(itemId: string, optId: string, field: keyof OptionDraft, value: string) {
    setItems((prev) =>
      prev.map((it) =>
        it.id === itemId
          ? {
              ...it,
              options: it.options.map((o) => (o.id === optId ? { ...o, [field]: value } : o)),
            }
          : it
      )
    );
  }

  async function handleSubmit(andSend: boolean) {
    const valid = items.filter((it) => it.options.some((o) => o.productName.trim()));
    if (valid.length === 0) { setError("Add at least one material option."); return; }
    setError("");
    andSend ? setSending(true) : setSaving(true);

    try {
      const res = await fetch(`/api/admin/contracts/${contractId}/material-approvals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: valid.map((it) => ({
            // Use first option's name as legacy productName field
            productName: it.options[0]?.productName ?? "Material",
            installLocation: it.installLocation || null,
            quantity: parseFloat(it.quantity) || 1,
            unit: it.unit,
            options: it.options
              .filter((o) => o.productName.trim())
              .map((o) => ({
                id: o.id,
                productName: o.productName,
                brand:      o.brand      || null,
                model:      o.model      || null,
                sku:        o.sku        || null,
                color:      o.color      || null,
                dimensions: o.dimensions || null,
                thickness:  o.thickness  || null,
                imageUrl:   o.imageUrl   || null,
                unitPrice:  o.unitPrice ? parseFloat(o.unitPrice) : null,
                notes:      o.notes      || null,
              })),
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

      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-800">
        <strong>Tip:</strong> For each material position, you can propose multiple options. The customer will choose one per position.
      </div>

      {/* Items */}
      <div className="space-y-6">
        {items.map((item, itemIdx) => (
          <div key={item.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {/* Item header */}
            <div className="bg-gray-50 border-b border-gray-200 px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-700">
                Position {itemIdx + 1}
                {item.installLocation && <span className="ml-2 text-gray-400 font-normal">— {item.installLocation}</span>}
              </span>
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))}
                  className="text-red-500 text-xs hover:underline"
                >
                  Remove position
                </button>
              )}
            </div>

            <div className="p-5 space-y-5">
              {/* Position-level fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Install Location</label>
                  <input
                    type="text"
                    value={item.installLocation}
                    onChange={(e) => updateItem(item.id, "installLocation", e.target.value)}
                    placeholder="e.g. Master Bedroom"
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
                    onChange={(e) => updateItem(item.id, "quantity", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Unit</label>
                  <select
                    value={item.unit}
                    onChange={(e) => updateItem(item.id, "unit", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                  >
                    {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>

              {/* Options */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Options ({item.options.length}) — customer picks one
                  </p>
                  <button
                    type="button"
                    onClick={() => addOption(item.id)}
                    className="text-xs text-[#1B3FA8] font-medium hover:underline"
                  >
                    + Add Option
                  </button>
                </div>

                <div className="space-y-4">
                  {item.options.map((opt, optIdx) => (
                    <div key={opt.id} className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#1B3FA8] uppercase tracking-wider">
                          Option {String.fromCharCode(65 + optIdx)}
                        </span>
                        {item.options.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeOption(item.id, opt.id)}
                            className="text-red-400 text-xs hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      {/* Product name + brand */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Product Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={opt.productName}
                            onChange={(e) => updateOption(item.id, opt.id, "productName", e.target.value)}
                            placeholder="e.g. Luxury Vinyl Plank"
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Brand</label>
                          <input
                            type="text"
                            value={opt.brand}
                            onChange={(e) => updateOption(item.id, opt.id, "brand", e.target.value)}
                            placeholder="e.g. LifeProof, Shaw"
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8] bg-white"
                          />
                        </div>
                      </div>

                      {/* Model + Color + Price */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Model / Style</label>
                          <input
                            type="text"
                            value={opt.model}
                            onChange={(e) => updateOption(item.id, opt.id, "model", e.target.value)}
                            placeholder="Model #"
                            className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Color / Finish</label>
                          <input
                            type="text"
                            value={opt.color}
                            onChange={(e) => updateOption(item.id, opt.id, "color", e.target.value)}
                            placeholder="e.g. Dark Oak"
                            className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Dimensions</label>
                          <input
                            type="text"
                            value={opt.dimensions}
                            onChange={(e) => updateOption(item.id, opt.id, "dimensions", e.target.value)}
                            placeholder='7"×48"'
                            className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Unit Price ($)</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={opt.unitPrice}
                            onChange={(e) => updateOption(item.id, opt.id, "unitPrice", e.target.value)}
                            placeholder="0.00"
                            className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8] bg-white"
                          />
                        </div>
                      </div>

                      {/* Image URL + Notes */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Product Image URL</label>
                          <input
                            type="url"
                            value={opt.imageUrl}
                            onChange={(e) => updateOption(item.id, opt.id, "imageUrl", e.target.value)}
                            placeholder="https://…"
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Notes for Customer</label>
                          <input
                            type="text"
                            value={opt.notes}
                            onChange={(e) => updateOption(item.id, opt.id, "notes", e.target.value)}
                            placeholder="e.g. Best value, eco-friendly…"
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8] bg-white"
                          />
                        </div>
                      </div>

                      {/* Image preview */}
                      {opt.imageUrl && (
                        <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-gray-200">
                          <img
                            src={opt.imageUrl}
                            alt={opt.productName}
                            className="w-16 h-16 object-cover rounded-lg border border-gray-200 shrink-0"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                          />
                          <div className="text-xs text-gray-500">
                            <p className="font-medium text-gray-700">{opt.productName || "Preview"}</p>
                            {opt.brand && <p>{opt.brand}{opt.model ? ` · ${opt.model}` : ""}</p>}
                            {opt.color && <p>Color: {opt.color}</p>}
                            {opt.unitPrice && <p className="text-[#1B3FA8] font-semibold">${parseFloat(opt.unitPrice).toFixed(2)}/unit</p>}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add position */}
      <button
        type="button"
        onClick={() => setItems((prev) => [...prev, newItem()])}
        className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-sm font-medium text-gray-500 hover:border-[#1B3FA8] hover:text-[#1B3FA8] transition-colors"
      >
        + Add Another Material Position
      </button>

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
