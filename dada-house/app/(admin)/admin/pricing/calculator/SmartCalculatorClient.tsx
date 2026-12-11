"use client";

import { useState, useMemo } from "react";
import { Plus, Trash2, AlertTriangle, CheckCircle, Calculator } from "lucide-react";

type LaborProfile = { id: string; name: string; fullyLoadedRate: number; standardBillingRate: number | null };
type InventoryItem = { id: string; name: string; unitCost: number; unit: string; standardMinutes: number | null };

type LaborLine = { profileId: string; name: string; rate: number; hours: number; qty: number };
type MaterialLine = { itemId: string; name: string; unitCost: number; qty: number; markup: number };

type Props = {
  laborProfiles: LaborProfile[];
  inventoryItems: InventoryItem[];
  overheadPerHour: number;
  defaultMargin: number;
  defaultCommission: number;
  defaultPaymentFee: number;
  fixedFee: number;
};

const fmt = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

export function SmartCalculatorClient({ laborProfiles, inventoryItems, overheadPerHour, defaultMargin, defaultCommission, defaultPaymentFee, fixedFee }: Props) {
  const [serviceName, setServiceName] = useState("");
  const [currentPrice, setCurrentPrice] = useState("");
  const [labor, setLabor] = useState<LaborLine[]>([]);
  const [materials, setMaterials] = useState<MaterialLine[]>([]);
  const [transportation, setTransportation] = useState("0");
  const [other, setOther] = useState("0");
  const [warrantyReserve, setWarrantyReserve] = useState("0");
  const [targetMargin, setTargetMargin] = useState((defaultMargin * 100).toString());
  const [commission, setCommission] = useState((defaultCommission * 100).toString());
  const [payFee, setPayFee] = useState((defaultPaymentFee * 100).toString());

  const totalLaborCost = useMemo(() => labor.reduce((s, l) => s + l.rate * l.hours * l.qty, 0), [labor]);
  const totalTechHours = useMemo(() => labor.reduce((s, l) => s + l.hours * l.qty, 0), [labor]);
  const totalMaterialCost = useMemo(() => materials.reduce((s, m) => s + m.unitCost * m.qty, 0), [materials]);
  const allocatedOverhead = overheadPerHour * totalTechHours;
  const addlDirect = (parseFloat(transportation) || 0) + (parseFloat(other) || 0) + (parseFloat(warrantyReserve) || 0);
  const totalJobCost = totalLaborCost + totalMaterialCost + allocatedOverhead + addlDirect;

  const margin = parseFloat(targetMargin) / 100 || 0;
  const comm = parseFloat(commission) / 100 || 0;
  const fee = parseFloat(payFee) / 100 || 0;
  const denom = 1 - margin - comm - fee;
  const recommendedPrice = denom > 0 ? (totalJobCost + fixedFee) / denom : 0;

  const curPrice = parseFloat(currentPrice) || 0;
  const curProfit = curPrice - totalJobCost;
  const curMargin = curPrice > 0 ? curProfit / curPrice : 0;
  const isBelowCost = curPrice > 0 && curProfit < 0;
  const isBelowTarget = curPrice > 0 && curMargin < margin && !isBelowCost;

  function addLabor() {
    const p = laborProfiles[0];
    if (!p) return;
    setLabor(prev => [...prev, { profileId: p.id, name: p.name, rate: p.fullyLoadedRate, hours: 1, qty: 1 }]);
  }

  function addMaterial() {
    if (inventoryItems.length > 0) {
      const i = inventoryItems[0];
      setMaterials(prev => [...prev, { itemId: i.id, name: i.name, unitCost: i.unitCost, qty: 1, markup: 0 }]);
    } else {
      setMaterials(prev => [...prev, { itemId: "", name: "", unitCost: 0, qty: 1, markup: 0 }]);
    }
  }

  async function applyPrice() {
    if (!serviceName || recommendedPrice <= 0) return;
    if (!confirm(`Apply recommended price of ${fmt(recommendedPrice)} to "${serviceName}"?`)) return;
    await fetch("/api/admin/pricing/apply-price", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceName, recommendedPrice, totalJobCost }),
    });
    alert("Price applied to pricebook.");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Smart Price Calculator</h1>
        <p className="text-gray-500 text-sm mt-0.5">Build a service cost from scratch and get a recommended price</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Service Info */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
            <h2 className="font-semibold text-gray-900">Service Information</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Service Name</label>
                <input value={serviceName} onChange={e => setServiceName(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" placeholder="e.g. Capacitor Replacement" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Current Selling Price ($)</label>
                <input type="number" value={currentPrice} onChange={e => setCurrentPrice(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" placeholder="0.00" />
              </div>
            </div>
          </div>

          {/* Labor */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-gray-900">Labor</h2>
              <button onClick={addLabor} className="flex items-center gap-1.5 text-sm text-[#1B3FA8] hover:underline"><Plus size={13} /> Add</button>
            </div>
            {labor.length === 0 && <p className="text-sm text-gray-400">No labor added.</p>}
            {labor.map((l, i) => (
              <div key={i} className="grid grid-cols-5 gap-2 mb-2 items-end">
                <div className="col-span-2">
                  <label className="block text-xs text-gray-500 mb-1">Profile</label>
                  <select value={l.profileId} onChange={e => {
                    const p = laborProfiles.find(p => p.id === e.target.value)!;
                    setLabor(prev => prev.map((x, j) => j === i ? { ...x, profileId: p.id, name: p.name, rate: p.fullyLoadedRate } : x));
                  }} className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]">
                    {laborProfiles.map(p => <option key={p.id} value={p.id}>{p.name} (${p.fullyLoadedRate.toFixed(2)}/hr)</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Hours</label>
                  <input type="number" min="0" step="0.5" value={l.hours} onChange={e => setLabor(prev => prev.map((x, j) => j === i ? { ...x, hours: parseFloat(e.target.value) || 0 } : x))} className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Qty</label>
                  <input type="number" min="1" value={l.qty} onChange={e => setLabor(prev => prev.map((x, j) => j === i ? { ...x, qty: parseInt(e.target.value) || 1 } : x))} className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div className="flex items-end gap-1">
                  <span className="text-xs font-medium text-gray-700 pb-2">{fmt(l.rate * l.hours * l.qty)}</span>
                  <button onClick={() => setLabor(prev => prev.filter((_, j) => j !== i))} className="pb-1.5 text-gray-400 hover:text-red-500"><Trash2 size={12} /></button>
                </div>
              </div>
            ))}
            {labor.length > 0 && <p className="text-xs text-right text-gray-500 mt-2">Total labor: <strong>{fmt(totalLaborCost)}</strong> · {totalTechHours.toFixed(1)} tech-hours</p>}
          </div>

          {/* Materials */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-gray-900">Materials</h2>
              <button onClick={addMaterial} className="flex items-center gap-1.5 text-sm text-[#1B3FA8] hover:underline"><Plus size={13} /> Add</button>
            </div>
            {materials.length === 0 && <p className="text-sm text-gray-400">No materials added.</p>}
            {materials.map((m, i) => (
              <div key={i} className="grid grid-cols-5 gap-2 mb-2 items-end">
                <div className="col-span-2">
                  <label className="block text-xs text-gray-500 mb-1">Item name</label>
                  {inventoryItems.length > 0 ? (
                    <select value={m.itemId} onChange={e => {
                      const item = inventoryItems.find(x => x.id === e.target.value);
                      if (item) {
                        setMaterials(prev => prev.map((x, j) => j === i ? { ...x, itemId: item.id, name: item.name, unitCost: item.unitCost } : x));
                        if (item.standardMinutes && item.standardMinutes > 0) {
                          const hours = Math.round((item.standardMinutes / 60) * 4) / 4; // round to nearest 0.25h
                          const p = laborProfiles[0];
                          if (p) setLabor(prev => {
                            const existing = prev.find(l => l.profileId === p.id);
                            if (existing) {
                              return prev.map(l => l.profileId === p.id ? { ...l, hours: Math.max(l.hours, hours) } : l);
                            }
                            return [...prev, { profileId: p.id, name: p.name, rate: p.fullyLoadedRate, hours, qty: 1 }];
                          });
                        }
                      } else {
                        setMaterials(prev => prev.map((x, j) => j === i ? { ...x, itemId: "", name: e.target.value } : x));
                      }
                    }} className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]">
                      <option value="">— Manual entry —</option>
                      {inventoryItems.map(it => <option key={it.id} value={it.id}>{it.name} (${it.unitCost.toFixed(2)})</option>)}
                    </select>
                  ) : (
                    <input value={m.name} onChange={e => setMaterials(prev => prev.map((x, j) => j === i ? { ...x, name: e.target.value, itemId: "" } : x))} placeholder="e.g. Capacitor" className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                  )}
                  {inventoryItems.length > 0 && m.itemId === "" && (
                    <input value={m.name} onChange={e => setMaterials(prev => prev.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} placeholder="Item name" className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs mt-1 focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                  )}
                  {m.itemId && (() => { const it = inventoryItems.find(x => x.id === m.itemId); return it?.standardMinutes ? <span className="text-[10px] text-blue-500 mt-0.5 block">⏱ {it.standardMinutes} min typical install</span> : null; })()}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Unit Cost ($)</label>
                  <input type="number" min="0" step="0.01" value={m.unitCost} onChange={e => setMaterials(prev => prev.map((x, j) => j === i ? { ...x, unitCost: parseFloat(e.target.value) || 0 } : x))} className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Qty</label>
                  <input type="number" min="0" step="0.01" value={m.qty} onChange={e => setMaterials(prev => prev.map((x, j) => j === i ? { ...x, qty: parseFloat(e.target.value) || 0 } : x))} className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div className="flex items-end gap-1">
                  <span className="text-xs font-medium text-gray-700 pb-2">{fmt(m.unitCost * m.qty)}</span>
                  <button onClick={() => setMaterials(prev => prev.filter((_, j) => j !== i))} className="pb-1.5 text-gray-400 hover:text-red-500"><Trash2 size={12} /></button>
                </div>
              </div>
            ))}
          </div>

          {/* Additional Costs */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-semibold text-gray-900 mb-3">Additional Direct Costs</h2>
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: "Transportation ($)", val: transportation, set: setTransportation },
                { label: "Warranty Reserve ($)", val: warrantyReserve, set: setWarrantyReserve },
                { label: "Other Direct Costs ($)", val: other, set: setOther },
              ].map(({ label, val, set }) => (
                <div key={label}>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{label}</label>
                  <input type="number" min="0" step="0.01" value={val} onChange={e => set(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Results Panel */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Pricing Settings</h2>
            {[
              { label: "Target Profit Margin (%)", val: targetMargin, set: setTargetMargin },
              { label: "Commission (%)", val: commission, set: setCommission },
              { label: "Payment Fee (%)", val: payFee, set: setPayFee },
            ].map(({ label, val, set }) => (
              <div key={label} className="mb-3">
                <label className="block text-xs font-medium text-gray-700 mb-1">{label}</label>
                <input type="number" min="0" step="0.1" value={val} onChange={e => set(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Calculator size={16} className="text-[#1B3FA8]" />
              <h2 className="font-semibold text-gray-900">Cost Breakdown</h2>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Materials</span><span>{fmt(totalMaterialCost)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Labor</span><span>{fmt(totalLaborCost)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Overhead ({totalTechHours.toFixed(1)}h × ${overheadPerHour.toFixed(2)})</span><span>{fmt(allocatedOverhead)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Additional Direct</span><span>{fmt(addlDirect)}</span></div>
              <div className="flex justify-between font-bold border-t border-gray-200 pt-2 mt-2">
                <span>Total Job Cost</span><span>{fmt(totalJobCost)}</span>
              </div>
            </div>

            <div className="mt-4 bg-[#1B3FA8] rounded-xl p-4 text-white text-center">
              <p className="text-xs opacity-70 mb-1">Recommended Price ({targetMargin}% margin)</p>
              <p className="text-3xl font-bold">{recommendedPrice > 0 ? fmt(recommendedPrice) : "—"}</p>
              {recommendedPrice > 0 && <p className="text-xs opacity-70 mt-1">Profit: {fmt(recommendedPrice - totalJobCost)}</p>}
            </div>

            {isBelowCost && (
              <div className="mt-3 flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-sm text-red-800">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                <span>Current price is <strong>below cost</strong> by {fmt(Math.abs(curProfit))}. Price adjustment required.</span>
              </div>
            )}
            {isBelowTarget && (
              <div className="mt-3 flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 text-sm text-amber-800">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                <span>Current margin ({(curMargin * 100).toFixed(1)}%) is below target ({targetMargin}%).</span>
              </div>
            )}
            {curPrice > 0 && !isBelowCost && !isBelowTarget && (
              <div className="mt-3 flex items-start gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2.5 text-sm text-green-800">
                <CheckCircle size={14} className="mt-0.5 shrink-0" />
                <span>Current price meets target margin.</span>
              </div>
            )}

            {recommendedPrice > 0 && (
              <button onClick={applyPrice} className="mt-3 w-full px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors">
                Apply Recommended Price
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
