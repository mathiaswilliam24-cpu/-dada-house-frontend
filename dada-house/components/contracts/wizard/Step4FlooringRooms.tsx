"use client";

import { useState } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

export type FlooringRoom = {
  id: string;
  name: string;
  roomType: string;
  floorLevel: string;

  // Measurement
  useCalculator: boolean;
  length: number;
  width: number;
  sqft: number;
  wasteFactor: number;

  // Flooring
  flooringType: string;
  existingFlooring: string;
  removalIncluded: boolean;
  closetIncluded: boolean;

  // Vinyl / LVP
  vpPlankWidth: string;
  vpPlankLength: string;
  vpThickness: string;
  vpWearLayer: string;
  vpCoreType: string;
  vpInstallMethod: string;

  // Tile
  tileWidth: string;
  tileLength: string;
  tileThickness: string;
  groutType: string;
  groutColor: string;
  pattern: string;

  // Gym / EVA Foam
  gymTileW: string;
  gymTileL: string;
  gymThickness: string;
  gymInterlocking: boolean;
  gymInstallSurface: string;
  gymUnderlayment: string;

  // Staircase
  numSteps: number;
  stairTreads: boolean;
  stairRisers: boolean;
  stairNosing: boolean;
  stairFlooringType: string;

  // Subfloor
  subfloorType: string;
  subfloorCondition: string;

  // Notes
  specialInstructions: string;
  materialAssignment: string; // label only, for reference
};

const ROOM_TYPES = ["Bedroom", "Bathroom", "Kitchen", "Living Room", "Dining Room", "Hallway", "Home Gym", "Staircase", "Office", "Basement", "Other"];
const FLOOR_LEVELS = ["Main Floor", "Upstairs", "Basement", "Ground Floor"];
const FLOORING_TYPES = [
  "Luxury Vinyl Plank (LVP)",
  "Hardwood",
  "Laminate",
  "Ceramic Tile",
  "Porcelain Tile",
  "EVA Foam / Gym Flooring",
  "Carpet",
  "Staircase Treads",
  "Other",
];
const EXISTING_FLOORING = ["Carpet", "Hardwood", "Vinyl", "Tile", "Laminate", "Concrete", "Subfloor Only", "None", "Unknown"];
const SUBFLOOR_TYPES = ["Plywood", "OSB", "Concrete Slab", "Existing Flooring", "Unknown"];
const SUBFLOOR_CONDITIONS = ["Good — No Repair Needed", "Fair — Minor Prep Needed", "Poor — Repair Required", "Unknown"];
const INSTALL_METHODS_VP = ["Click-Lock / Floating", "Glue-Down", "Nail-Down", "Staple-Down"];
const PATTERNS_TILE = ["Straight / Grid", "Offset / Brick", "Diagonal (45°)", "Herringbone", "Basketweave"];

function newRoom(): FlooringRoom {
  return {
    id: Math.random().toString(36).slice(2),
    name: "", roomType: "Bedroom", floorLevel: "Main Floor",
    useCalculator: false, length: 0, width: 0, sqft: 0, wasteFactor: 10,
    flooringType: "Luxury Vinyl Plank (LVP)",
    existingFlooring: "Carpet", removalIncluded: true, closetIncluded: false,
    vpPlankWidth: "6", vpPlankLength: "48", vpThickness: "4.4 mm",
    vpWearLayer: "6 mil", vpCoreType: "SPC", vpInstallMethod: "Click-Lock / Floating",
    tileWidth: "12", tileLength: "12", tileThickness: "3/8\"",
    groutType: "Sanded", groutColor: "", pattern: "Straight / Grid",
    gymTileW: "24", gymTileL: "24", gymThickness: "0.5\"",
    gymInterlocking: true, gymInstallSurface: "Existing Plywood", gymUnderlayment: "None",
    numSteps: 0, stairTreads: true, stairRisers: false, stairNosing: true, stairFlooringType: "Vinyl Stair Treads",
    subfloorType: "Plywood", subfloorCondition: "Good — No Repair Needed",
    specialInstructions: "", materialAssignment: "",
  };
}

