"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Building2, Plus, Search, Bed, Bath, Square, MapPin,
  ArrowRight, CalendarPlus, Edit, Trash2, ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";

const PROPERTY_TYPES = [
  { value: "", label: "All Types" },
  { value: "SINGLE_FAMILY", label: "Single-Family House" },
  { value: "APARTMENT", label: "Apartment" },
  { value: "TOWNHOUSE", label: "Townhouse" },
  { value: "CONDO", label: "Condo" },
  { value: "DUPLEX", label: "Duplex" },
  { value: "MULTI_FAMILY", label: "Multi-Family" },
  { value: "OTHER", label: "Other" },
];

type Property = {
  id: string;
  propertyName?: string;
  internalRef?: string;
  propertyType: string;
  address: string;
  unit?: string;
  city: string;
  state: string;
  zipCode: string;
  sqft?: number;
  bedrooms?: number;
  bathrooms?: number;
  hasGarage: boolean;
  isActive: boolean;
  createdAt: string;
  _count: { bookings: number; units: number };
};

const TYPE_LABELS: Record<string, string> = {
  SINGLE_FAMILY: "Single-Family",
  APARTMENT: "Apartment",
  TOWNHOUSE: "Townhouse",
  CONDO: "Condo",
  DUPLEX: "Duplex",
  MULTI_FAMILY: "Multi-Family",
  OTHER: "Other",
};

export default function PMProperties() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (type) params.set("type", type);
    const res = await fetch(`/api/pm/properties?${params}`);
    const data = await res.json();
    setProperties(data.properties ?? []);
    setLoading(false);
  }, [search, type]);

  useEffect(() => { load(); }, [load]);

  async function handleDelete(id: string, address: string) {
    if (!confirm(`Remove "${address}" from your portfolio?`)) return;
    setDeleting(id);
    await fetch(`/api/pm/properties/${id}`, { method: "DELETE" });
    setProperties((prev) => prev.filter((p) => p.id !== id));
    setDeleting(null);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">My Properties</h1>
          <p className="text-slate-400 text-sm">{properties.length} propert{properties.length !== 1 ? "ies" : "y"} in your portfolio</p>
        </div>
        <Link
          href="/pm-portal/properties/new"
          className="inline-flex items-center gap-2 bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black px-5 py-3 rounded-xl transition-colors text-sm"
        >
          <Plus size={16} /> Add Property
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by address, city or reference…"
            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#F97316]/60 bg-white"
          />
        </div>
        <div className="relative">
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="appearance-none pl-4 pr-9 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#F97316]/60 bg-white min-w-[160px]"
          >
            {PROPERTY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-slate-100 rounded-2xl h-56 animate-pulse" />
          ))}
        </div>
      ) : properties.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl py-16 text-center">
          <Building2 size={40} className="text-slate-200 mx-auto mb-4" />
          <p className="text-slate-500 font-semibold mb-1">No properties yet</p>
          <p className="text-slate-400 text-sm mb-6">Add your first rental property to get started.</p>
          <Link href="/pm-portal/properties/new" className="inline-flex items-center gap-2 bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black px-6 py-3 rounded-xl text-sm transition-colors">
            <Plus size={15} /> Add Your First Property
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {properties.map((p) => (
            <div key={p.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-[#F97316]/40 hover:shadow-sm transition-all group">
              {/* Header */}
              <div className="bg-[#0A1628] px-5 py-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-white font-black text-sm leading-tight truncate">
                      {p.propertyName || p.address}
                    </div>
                    {p.propertyName && (
                      <div className="text-white/50 text-xs mt-0.5 truncate">{p.address}{p.unit ? ` #${p.unit}` : ""}</div>
                    )}
                  </div>
                  <span className="bg-white/10 text-white/70 text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0">
                    {TYPE_LABELS[p.propertyType] ?? p.propertyType}
                  </span>
                </div>
              </div>

              {/* Body */}
              <div className="p-5 space-y-3">
                <div className="flex items-center gap-1.5 text-slate-500 text-sm">
                  <MapPin size={13} className="text-[#F97316] flex-shrink-0" />
                  <span className="truncate">{p.city}, {p.state} {p.zipCode}</span>
                </div>

                <div className="flex items-center gap-4 text-sm text-slate-600">
                  {p.bedrooms != null && (
                    <span className="flex items-center gap-1"><Bed size={13} className="text-slate-400" /> {p.bedrooms} bd</span>
                  )}
                  {p.bathrooms != null && (
                    <span className="flex items-center gap-1"><Bath size={13} className="text-slate-400" /> {p.bathrooms} ba</span>
                  )}
                  {p.sqft && (
                    <span className="flex items-center gap-1"><Square size={13} className="text-slate-400" /> {p.sqft.toLocaleString()} sq ft</span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span>{p._count.bookings} booking{p._count.bookings !== 1 ? "s" : ""}</span>
                  {p.internalRef && <span className="text-slate-300">·</span>}
                  {p.internalRef && <span>Ref: {p.internalRef}</span>}
                </div>
              </div>

              {/* Actions */}
              <div className="border-t border-slate-100 px-5 py-3 flex items-center gap-2">
                <Link
                  href={`/pm-portal/book?propertyId=${p.id}`}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-[#F97316] hover:bg-[#ea6a0a] text-white font-bold text-xs py-2 rounded-lg transition-colors"
                >
                  <CalendarPlus size={12} /> Book Service
                </Link>
                <Link
                  href={`/pm-portal/properties/${p.id}`}
                  className="flex items-center justify-center gap-1 border border-slate-200 hover:border-slate-400 text-slate-500 hover:text-slate-700 text-xs font-semibold px-3 py-2 rounded-lg transition-colors"
                >
                  <Edit size={12} />
                </Link>
                <button
                  onClick={() => handleDelete(p.id, p.address)}
                  disabled={deleting === p.id}
                  className="flex items-center justify-center border border-slate-200 hover:border-red-300 text-slate-400 hover:text-red-500 px-3 py-2 rounded-lg transition-colors"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
