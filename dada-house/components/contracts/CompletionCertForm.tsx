"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, CheckCircle, Camera, ClipboardList } from "lucide-react";
import { useUploadThing } from "@/lib/uploadthing-components";

type PunchItem = { description: string; location: string; deadline: string; notes: string };

function PhotoStrip({ label, photos, onAdd, onRemove }: { label: string; photos: string[]; onAdd: (url: string) => void; onRemove: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const { startUpload } = useUploadThing("contractMaterialPhoto", {
    onUploadBegin: () => setUploading(true),
    onClientUploadComplete: (res) => { setUploading(false); if (res?.[0]?.url) onAdd(res[0].url); },
    onUploadError: () => setUploading(false),
  });

  return (
    <div>
      <label className="text-xs text-gray-500 mb-1.5 block">{label}</label>
      <div className="flex gap-2 flex-wrap items-center">
        {photos.map((url) => (
          <div key={url} className="relative group">
            <img src={url} alt="" className="w-20 h-20 object-cover rounded-lg border border-gray-200" />
            <button type="button" onClick={() => onRemove(url)} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 text-xs items-center justify-center hidden group-hover:flex">×</button>
          </div>
        ))}
        <label className={`flex flex-col items-center justify-center w-20 h-20 border-2 border-dashed rounded-lg cursor-pointer ${uploading ? "border-blue-300 bg-blue-50" : "border-gray-300 hover:border-[#1B3FA8]"}`}>
          <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={async (e) => { const f = e.target.files?.[0]; if (f) await startUpload([f]); }} />
          {uploading ? <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" /> : <><Camera className="w-5 h-5 text-gray-400 mb-1" /><span className="text-xs text-gray-400">Add</span></>}
        </label>
      </div>
    </div>
  );
}

export function CompletionCertForm({ contractId, contractTotal, scopeOfWork }: { contractId: string; contractTotal?: number; scopeOfWork?: string }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [completedWork, setCompletedWork] = useState<string[]>(scopeOfWork ? [scopeOfWork] : [""]);
  const [installedMaterials, setInstalledMaterials] = useState<string[]>([""]);
  const [beforePhotos, setBeforePhotos] = useState<string[]>([]);
  const [afterPhotos, setAfterPhotos] = useState<string[]>([]);
  const [technicianNotes, setTechnicianNotes] = useState("");
  const [finalAmount, setFinalAmount] = useState(contractTotal?.toFixed(2) ?? "");
  const [punchItems, setPunchItems] = useState<PunchItem[]>([]);

  const addPunch = () => setPunchItems((p) => [...p, { description: "", location: "", deadline: "", notes: "" }]);
  const removePunch = (i: number) => setPunchItems((p) => p.filter((_, idx) => idx !== i));
  const updatePunch = (i: number, key: keyof PunchItem, val: string) => setPunchItems((p) => p.map((item, idx) => idx === i ? { ...item, [key]: val } : item));

  const updateLine = (arr: string[], setArr: (v: string[]) => void, i: number, val: string) => setArr(arr.map((x, idx) => idx === i ? val : x));
  const addLine = (arr: string[], setArr: (v: string[]) => void) => setArr([...arr, ""]);
  const removeLine = (arr: string[], setArr: (v: string[]) => void, i: number) => setArr(arr.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    const workItems = completedWork.filter(Boolean);
    if (workItems.length === 0) return alert("Add at least one completed work item.");
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/contracts/${contractId}/completion-certs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          completedWork: workItems,
          installedMaterials: installedMaterials.filter(Boolean),
          beforePhotos,
          afterPhotos,
          technicianNotes: technicianNotes || null,
          finalContractAmount: parseFloat(finalAmount) || contractTotal || 0,
          punchListItems: punchItems.filter((p) => p.description.trim()),
        }),
      });
      if (res.status === 409) {
        const data = await res.json();
        router.push(`/admin/contracts/${contractId}`);
        router.refresh();
        return;
      }
      if (!res.ok) throw new Error(await res.text());
      setSaved(true);
      router.push(`/admin/contracts/${contractId}`);
      router.refresh();
    } catch (err) {
      alert("Error saving certificate: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  if (saved) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <CheckCircle className="w-12 h-12 text-green-500" />
        <p className="text-lg font-semibold text-gray-800">Certificate Saved</p>
        <p className="text-gray-500 text-sm">Redirecting to contract...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">

      {/* Completed Work */}
      <div className="border border-gray-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <CheckCircle className="w-4 h-4 text-green-600" />
          <h3 className="font-semibold text-gray-800 text-sm">Completed Work</h3>
        </div>
        {completedWork.map((line, i) => (
          <div key={i} className="flex gap-2">
            <input value={line} onChange={(e) => updateLine(completedWork, setCompletedWork, i, e.target.value)} placeholder={`Completed item ${i + 1}`} className="flex-1 px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            {completedWork.length > 1 && <button type="button" onClick={() => removeLine(completedWork, setCompletedWork, i)} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>}
          </div>
        ))}
        <button type="button" onClick={() => addLine(completedWork, setCompletedWork)} className="text-xs text-[#1B3FA8] hover:underline flex items-center gap-1"><Plus className="w-3 h-3" /> Add item</button>
      </div>

      {/* Installed Materials */}
      <div className="border border-gray-200 rounded-xl p-4 space-y-3">
        <h3 className="font-semibold text-gray-800 text-sm">Installed Materials</h3>
        {installedMaterials.map((line, i) => (
          <div key={i} className="flex gap-2">
            <input value={line} onChange={(e) => updateLine(installedMaterials, setInstalledMaterials, i, e.target.value)} placeholder={`Material ${i + 1} — e.g. TrafficMaster Birchwood Meadows LVP (412 sq ft)`} className="flex-1 px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            {installedMaterials.length > 1 && <button type="button" onClick={() => removeLine(installedMaterials, setInstalledMaterials, i)} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>}
          </div>
        ))}
        <button type="button" onClick={() => addLine(installedMaterials, setInstalledMaterials)} className="text-xs text-[#1B3FA8] hover:underline flex items-center gap-1"><Plus className="w-3 h-3" /> Add material</button>
      </div>

      {/* Photos */}
      <div className="border border-gray-200 rounded-xl p-4 space-y-4">
        <h3 className="font-semibold text-gray-800 text-sm">Before / After Photos</h3>
        <PhotoStrip label="Before Photos" photos={beforePhotos} onAdd={(url) => setBeforePhotos((p) => [...p, url])} onRemove={(url) => setBeforePhotos((p) => p.filter((x) => x !== url))} />
        <PhotoStrip label="After Photos" photos={afterPhotos} onAdd={(url) => setAfterPhotos((p) => [...p, url])} onRemove={(url) => setAfterPhotos((p) => p.filter((x) => x !== url))} />
      </div>

      {/* Punch list */}
      <div className="border border-gray-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-orange-500" />
            <h3 className="font-semibold text-gray-800 text-sm">Punch List (Remaining Items)</h3>
          </div>
          <span className="text-xs text-gray-400">Optional — items not yet completed</span>
        </div>
        {punchItems.map((item, i) => (
          <div key={i} className="bg-orange-50 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-orange-700">Punch Item {i + 1}</span>
              <button type="button" onClick={() => removePunch(i)} className="text-red-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
            <input value={item.description} onChange={(e) => updatePunch(i, "description", e.target.value)} placeholder="Description of remaining work..." className="w-full px-2.5 py-1.5 border border-orange-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-orange-400" />
            <div className="grid grid-cols-2 gap-2">
              <input value={item.location} onChange={(e) => updatePunch(i, "location", e.target.value)} placeholder="Location (e.g. Master Bedroom)" className="px-2.5 py-1.5 border border-orange-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-orange-400" />
              <input type="date" value={item.deadline} onChange={(e) => updatePunch(i, "deadline", e.target.value)} className="px-2.5 py-1.5 border border-orange-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-orange-400" />
            </div>
          </div>
        ))}
        <button type="button" onClick={addPunch} className="text-xs text-orange-600 hover:underline flex items-center gap-1"><Plus className="w-3 h-3" /> Add punch item</button>
      </div>

      {/* Technician notes + Final amount */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Technician Notes</label>
          <textarea value={technicianNotes} onChange={(e) => setTechnicianNotes(e.target.value)} rows={3} placeholder="Any notes for the customer or office..." className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8] resize-none" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Final Contract Amount ($)</label>
          <input type="number" step="0.01" min="0" value={finalAmount} onChange={(e) => setFinalAmount(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
          <p className="text-xs text-gray-400 mt-1">Adjust if final amount differs from original contract total.</p>
        </div>
      </div>

      <button type="button" onClick={handleSave} disabled={saving} className="w-full py-3 bg-[#1B3FA8] text-white font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors">
        {saving ? "Saving..." : "Save Completion Certificate"}
      </button>
    </div>
  );
}
