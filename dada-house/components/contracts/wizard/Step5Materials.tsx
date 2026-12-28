"use client";
import type { WizardData, MaterialData } from "../ContractWizard";
import { Plus, Trash2, Image, Upload, X } from "lucide-react";
import { useUploadThing } from "@/lib/uploadthing-components";
import { useState } from "react";

type Props = { data: WizardData; update: (patch: Partial<WizardData>) => void };

const UNITS = ["Each", "Sq Ft", "Linear Ft", "Gallon", "Box", "Bundle", "Bag", "Ton", "Yard", "Sheet", "Roll", "Kit", "Set", "Hour"];

function MaterialPhotoUpload({ imageUrl, onUpload }: { imageUrl?: string; onUpload: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const { startUpload } = useUploadThing("contractMaterialPhoto", {
    onUploadBegin: () => setUploading(true),
    onClientUploadComplete: (res) => {
      setUploading(false);
      if (res?.[0]?.url) onUpload(res[0].url);
    },
    onUploadError: () => setUploading(false),
  });

  if (imageUrl) {
    return (
      <div className="relative inline-block">
        <img src={imageUrl} alt="Product" className="w-20 h-20 object-cover rounded-lg border border-gray-200" />
        <button
          type="button"
          onClick={() => onUpload("")}
          className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center hover:bg-red-600"
        >
          <X className="w-3 h-3" />
        </button>
      </div>
    );
  }

  return (
    <label className={`flex flex-col items-center justify-center w-20 h-20 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${uploading ? "border-blue-300 bg-blue-50" : "border-gray-300 hover:border-[#1B3FA8] hover:bg-blue-50"}`}>
      <input
        type="file"
        accept="image/*"
        className="hidden"
        disabled={uploading}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setUploading(true);
          await startUpload([file]);
        }}
      />
      {uploading ? (
        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      ) : (
        <>
          <Image className="w-5 h-5 text-gray-400 mb-1" />
          <span className="text-xs text-gray-400 text-center leading-tight">Photo</span>
        </>
      )}
    </label>
  );
}

export function Step5Materials({ data, update }: Props) {
  const materials = data.materials || [];

  const add = () => {
    update({
      materials: [...materials, { name: "", manufacturer: "", brand: "", model: "", sku: "", color: "", quantity: 1, unit: "Each", unitPrice: 0, totalPrice: 0, imageUrl: "", notes: "" }],
    });
  };

  const remove = (i: number) => update({ materials: materials.filter((_, idx) => idx !== i) });

  const updateMat = (i: number, patch: Partial<MaterialData>) => {
    const updated = materials.map((m, idx) => {
      if (idx !== i) return m;
      const merged = { ...m, ...patch };
      if (patch.quantity !== undefined || patch.unitPrice !== undefined) {
        merged.totalPrice = parseFloat(((merged.quantity || 0) * (merged.unitPrice || 0)).toFixed(2));
      }
      return merged;
    });
    update({ materials: updated });
  };

  const totalMaterials = materials.reduce((s, m) => s + (m.totalPrice || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Materials & Products</h2>
          <p className="text-gray-500 mt-1 text-sm">List all materials, products, and supplies for this project.</p>
        </div>
        <button onClick={add} className="flex items-center gap-1.5 bg-[#1B3FA8] text-white text-sm px-3 py-1.5 rounded-lg hover:bg-blue-800 transition-colors">
          <Plus className="w-3.5 h-3.5" /> Add Material
        </button>
      </div>

      {materials.length === 0 && (
        <div className="border-2 border-dashed border-gray-200 rounded-xl py-10 text-center">
          <p className="text-gray-400 text-sm">No materials added yet.</p>
          <p className="text-gray-400 text-xs mt-1">Materials are optional — you can add them here or directly in the AI-generated contract.</p>
        </div>
      )}

      {materials.map((m, i) => (
        <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Material {i + 1}</span>
            <button onClick={() => remove(i)} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
          </div>

          {/* Photo + Name row */}
          <div className="flex gap-3 items-start">
            <div className="shrink-0">
              <label className="text-xs text-gray-500 mb-1 block">Photo</label>
              <MaterialPhotoUpload
                imageUrl={m.imageUrl}
                onUpload={(url) => updateMat(i, { imageUrl: url })}
              />
            </div>
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="md:col-span-2">
                <label className="text-xs text-gray-500 mb-1 block">Material Name *</label>
                <input value={m.name} onChange={(e) => updateMat(i, { name: e.target.value })} placeholder="e.g. 12x24 Porcelain Tile" className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Color / Finish</label>
                <input value={m.color || ""} onChange={(e) => updateMat(i, { color: e.target.value })} placeholder="e.g. Marble White" className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Dimensions</label>
                <input value={m.dimensions || ""} onChange={(e) => updateMat(i, { dimensions: e.target.value })} placeholder="e.g. 6x48 in" className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Manufacturer</label>
              <input value={m.manufacturer || ""} onChange={(e) => updateMat(i, { manufacturer: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Brand / Model</label>
              <input value={m.brand || ""} onChange={(e) => updateMat(i, { brand: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">SKU / Part #</label>
              <input value={m.sku || ""} onChange={(e) => updateMat(i, { sku: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Thickness</label>
              <input value={m.thickness || ""} onChange={(e) => updateMat(i, { thickness: e.target.value })} placeholder="e.g. 4.4mm" className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            </div>
          </div>

          <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Quantity</label>
              <input type="number" min="0" step="0.1" value={m.quantity || ""} onChange={(e) => updateMat(i, { quantity: parseFloat(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Unit</label>
              <select value={m.unit || "Each"} onChange={(e) => updateMat(i, { unit: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]">
                {UNITS.map((u) => <option key={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Unit Price ($)</label>
              <input type="number" min="0" step="0.01" value={m.unitPrice || ""} onChange={(e) => updateMat(i, { unitPrice: parseFloat(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Total</label>
              <div className="px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-sm font-semibold text-gray-800">${(m.totalPrice || 0).toFixed(2)}</div>
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Notes</label>
            <input value={m.notes || ""} onChange={(e) => updateMat(i, { notes: e.target.value })} placeholder="Special handling, storage requirements, substitution notes..." className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
          </div>
        </div>
      ))}

      {materials.length > 0 && (
        <div className="bg-orange-50 rounded-lg p-3 flex justify-between items-center">
          <span className="text-sm font-medium text-orange-800">Total Materials Cost</span>
          <span className="text-lg font-bold text-orange-700">${totalMaterials.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
}
