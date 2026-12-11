"use client";

import { useState, useMemo } from "react";
import { Save, RefreshCw, ChevronDown, ChevronRight, AlertTriangle, CheckCircle, TrendingUp } from "lucide-react";

type PriceBookItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  cost: number;
};

type Props = {
  items: PriceBookItem[];
  fullyLoadedRate: number;
  overheadPerHour: number;
  defaultMargin: number;
  defaultCommission: number;
  defaultPaymentFee: number;
};

type Row = PriceBookItem & { hours: number; parts: number; recommended: number; dirty: boolean };

const fmt = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });

function calcRecommended(
  hours: number,
  parts: number,
  fullyLoadedRate: number,
  overheadPerHour: number,
  margin: number,
  commission: number,
  payFee: number
) {
  const labor = hours * fullyLoadedRate;
  const overhead = hours * overheadPerHour;
  const totalCost = parts + labor + overhead;
  const denom = 1 - margin - commission - payFee;
  return denom > 0 ? totalCost / denom : 0;
}

export function BulkUpdateClient({
  items,
  fullyLoadedRate,
  overheadPerHour,
  defaultMargin,
  defaultCommission,
  defaultPaymentFee,
}: Props) {
  const margin = defaultMargin;
  const commission = defaultCommission;
  const payFee = defaultPaymentFee;

  const [rows, setRows] = useState<Row[]>(() =>
    items.map((item) => {
      const hours = 0;
      const parts = item.cost ?? 0;
      const recommended = calcRecommended(hours, parts, fullyLoadedRate, overheadPerHour, margin, commission, payFee);
      return { ...item, hours, parts, recommended, dirty: false };
    })
  );

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(0);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [filterCategory, setFilterCategory] = useState("ALL");
  const [search, setSearch] = useState("");

  function update(id: string, field: "hours" | "parts", value: number) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const hours = field === "hours" ? value : r.hours;
        const parts = field === "parts" ? value : r.parts;
        const recommended = calcRecommended(hours, parts, fullyLoadedRate, overheadPerHour, margin, commission, payFee);
        return { ...r, hours, parts, recommended, dirty: true };
      })
    );
  }

  async function saveAll() {
    const dirty = rows.filter((r) => r.dirty && r.recommended > 0);
    if (dirty.length === 0) return;
    setSaving(true);
    let count = 0;
    for (const r of dirty) {
      await fetch("/api/admin/pricing/bulk-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: r.id,
          price: Math.round(r.recommended * 100) / 100,
          cost: r.parts,
        }),
      });
      count++;
    }
    setRows((prev) => prev.map((r) => (r.dirty ? { ...r, price: r.recommended, dirty: false } : r)));
    setSaved(count);
    setSaving(false);
    setTimeout(() => setSaved(0), 4000);
  }

  const categories = useMemo(() => {
    const cats = Array.from(new Set(items.map((i) => i.category))).sort();
    return ["ALL", ...cats];
  }, [items]);

  const filtered = rows.filter((r) => {
    if (filterCategory !== "ALL" && r.category !== filterCategory) return false;
    if (search && !r.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const grouped = useMemo(() => {
    const g: Record<string, Row[]> = {};
    for (const r of filtered) {
      if (!g[r.category]) g[r.category] = [];
      g[r.category].push(r);
    }
    return g;
  }, [filtered]);

  const dirtyCount = rows.filter((r) => r.dirty && r.recommended > 0).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pricebook Editor</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Set estimated hours + parts cost per service — prices calculate automatically
          </p>
        </div>
        <button
          onClick={saveAll}
          disabled={saving || dirtyCount === 0}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#1B3FA8] text-white text-sm font-medium rounded-xl hover:bg-[#163490] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
          {saving ? "Saving…" : `Save ${dirtyCount > 0 ? dirtyCount : ""} Changes`}
        </button>
      </div>

      {saved > 0 && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-sm text-green-800">
          <CheckCircle size={14} />
          {saved} service{saved > 1 ? "s" : ""} updated successfully.
        </div>
      )}

      {/* Info bar */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-800 flex flex-wrap gap-4">
        <span>Labor rate: <strong>{fmt(fullyLoadedRate)}/hr</strong></span>
        <span>Overhead: <strong>{fmt(overheadPerHour)}/hr</strong></span>
        <span>Target margin: <strong>{(margin * 100).toFixed(0)}%</strong></span>
        <span className="text-blue-600 text-xs">Formula: (parts + hours×{fmt(fullyLoadedRate + overheadPerHour)}) ÷ {((1 - margin - commission - payFee) * 100).toFixed(1)}%</span>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search services…"
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
        />
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
        >
          {categories.map((c) => (
            <option key={c} value={c}>{c === "ALL" ? "All categories" : c}</option>
          ))}
        </select>
      </div>

      {/* Table by category */}
      {Object.entries(grouped).map(([cat, catRows]) => (
        <div key={cat} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <button
            onClick={() => setCollapsed((p) => ({ ...p, [cat]: !p[cat] }))}
            className="w-full flex items-center justify-between px-5 py-3 bg-gray-50 border-b border-gray-200 hover:bg-gray-100 transition-colors"
          >
            <div className="flex items-center gap-2">
              {collapsed[cat] ? <ChevronRight size={14} className="text-gray-500" /> : <ChevronDown size={14} className="text-gray-500" />}
              <span className="font-semibold text-sm text-gray-800">{cat}</span>
              <span className="text-xs text-gray-400">({catRows.length})</span>
            </div>
            <span className="text-xs text-gray-400">
              {catRows.filter((r) => r.hours > 0).length}/{catRows.length} configured
            </span>
          </button>

          {!collapsed[cat] && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-xs text-gray-500 uppercase tracking-wide">
                    <th className="text-left px-5 py-2.5 font-medium">Service</th>
                    <th className="text-center px-3 py-2.5 font-medium w-24">Hours</th>
                    <th className="text-center px-3 py-2.5 font-medium w-28">Parts ($)</th>
                    <th className="text-right px-3 py-2.5 font-medium w-28">Cost</th>
                    <th className="text-right px-3 py-2.5 font-medium w-32">Recommended</th>
                    <th className="text-right px-5 py-2.5 font-medium w-28">Current</th>
                    <th className="text-center px-3 py-2.5 font-medium w-16">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {catRows.map((r) => {
                    const totalCost =
                      r.parts + r.hours * fullyLoadedRate + r.hours * overheadPerHour;
                    const isConfigured = r.hours > 0;
                    const isBelowCost = r.price > 0 && r.price < totalCost;
                    const curMargin = r.price > 0 ? (r.price - totalCost) / r.price : null;
                    const isBelowTarget = curMargin !== null && curMargin < margin && !isBelowCost;
                    const isGood = curMargin !== null && curMargin >= margin;

                    return (
                      <tr key={r.id} className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${r.dirty ? "bg-blue-50/40" : ""}`}>
                        <td className="px-5 py-2.5 text-gray-900 font-medium text-xs max-w-xs">
                          {r.name}
                          {r.dirty && <span className="ml-1.5 text-[10px] text-blue-600 font-normal">● modified</span>}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="number"
                            min="0"
                            step="0.25"
                            value={r.hours || ""}
                            onChange={(e) => update(r.id, "hours", parseFloat(e.target.value) || 0)}
                            placeholder="0"
                            className="w-20 text-center border border-gray-300 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={r.parts || ""}
                            onChange={(e) => update(r.id, "parts", parseFloat(e.target.value) || 0)}
                            placeholder="0"
                            className="w-24 text-center border border-gray-300 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right text-xs text-gray-500">
                          {isConfigured ? fmt(totalCost) : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {isConfigured ? (
                            <span className="text-xs font-semibold text-[#1B3FA8]">{fmt(r.recommended)}</span>
                          ) : (
                            <span className="text-xs text-gray-300">—</span>
                          )}
                        </td>
                        <td className="px-5 py-2.5 text-right text-xs text-gray-700">
                          {r.price > 0 ? fmt(r.price) : <span className="text-gray-300">—</span>}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          {!isConfigured ? (
                            <span className="text-gray-300">·</span>
                          ) : isBelowCost ? (
                            <AlertTriangle size={13} className="text-red-500 mx-auto" title="Below cost" />
                          ) : isBelowTarget ? (
                            <TrendingUp size={13} className="text-amber-500 mx-auto" title="Below target margin" />
                          ) : isGood ? (
                            <CheckCircle size={13} className="text-green-500 mx-auto" title="On target" />
                          ) : (
                            <span className="text-gray-300">·</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}

      {filtered.length === 0 && (
        <div className="text-center py-16 text-gray-400 text-sm">No services found.</div>
      )}

      {dirtyCount > 0 && (
        <div className="sticky bottom-4 flex justify-center">
          <button
            onClick={saveAll}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 bg-[#1B3FA8] text-white font-semibold rounded-xl shadow-lg hover:bg-[#163490] disabled:opacity-50 transition-colors"
          >
            {saving ? <RefreshCw size={15} className="animate-spin" /> : <Save size={15} />}
            {saving ? "Saving…" : `Apply ${dirtyCount} price update${dirtyCount > 1 ? "s" : ""} to pricebook`}
          </button>
        </div>
      )}
    </div>
  );
}
