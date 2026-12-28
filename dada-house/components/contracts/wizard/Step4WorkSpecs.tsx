"use client";
import type { WizardData, RoomData } from "../ContractWizard";
import { CONTRACT_CATEGORIES } from "@/lib/contracts/constants";
import { Plus, Trash2 } from "lucide-react";

type Props = { data: WizardData; update: (patch: Partial<WizardData>) => void };

const FLOORING_TYPES = ["Hardwood – Solid", "Hardwood – Engineered", "Laminate", "Luxury Vinyl Plank (LVP)", "Luxury Vinyl Tile (LVT)", "Ceramic Tile", "Porcelain Tile", "Marble", "Granite", "Carpet", "Cork", "Bamboo", "Concrete/Polished", "Epoxy Coating", "Other"];
const SUBFLOOR_CONDITIONS = ["Good – No Issues", "Minor Repairs Needed", "Moderate Repairs Needed", "Major Repairs/Replacement", "Unknown – To Be Assessed"];

function FlooringForm({ data, update }: Props) {
  const rooms = data.rooms || [];

  const addRoom = () => {
    update({ rooms: [...rooms, { name: "", length: 0, width: 0, sqft: 0, flooringType: "", notes: "" }] });
  };

  const updateRoom = (i: number, patch: Partial<RoomData>) => {
    const updated = rooms.map((r, idx) => {
      if (idx !== i) return r;
      const merged = { ...r, ...patch };
      if (patch.length !== undefined || patch.width !== undefined) {
        merged.sqft = parseFloat(((merged.length || 0) * (merged.width || 0)).toFixed(2));
      }
      return merged;
    });
    update({ rooms: updated });
  };

  const removeRoom = (i: number) => update({ rooms: rooms.filter((_, idx) => idx !== i) });

  const totalSqft = rooms.reduce((s, r) => s + (r.sqft || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-800">Flooring – Room Measurements</h3>
          <p className="text-xs text-gray-500 mt-0.5">Add each room separately for accurate material estimates.</p>
        </div>
        <button
          onClick={addRoom}
          className="flex items-center gap-1.5 bg-[#1B3FA8] text-white text-sm px-3 py-1.5 rounded-lg hover:bg-blue-800 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Add Room
        </button>
      </div>

      {rooms.length === 0 && (
        <div className="border-2 border-dashed border-gray-200 rounded-xl py-8 text-center">
          <p className="text-gray-400 text-sm">No rooms added yet. Click "Add Room" to start.</p>
        </div>
      )}

      {rooms.map((r, i) => (
        <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Room {i + 1}</span>
            <button onClick={() => removeRoom(i)} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="col-span-2 md:col-span-1">
              <label className="text-xs text-gray-500 mb-1 block">Room Name</label>
              <input value={r.name} onChange={(e) => updateRoom(i, { name: e.target.value })} placeholder="e.g. Master Bedroom" className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Length (ft)</label>
              <input type="number" value={r.length || ""} onChange={(e) => updateRoom(i, { length: parseFloat(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Width (ft)</label>
              <input type="number" value={r.width || ""} onChange={(e) => updateRoom(i, { width: parseFloat(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Auto Sq Ft</label>
              <div className="px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700">{r.sqft?.toFixed(1) || "0"} ft²</div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Flooring Type</label>
              <select value={r.flooringType || ""} onChange={(e) => updateRoom(i, { flooringType: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]">
                <option value="">Select type...</option>
                {FLOORING_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Notes</label>
              <input value={r.notes || ""} onChange={(e) => updateRoom(i, { notes: e.target.value })} placeholder="Color, pattern, special instructions..." className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
            </div>
          </div>
        </div>
      ))}

      {rooms.length > 0 && (
        <div className="bg-blue-50 rounded-lg p-3 flex justify-between items-center">
          <span className="text-sm font-medium text-blue-800">Total Area: {totalSqft.toFixed(1)} ft²</span>
          <span className="text-xs text-blue-600">+10% waste factor = {(totalSqft * 1.1).toFixed(1)} ft²</span>
        </div>
      )}

      <div>
        <label className="text-xs text-gray-600 font-medium mb-1 block">Subfloor Condition</label>
        <select
          value={(data.workSpecs?.subfloorCondition as string) || ""}
          onChange={(e) => update({ workSpecs: { ...data.workSpecs, subfloorCondition: e.target.value } })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
        >
          <option value="">Select...</option>
          {SUBFLOOR_CONDITIONS.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div>
        <label className="text-xs text-gray-600 font-medium mb-1 block">Remove Existing Flooring?</label>
        <div className="flex gap-3">
          {["Yes", "No", "Partial"].map((v) => (
            <button
              key={v}
              onClick={() => update({ workSpecs: { ...data.workSpecs, removeExisting: v } })}
              className={`px-4 py-1.5 rounded-lg text-sm border transition-all ${(data.workSpecs?.removeExisting as string) === v ? "bg-[#1B3FA8] text-white border-[#1B3FA8]" : "bg-white text-gray-600 border-gray-300 hover:border-gray-400"}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function GenericWorkForm({ data, update, categorySlug }: Props & { categorySlug: string }) {
  const cat = CONTRACT_CATEGORIES.find((c) => c.slug === categorySlug);
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-gray-800">{cat?.icon} {cat?.label} – Work Specifications</h3>
      <div>
        <label className="text-xs text-gray-600 font-medium mb-1 block">Detailed Scope of Work *</label>
        <textarea
          rows={6}
          value={(data.workSpecs?.scope as string) || ""}
          onChange={(e) => update({ workSpecs: { ...data.workSpecs, scope: e.target.value } })}
          placeholder={`Describe the specific work to be done for ${cat?.label.toLowerCase()}...`}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8] resize-none"
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-gray-600 font-medium mb-1 block">Approximate Area / Quantity</label>
          <input
            value={(data.workSpecs?.quantity as string) || ""}
            onChange={(e) => update({ workSpecs: { ...data.workSpecs, quantity: e.target.value } })}
            placeholder="e.g. 200 sq ft, 3 units, 1 system"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
          />
        </div>
        <div>
          <label className="text-xs text-gray-600 font-medium mb-1 block">Code/Permit Requirements</label>
          <input
            value={(data.workSpecs?.permits as string) || ""}
            onChange={(e) => update({ workSpecs: { ...data.workSpecs, permits: e.target.value } })}
            placeholder="Permits required, code references..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
          />
        </div>
      </div>
      <div>
        <label className="text-xs text-gray-600 font-medium mb-1 block">Exclusions / Out of Scope</label>
        <textarea
          rows={2}
          value={(data.workSpecs?.exclusions as string) || ""}
          onChange={(e) => update({ workSpecs: { ...data.workSpecs, exclusions: e.target.value } })}
          placeholder="Anything explicitly NOT included in this contract..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8] resize-none"
        />
      </div>
    </div>
  );
}

export function Step4WorkSpecs({ data, update }: Props) {
  const categories = data.categories || [];

  if (categories.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Please go back to Step 1 and select at least one service category.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Work Specifications</h2>
        <p className="text-gray-500 mt-1 text-sm">Fill in the details for each selected service type.</p>
      </div>

      {categories.map((slug) => (
        <div key={slug} className="border border-gray-200 rounded-xl p-5">
          {slug === "flooring" ? (
            <FlooringForm data={data} update={update} />
          ) : (
            <GenericWorkForm data={data} update={update} categorySlug={slug} />
          )}
        </div>
      ))}
    </div>
  );
}
