"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Camera, AlertTriangle, CheckCircle } from "lucide-react";
import { useUploadThing } from "@/lib/uploadthing-components";

const PROPERTY_AREAS = ["Living Room", "Kitchen", "Master Bedroom", "Bedroom 2", "Bedroom 3", "Bedroom 4", "Bathroom", "Master Bathroom", "Hallway", "Stairs", "Garage", "Exterior", "Dining Room", "Office", "Basement", "Other"];
const DAMAGE_TYPES = ["Water Damage", "Stain", "Crack", "Scratch", "Chip", "Dent", "Missing Piece", "Mold", "Discoloration", "Hole", "Burn Mark", "Rust", "Other"];
const SEVERITIES = [{ value: "MINOR", label: "Minor", color: "text-yellow-600 bg-yellow-50" }, { value: "MODERATE", label: "Moderate", color: "text-orange-600 bg-orange-50" }, { value: "SEVERE", label: "Severe", color: "text-red-600 bg-red-50" }];

type ConditionItem = {
  propertyArea: string;
  roomName: string;
  damageType: string;
  description: string;
  severity: string;
  photos: string[];
  notes: string;
};

function PhotoRow({ photos, onAdd, onRemove }: { photos: string[]; onAdd: (url: string) => void; onRemove: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const { startUpload } = useUploadThing("contractMaterialPhoto", {
    onUploadBegin: () => setUploading(true),
    onClientUploadComplete: (res) => { setUploading(false); if (res?.[0]?.url) onAdd(res[0].url); },
    onUploadError: () => setUploading(false),
  });

  return (
    <div className="flex gap-2 flex-wrap items-center">
      {photos.map((url) => (
        <div key={url} className="relative group">
          <img src={url} alt="" className="w-16 h-16 object-cover rounded-lg border border-gray-200" />
          <button type="button" onClick={() => onRemove(url)} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 text-xs items-center justify-center hidden group-hover:flex">×</button>
        </div>
      ))}
      <label className={`flex flex-col items-center justify-center w-16 h-16 border-2 border-dashed rounded-lg cursor-pointer ${uploading ? "border-blue-300 bg-blue-50" : "border-gray-300 hover:border-[#1B3FA8]"}`}>
        <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={async (e) => { const f = e.target.files?.[0]; if (f) await startUpload([f]); }} />
        {uploading ? <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" /> : <Camera className="w-5 h-5 text-gray-400" />}
      </label>
    </div>
  );
}

export function ExistingConditionsForm({ contractId, contractAddress }: { contractId: string; contractAddress?: string }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [propertyAddress, setPropertyAddress] = useState(contractAddress ?? "");
  const [items, setItems] = useState<ConditionItem[]>([]);
  const [saved, setSaved] = useState(false);

  const addItem = () => setItems((prev) => [...prev, { propertyArea: "", roomName: "", damageType: "", description: "", severity: "MINOR", photos: [], notes: "" }]);
  const removeItem = (i: number) => setItems((prev) => prev.filter((_, idx) => idx !== i));
  const updateItem = (i: number, patch: Partial<ConditionItem>) => setItems((prev) => prev.map((item, idx) => idx === i ? { ...item, ...patch } : item));

  const handleSave = async () => {
    if (items.length === 0) return alert("Add at least one condition item.");
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/contracts/${contractId}/conditions-reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyAddress, items }),
      });
      if (!res.ok) throw new Error(await res.text());
      setSaved(true);
      router.push(`/admin/contracts/${contractId}`);
      router.refresh();
    } catch (err) {
      alert("Error saving report: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  if (saved) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <CheckCircle className="w-12 h-12 text-green-500" />
        <p className="text-lg font-semibold text-gray-800">Report Saved</p>
        <p className="text-gray-500 text-sm">Redirecting to contract...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Property address */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Property Address</label>
        <input value={propertyAddress} onChange={(e) => setPropertyAddress(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" placeholder="123 Main St, Houston, TX 77001" />
      </div>

      {/* Warning banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-amber-800">Document All Pre-Existing Conditions</p>
          <p className="text-sm text-amber-700 mt-1">Photograph and describe every existing damage before work begins. This report protects DADA HOUSE and the customer from disputes about pre-existing conditions.</p>
        </div>
      </div>

      {/* Items */}
      {items.map((item, i) => (
        <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-700">Condition {i + 1}</span>
            <button type="button" onClick={() => removeItem(i)} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Property Area</label>
              <select value={item.propertyArea} onChange={(e) => updateItem(i, { propertyArea: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]">
                <option value="">Select area</option>
                {PROPERTY_AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Room / Location Detail</label>
              <input value={item.roomName} onChange={(e) => updateItem(i, { roomName: e.target.value })} placeholder="e.g. Near north wall" className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Damage Type *</label>
              <select value={item.damageType} onChange={(e) => updateItem(i, { damageType: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]">
                <option value="">Select type</option>
                {DAMAGE_TYPES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Severity</label>
              <div className="flex gap-1.5 mt-1">
                {SEVERITIES.map((s) => (
                  <button key={s.value} type="button" onClick={() => updateItem(i, { severity: s.value })} className={`flex-1 py-1 text-xs font-medium rounded-md transition-colors ${item.severity === s.value ? s.color + " ring-1 ring-current" : "text-gray-500 bg-gray-100 hover:bg-gray-200"}`}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Description *</label>
            <textarea value={item.description} onChange={(e) => updateItem(i, { description: e.target.value })} rows={2} placeholder="Describe the existing condition in detail..." className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8] resize-none" />
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1.5 block">Photos (required when possible)</label>
            <PhotoRow
              photos={item.photos}
              onAdd={(url) => updateItem(i, { photos: [...item.photos, url] })}
              onRemove={(url) => updateItem(i, { photos: item.photos.filter((p) => p !== url) })}
            />
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Internal Notes</label>
            <input value={item.notes} onChange={(e) => updateItem(i, { notes: e.target.value })} placeholder="Any additional notes..." className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
          </div>
        </div>
      ))}

      {items.length === 0 && (
        <div className="border-2 border-dashed border-gray-200 rounded-xl py-10 text-center">
          <p className="text-gray-400 text-sm">No conditions documented yet.</p>
          <p className="text-gray-400 text-xs mt-1">If the property is in perfect condition, add one item with "No pre-existing damage observed".</p>
        </div>
      )}

      <div className="flex gap-3">
        <button type="button" onClick={addItem} className="flex items-center gap-1.5 px-4 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50 transition-colors">
          <Plus className="w-4 h-4" /> Add Condition
        </button>
        <button type="button" onClick={handleSave} disabled={saving || items.length === 0} className="flex-1 py-2 bg-[#1B3FA8] text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors">
          {saving ? "Saving..." : "Save Report"}
        </button>
      </div>
    </div>
  );
}