// ─── Default services ─────────────────────────────────────────────────────────

const DEFAULT_INCLUDED = [
  "Existing Carpet Removal",
  "Carpet Padding Removal",
  "Staples and Tack Strip Removal",
  "Ordinary Subfloor Preparation",
  "Luxury Vinyl Plank Installation",
  "Flooring Material Supply",
  "Labor",
  "Debris Disposal",
  "Final Work Area Cleanup",
];

const DEFAULT_EXCLUDED = [
  "Baseboard Installation or Replacement",
  "Stair Riser Covering",
  "Structural Subfloor Repairs",
  "Major Floor Leveling",
  "Mold Remediation",
  "Moisture Damage Repairs",
  "Installation Outside Specified Areas",
];

// ─── Props ────────────────────────────────────────────────────────────────────

type Props = {
  rooms: FlooringRoom[];
  onRoomsChange: (rooms: FlooringRoom[]) => void;
  includedServices: string[];
  excludedServices: string[];
  onIncludedChange: (s: string[]) => void;
  onExcludedChange: (s: string[]) => void;
};

// ─── Room Card ────────────────────────────────────────────────────────────────

function RoomCard({ room, onChange, onRemove, index }: {
  room: FlooringRoom;
  onChange: (patch: Partial<FlooringRoom>) => void;
  onRemove: () => void;
  index: number;
}) {
  const [expanded, setExpanded] = useState(true);

  const isVinyl    = room.flooringType.includes("Vinyl Plank") || room.flooringType.includes("LVP");
  const isLaminate = room.flooringType === "Laminate";
  const isTile     = room.flooringType.includes("Tile");
  const isGym      = room.flooringType.includes("Gym") || room.flooringType.includes("EVA");
  const isStair    = room.flooringType.includes("Staircase") || room.roomType === "Staircase";
  const isCarpet   = room.flooringType === "Carpet";

  const sqftCalc = room.useCalculator ? room.length * room.width : room.sqft;
  const materialSqft = Math.ceil(sqftCalc * (1 + room.wasteFactor / 100));

  function handleSqft(val: string) {
    const n = parseFloat(val) || 0;
    if (room.useCalculator) {
      onChange({ width: n, sqft: room.length * n });
    } else {
      onChange({ sqft: n });
    }
  }

  const inp = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]";
  const lbl = "block text-xs font-medium text-gray-600 mb-1";
  const chk = "flex items-center gap-2 cursor-pointer select-none";

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-5 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-white bg-[#1B3FA8] w-6 h-6 rounded-full flex items-center justify-center shrink-0">{index + 1}</span>
          <div className="text-left">
            <span className="font-semibold text-gray-900 text-sm">{room.name || `Room ${index + 1}`}</span>
            <span className="ml-2 text-xs text-gray-500">{room.roomType} · {room.floorLevel}</span>
            {!isStair && sqftCalc > 0 && <span className="ml-2 text-xs font-medium text-[#1B3FA8]">{sqftCalc} sq ft</span>}
            {isStair && room.numSteps > 0 && <span className="ml-2 text-xs font-medium text-[#1B3FA8]">{room.numSteps} steps</span>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            className="text-red-400 hover:text-red-600 text-xs font-medium px-2 py-1 hover:bg-red-50 rounded"
          >
            Remove
          </button>
          <span className="text-gray-400 text-xs">{expanded ? "▲" : "▼"}</span>
        </div>
      </button>

      {expanded && (
        <div className="p-5 space-y-5">

          {/* Basic info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={lbl}>Room Name</label>
              <input type="text" className={inp} value={room.name}
                onChange={(e) => onChange({ name: e.target.value })}
                placeholder='e.g. Bedroom 1, Main Hallway' />
            </div>
            <div>
              <label className={lbl}>Room Type</label>
              <select className={inp} value={room.roomType}
                onChange={(e) => onChange({ roomType: e.target.value })}>
                {ROOM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>Floor Level</label>
              <select className={inp} value={room.floorLevel}
                onChange={(e) => onChange({ floorLevel: e.target.value })}>
                {FLOOR_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>

          {/* Flooring type */}
          <div>
            <label className={lbl}>New Flooring Type</label>
            <select className={inp} value={room.flooringType}
              onChange={(e) => onChange({ flooringType: e.target.value })}>
              {FLOORING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          {/* Area measurement — not for staircase */}
          {!isStair && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-800 uppercase tracking-wider">Area Measurement</span>
                <label className={chk}>
                  <input type="checkbox" checked={room.useCalculator}
                    onChange={(e) => onChange({ useCalculator: e.target.checked })}
                    className="accent-[#1B3FA8]" />
                  <span className="text-xs text-blue-700">Calculate from L × W</span>
                </label>
              </div>
              {room.useCalculator ? (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className={lbl}>Length (ft)</label>
                    <input type="number" min="0" step="0.1" className={inp} value={room.length || ""}
                      onChange={(e) => { const l = parseFloat(e.target.value) || 0; onChange({ length: l, sqft: l * room.width }); }} />
                  </div>
                  <div>
                    <label className={lbl}>Width (ft)</label>
                    <input type="number" min="0" step="0.1" className={inp} value={room.width || ""}
                      onChange={(e) => { const w = parseFloat(e.target.value) || 0; onChange({ width: w, sqft: room.length * w }); }} />
                  </div>
                  <div>
                    <label className={lbl}>Area (sq ft)</label>
                    <div className="border border-blue-200 rounded-lg px-3 py-2 text-sm bg-white font-semibold text-[#1B3FA8]">
                      {sqftCalc.toFixed(0)} sq ft
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={lbl}>Installation Area (sq ft)</label>
                    <input type="number" min="0" step="1" className={inp} value={room.sqft || ""}
                      onChange={(e) => onChange({ sqft: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div>
                    <label className={lbl}>Waste Factor (%)</label>
                    <input type="number" min="0" max="30" step="1" className={inp} value={room.wasteFactor}
                      onChange={(e) => onChange({ wasteFactor: parseFloat(e.target.value) || 0 })} />
                  </div>
                </div>
              )}
              {sqftCalc > 0 && (
                <div className="text-xs text-blue-700">
                  Material needed with {room.wasteFactor}% waste: <strong>{materialSqft} sq ft</strong>
                  {room.useCalculator && (
                    <span className="ml-2 text-blue-500">({room.wasteFactor}% waste factor applied)</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Staircase fields */}
          {isStair && (
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 space-y-4">
              <span className="text-xs font-semibold text-amber-800 uppercase tracking-wider">Staircase Specs</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className={lbl}>Number of Steps</label>
                  <input type="number" min="0" className={inp} value={room.numSteps || ""}
                    onChange={(e) => onChange({ numSteps: parseInt(e.target.value) || 0 })} />
                </div>
                <div>
                  <label className={lbl}>Flooring Type</label>
                  <input type="text" className={inp} value={room.stairFlooringType}
                    onChange={(e) => onChange({ stairFlooringType: e.target.value })}
                    placeholder="Vinyl Stair Treads" />
                </div>
              </div>
              <div className="flex flex-wrap gap-4">
                {[
                  { field: "stairTreads", label: "Stair Treads Included" },
                  { field: "stairRisers", label: "Stair Risers Included" },
                  { field: "stairNosing", label: "Stair Nosing Included" },
                ].map(({ field, label }) => (
                  <label key={field} className={chk}>
                    <input type="checkbox"
                      checked={room[field as keyof FlooringRoom] as boolean}
                      onChange={(e) => onChange({ [field]: e.target.checked })}
                      className="accent-[#1B3FA8]" />
                    <span className="text-sm text-gray-700">{label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Conditional: Vinyl Plank / LVP */}
          {(isVinyl || isLaminate) && (
            <div className="bg-gray-50 rounded-xl p-4 space-y-3">
              <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Plank Specifications</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className={lbl}>Plank Width (in)</label>
                  <input type="text" className={inp} value={room.vpPlankWidth}
                    onChange={(e) => onChange({ vpPlankWidth: e.target.value })} placeholder='e.g. 6"' />
                </div>
                <div>
                  <label className={lbl}>Plank Length (in)</label>
                  <input type="text" className={inp} value={room.vpPlankLength}
                    onChange={(e) => onChange({ vpPlankLength: e.target.value })} placeholder='e.g. 48"' />
                </div>
                <div>
                  <label className={lbl}>Thickness</label>
                  <input type="text" className={inp} value={room.vpThickness}
                    onChange={(e) => onChange({ vpThickness: e.target.value })} placeholder="e.g. 4.4 mm" />
                </div>
                <div>
                  <label className={lbl}>Wear Layer</label>
                  <input type="text" className={inp} value={room.vpWearLayer}
                    onChange={(e) => onChange({ vpWearLayer: e.target.value })} placeholder="e.g. 6 mil" />
                </div>
                <div>
                  <label className={lbl}>Core Type</label>
                  <input type="text" className={inp} value={room.vpCoreType}
                    onChange={(e) => onChange({ vpCoreType: e.target.value })} placeholder="SPC, WPC, HDF…" />
                </div>
                <div>
                  <label className={lbl}>Installation Method</label>
                  <select className={inp} value={room.vpInstallMethod}
                    onChange={(e) => onChange({ vpInstallMethod: e.target.value })}>
                    {INSTALL_METHODS_VP.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Conditional: Tile */}
          {isTile && (
            <div className="bg-gray-50 rounded-xl p-4 space-y-3">
              <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Tile Specifications</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className={lbl}>Tile Width (in)</label>
                  <input type="text" className={inp} value={room.tileWidth}
                    onChange={(e) => onChange({ tileWidth: e.target.value })} />
                </div>
                <div>
                  <label className={lbl}>Tile Length (in)</label>
                  <input type="text" className={inp} value={room.tileLength}
                    onChange={(e) => onChange({ tileLength: e.target.value })} />
                </div>
                <div>
                  <label className={lbl}>Tile Thickness</label>
                  <input type="text" className={inp} value={room.tileThickness}
                    onChange={(e) => onChange({ tileThickness: e.target.value })} placeholder='e.g. 3/8"' />
                </div>
                <div>
                  <label className={lbl}>Grout Type</label>
                  <select className={inp} value={room.groutType}
                    onChange={(e) => onChange({ groutType: e.target.value })}>
                    {["Sanded", "Unsanded", "Epoxy", "Urethane"].map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label className={lbl}>Grout Color</label>
                  <input type="text" className={inp} value={room.groutColor}
                    onChange={(e) => onChange({ groutColor: e.target.value })} placeholder="e.g. Warm Gray" />
                </div>
                <div>
                  <label className={lbl}>Pattern</label>
                  <select className={inp} value={room.pattern}
                    onChange={(e) => onChange({ pattern: e.target.value })}>
                    {PATTERNS_TILE.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Conditional: Gym / EVA Foam */}
          {isGym && (
            <div className="bg-gray-50 rounded-xl p-4 space-y-3">
              <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Gym Flooring Specifications</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className={lbl}>Tile Width (in)</label>
                  <input type="text" className={inp} value={room.gymTileW}
                    onChange={(e) => onChange({ gymTileW: e.target.value })} />
                </div>
                <div>
                  <label className={lbl}>Tile Length (in)</label>
                  <input type="text" className={inp} value={room.gymTileL}
                    onChange={(e) => onChange({ gymTileL: e.target.value })} />
                </div>
                <div>
                  <label className={lbl}>Thickness</label>
                  <input type="text" className={inp} value={room.gymThickness}
                    onChange={(e) => onChange({ gymThickness: e.target.value })} placeholder='e.g. 0.5"' />
                </div>
                <div>
                  <label className={lbl}>Installation Surface</label>
                  <input type="text" className={inp} value={room.gymInstallSurface}
                    onChange={(e) => onChange({ gymInstallSurface: e.target.value })} placeholder="Concrete, Plywood…" />
                </div>
                <div>
                  <label className={lbl}>Underlayment</label>
                  <input type="text" className={inp} value={room.gymUnderlayment}
                    onChange={(e) => onChange({ gymUnderlayment: e.target.value })} placeholder="None, Foam pad…" />
                </div>
                <div className="flex items-end pb-1">
                  <label className={chk}>
                    <input type="checkbox" checked={room.gymInterlocking}
                      onChange={(e) => onChange({ gymInterlocking: e.target.checked })}
                      className="accent-[#1B3FA8]" />
                    <span className="text-sm text-gray-700">Interlocking System</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Existing flooring + removal — not staircase */}
          {!isStair && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={lbl}>Existing Flooring</label>
                <select className={inp} value={room.existingFlooring}
                  onChange={(e) => onChange({ existingFlooring: e.target.value })}>
                  {EXISTING_FLOORING.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div className="flex items-end gap-4 pb-1">
                <label className={chk}>
                  <input type="checkbox" checked={room.removalIncluded}
                    onChange={(e) => onChange({ removalIncluded: e.target.checked })}
                    className="accent-[#1B3FA8]" />
                  <span className="text-sm text-gray-700">Removal Included</span>
                </label>
                <label className={chk}>
                  <input type="checkbox" checked={room.closetIncluded}
                    onChange={(e) => onChange({ closetIncluded: e.target.checked })}
                    className="accent-[#1B3FA8]" />
                  <span className="text-sm text-gray-700">Closet Included</span>
                </label>
              </div>
            </div>
          )}

          {/* Subfloor */}
          {!isStair && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={lbl}>Subfloor Type</label>
                <select className={inp} value={room.subfloorType}
                  onChange={(e) => onChange({ subfloorType: e.target.value })}>
                  {SUBFLOOR_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className={lbl}>Subfloor Condition</label>
                <select className={inp} value={room.subfloorCondition}
                  onChange={(e) => onChange({ subfloorCondition: e.target.value })}>
                  {SUBFLOOR_CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
          )}

          {/* Special Instructions */}
          <div>
            <label className={lbl}>Special Instructions / Notes</label>
            <textarea rows={2} className={inp} value={room.specialInstructions}
              onChange={(e) => onChange({ specialInstructions: e.target.value })}
              placeholder="Any specific requirements for this room…" />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Services Editor ──────────────────────────────────────────────────────────

function ServicesEditor({ title, services, onChange, placeholder }: {
  title: string; services: string[]; onChange: (s: string[]) => void; placeholder: string;
}) {
  const [newItem, setNewItem] = useState("");
  function add() {
    const t = newItem.trim();
    if (t && !services.includes(t)) { onChange([...services, t]); setNewItem(""); }
  }
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-800 mb-3">{title}</h3>
      <ul className="space-y-1.5 mb-3">
        {services.map((s, i) => (
          <li key={i} className="flex items-center justify-between gap-2 text-sm text-gray-700 bg-gray-50 px-3 py-1.5 rounded-lg">
            <span>✓ {s}</span>
            <button type="button" onClick={() => onChange(services.filter((_, j) => j !== i))}
              className="text-red-400 hover:text-red-600 text-xs shrink-0">×</button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <input type="text" value={newItem} onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
          placeholder={placeholder}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]" />
        <button type="button" onClick={add}
          className="px-3 py-1.5 bg-[#1B3FA8] text-white rounded-lg text-sm font-medium hover:bg-[#1535A0]">
          + Add
        </button>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function Step4FlooringRooms({ rooms, onRoomsChange, includedServices, excludedServices, onIncludedChange, onExcludedChange }: Props) {
  function addRoom() { onRoomsChange([...rooms, newRoom()]); }

  function updateRoom(id: string, patch: Partial<FlooringRoom>) {
    onRoomsChange(rooms.map((r) => r.id === id ? { ...r, ...patch } : r));
  }

  function removeRoom(id: string) {
    onRoomsChange(rooms.filter((r) => r.id !== id));
  }

  // Totals
  const vinylRooms  = rooms.filter((r) => r.flooringType.includes("Vinyl Plank") || r.flooringType.includes("LVP"));
  const gymRooms    = rooms.filter((r) => r.flooringType.includes("Gym") || r.flooringType.includes("EVA"));
  const stairRooms  = rooms.filter((r) => r.flooringType.includes("Staircase") || r.roomType === "Staircase");
  const otherRooms  = rooms.filter((r) => !vinylRooms.includes(r) && !gymRooms.includes(r) && !stairRooms.includes(r));

  const totalVinyl  = vinylRooms.reduce((s, r) => s + (r.useCalculator ? r.length * r.width : r.sqft), 0);
  const totalGym    = gymRooms.reduce((s, r) => s + (r.useCalculator ? r.length * r.width : r.sqft), 0);
  const totalOther  = otherRooms.reduce((s, r) => s + (r.useCalculator ? r.length * r.width : r.sqft), 0);
  const totalSteps  = stairRooms.reduce((s, r) => s + r.numSteps, 0);
  const totalSqft   = totalVinyl + totalGym + totalOther;

  return (
    <div className="space-y-6">
      {/* Summary strip */}
      {rooms.length > 0 && (
        <div className="bg-[#0A1628] text-white rounded-xl px-5 py-4">
          <div className="text-xs text-blue-300 font-semibold uppercase tracking-wider mb-2">Project Totals</div>
          <div className="flex flex-wrap gap-6 text-sm">
            {totalVinyl > 0 && <div><span className="text-blue-300">Vinyl LVP</span><br /><strong>{totalVinyl} sq ft</strong></div>}
            {totalGym   > 0 && <div><span className="text-blue-300">Gym Flooring</span><br /><strong>{totalGym} sq ft</strong></div>}
            {totalOther > 0 && <div><span className="text-blue-300">Other Flooring</span><br /><strong>{totalOther} sq ft</strong></div>}
            {totalSteps > 0 && <div><span className="text-blue-300">Staircase</span><br /><strong>{totalSteps} steps</strong></div>}
            {totalSqft  > 0 && (
              <div className="border-l border-white/20 pl-6">
                <span className="text-blue-300">Total Area</span><br />
                <strong className="text-lg">{totalSqft} sq ft</strong>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Room list */}
      <div className="space-y-4">
        {rooms.map((room, idx) => (
          <RoomCard
            key={room.id}
            room={room}
            index={idx}
            onChange={(patch) => updateRoom(room.id, patch)}
            onRemove={() => removeRoom(room.id)}
          />
        ))}
        <button
          type="button"
          onClick={addRoom}
          className="w-full border-2 border-dashed border-gray-300 rounded-xl py-4 text-sm font-medium text-gray-500 hover:border-[#1B3FA8] hover:text-[#1B3FA8] transition-colors"
        >
          + Add Room / Area
        </button>
      </div>

      {/* Services */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-5">Included & Excluded Services</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <ServicesEditor
            title="Included Services"
            services={includedServices}
            onChange={onIncludedChange}
            placeholder="Add included service…"
          />
          <ServicesEditor
            title="Excluded Services"
            services={excludedServices}
            onChange={onExcludedChange}
            placeholder="Add exclusion…"
          />
        </div>
      </div>
    </div>
  );
}

export { DEFAULT_INCLUDED, DEFAULT_EXCLUDED };
