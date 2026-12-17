"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2, MapPin, Home, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const PROPERTY_TYPES = [
  { value: "SINGLE_FAMILY", label: "Single-Family House", icon: "🏠" },
  { value: "APARTMENT",     label: "Apartment",           icon: "🏢" },
  { value: "TOWNHOUSE",     label: "Townhouse",           icon: "🏘️" },
  { value: "CONDO",         label: "Condo",               icon: "🏙️" },
  { value: "DUPLEX",        label: "Duplex",              icon: "🏡" },
  { value: "MULTI_FAMILY",  label: "Multi-Family",        icon: "🏗️" },
  { value: "OTHER",         label: "Other",               icon: "📍" },
];

const US_STATES = ["AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"];

const inputCls = "w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:border-[#F97316]/60 bg-white";

export default function NewPropertyPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    propertyType: "SINGLE_FAMILY",
    propertyName: "",
    internalRef: "",
    address: "",
    unit: "",
    city: "",
    state: "NC",
    zipCode: "",
    sqft: "",
    bedrooms: "",
    bathrooms: "",
    floors: "",
    hasGarage: false,
    notes: "",
  });

  const set = (k: keyof typeof form, v: string | boolean) =>
    setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/pm/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          sqft:      form.sqft ? Number(form.sqft) : undefined,
          bedrooms:  form.bedrooms ? Number(form.bedrooms) : undefined,
          bathrooms: form.bathrooms ? Number(form.bathrooms) : undefined,
          floors:    form.floors ? Number(form.floors) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Failed to create property."); return; }
      router.push(`/pm-portal/properties?added=${data.property.id}`);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link href="/pm-portal/properties" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-700 text-sm font-semibold mb-4">
          <ArrowLeft size={14} /> My Properties
        </Link>
        <h1 className="text-2xl font-black text-[#0A1628]">Add a Property</h1>
        <p className="text-slate-400 text-sm">Register a new rental unit to your portfolio.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Type */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-black text-[#0A1628] mb-4 flex items-center gap-2"><Building2 size={17} className="text-[#F97316]" /> Property Type</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PROPERTY_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => set("propertyType", t.value)}
                className={cn(
                  "flex flex-col items-center gap-1.5 p-3 rounded-xl border text-sm font-semibold transition-colors",
                  form.propertyType === t.value
                    ? "bg-[#F97316]/10 border-[#F97316] text-[#F97316]"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-400"
                )}
              >
                <span className="text-xl">{t.icon}</span>
                <span className="text-xs leading-tight text-center">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Address */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-black text-[#0A1628] flex items-center gap-2"><MapPin size={17} className="text-[#F97316]" /> Property Address</h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5">Property Name <span className="text-slate-400 font-normal">(optional)</span></label>
              <input value={form.propertyName} onChange={(e) => set("propertyName", e.target.value)} placeholder="e.g. Oak Street House" className={inputCls} />
            </div>
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5">Internal Reference <span className="text-slate-400 font-normal">(optional)</span></label>
              <input value={form.internalRef} onChange={(e) => set("internalRef", e.target.value)} placeholder="e.g. PROP-042" className={inputCls} />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 text-xs font-bold mb-1.5">Street Address *</label>
            <input required value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="123 Oak Street" className={inputCls} />
          </div>

          <div className="grid grid-cols-4 gap-3">
            <div className="col-span-2">
              <label className="block text-slate-600 text-xs font-bold mb-1.5">City *</label>
              <input required value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Jacksonville" className={inputCls} />
            </div>
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5">State *</label>
              <select required value={form.state} onChange={(e) => set("state", e.target.value)} className={inputCls}>
                {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5">ZIP *</label>
              <input required value={form.zipCode} onChange={(e) => set("zipCode", e.target.value)} placeholder="28540" className={inputCls} />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 text-xs font-bold mb-1.5">Unit / Apt # <span className="text-slate-400 font-normal">(optional)</span></label>
            <input value={form.unit} onChange={(e) => set("unit", e.target.value)} placeholder="Apt 2B" className={inputCls} />
          </div>
        </div>

        {/* Details */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-black text-[#0A1628] flex items-center gap-2"><Home size={17} className="text-[#F97316]" /> Property Details</h2>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5">Sq. Footage</label>
              <input type="number" min="1" value={form.sqft} onChange={(e) => set("sqft", e.target.value)} placeholder="1,200" className={inputCls} />
            </div>
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5">Bedrooms</label>
              <input type="number" min="0" max="20" value={form.bedrooms} onChange={(e) => set("bedrooms", e.target.value)} placeholder="3" className={inputCls} />
            </div>
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5">Bathrooms</label>
              <input type="number" min="0" max="20" step="0.5" value={form.bathrooms} onChange={(e) => set("bathrooms", e.target.value)} placeholder="2" className={inputCls} />
            </div>
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5">Floors</label>
              <input type="number" min="1" max="10" value={form.floors} onChange={(e) => set("floors", e.target.value)} placeholder="1" className={inputCls} />
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.hasGarage}
              onChange={(e) => set("hasGarage", e.target.checked)}
              className="w-4 h-4 accent-[#F97316]"
            />
            <span className="text-slate-600 text-sm font-semibold">Property has a garage</span>
          </label>

          <div>
            <label className="block text-slate-600 text-xs font-bold mb-1.5">Additional Notes <span className="text-slate-400 font-normal">(optional)</span></label>
            <textarea
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              rows={3}
              placeholder="Access instructions, special conditions, etc."
              className={cn(inputCls, "resize-none")}
            />
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-600 text-sm">{error}</div>
        )}

        <div className="flex gap-3">
          <Link href="/pm-portal/properties" className="flex-1 flex items-center justify-center py-3.5 border border-slate-200 hover:border-slate-400 text-slate-600 font-bold text-sm rounded-xl transition-colors">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading || !form.address || !form.city || !form.zipCode}
            className="flex-1 flex items-center justify-center gap-2 bg-[#F97316] hover:bg-[#ea6a0a] disabled:opacity-50 text-white font-black py-3.5 rounded-xl transition-colors text-sm"
          >
            {loading ? "Saving…" : (<><CheckCircle size={16} /> Save Property</>)}
          </button>
        </div>
      </form>
    </div>
  );
}
