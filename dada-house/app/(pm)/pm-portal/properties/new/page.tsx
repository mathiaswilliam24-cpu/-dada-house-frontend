"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Building2, MapPin, Home, CheckCircle, Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

const PROPERTY_TYPES = [
  { value: "SINGLE_FAMILY", label: "Single-Family House", icon: "/property-type-icons/single-family-house.webp" },
  { value: "APARTMENT",     label: "Apartment",           icon: "/property-type-icons/apartment.webp" },
  { value: "TOWNHOUSE",     label: "Townhouse",           icon: "/property-type-icons/townhouse.webp" },
  { value: "CONDO",         label: "Condo",               icon: "/property-type-icons/condo.webp" },
  { value: "DUPLEX",        label: "Duplex",              icon: "/property-type-icons/duplex.webp" },
  { value: "MULTI_FAMILY",  label: "Multi-Family",        icon: "/property-type-icons/multi-family.webp" },
  { value: "OTHER",         label: "Other",               icon: "/property-type-icons/other.webp" },
];

const US_STATES = ["AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"];

const inputCls = "w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:border-[#F97316]/60 bg-white";

declare global {
  interface Window { google: any; initGoogleMaps: () => void; }
}

export default function NewPropertyPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [error, setError] = useState("");
  const [hasStreetView, setHasStreetView] = useState(false);
  const addressInputRef = useRef<HTMLInputElement>(null);
  const streetViewRef = useRef<HTMLDivElement>(null);
  const autocompleteRef = useRef<any>(null);
  const panoramaRef = useRef<any>(null);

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

  const lookupRentcast = useCallback(async (address: string, city: string, state: string, zipCode: string) => {
    setLookingUp(true);
    try {
      const params = new URLSearchParams({ address, city, state, zipCode });
      const res = await fetch(`/api/pm/property-lookup?${params}`);
      if (!res.ok) return;
      const data = await res.json();
      setForm((f) => ({
        ...f,
        sqft:      data.sqft      ? String(data.sqft)      : f.sqft,
        bedrooms:  data.bedrooms  ? String(data.bedrooms)  : f.bedrooms,
        bathrooms: data.bathrooms ? String(data.bathrooms) : f.bathrooms,
      }));
    } catch {
      // silent — user fills manually
    } finally {
      setLookingUp(false);
    }
  }, []);

  const initAutocomplete = useCallback(() => {
    if (!addressInputRef.current || !window.google) return;
    autocompleteRef.current = new window.google.maps.places.Autocomplete(
      addressInputRef.current,
      { types: ["address"], componentRestrictions: { country: "us" } }
    );
    autocompleteRef.current.addListener("place_changed", () => {
      const place = autocompleteRef.current.getPlace();
      if (!place.address_components) return;

      let streetNumber = "", route = "", city = "", state = "", zip = "";
      for (const c of place.address_components) {
        if (c.types.includes("street_number"))               streetNumber = c.long_name;
        if (c.types.includes("route"))                       route        = c.short_name;
        if (c.types.includes("locality"))                    city         = c.long_name;
        if (c.types.includes("administrative_area_level_1")) state        = c.short_name;
        if (c.types.includes("postal_code"))                 zip          = c.long_name;
      }

      const streetAddress = `${streetNumber} ${route}`.trim();
      const fullAddress = place.formatted_address ?? streetAddress;

      setForm((f) => ({
        ...f,
        address: streetAddress,
        city,
        state: state || f.state,
        zipCode: zip,
      }));

      // Street View via StreetViewService (uses Maps JS API — no extra API to enable)
      const sv = new window.google.maps.StreetViewService();
      sv.getPanorama(
        { location: place.geometry?.location, radius: 50, preference: window.google.maps.StreetViewPreference.NEAREST },
        (data: any, status: any) => {
          if (status === "OK" && data?.location?.pano) {
            setHasStreetView(true);
            setTimeout(() => {
              if (!streetViewRef.current) return;
              panoramaRef.current = new window.google.maps.StreetViewPanorama(streetViewRef.current, {
                pano: data.location.pano,
                pov: { heading: 34, pitch: 10 },
                zoom: 1,
                disableDefaultUI: true,
                clickToGo: false,
                scrollwheel: false,
              });
            }, 100);
          } else {
            setHasStreetView(false);
          }
        }
      );

      // Rentcast lookup
      if (streetAddress && city && state && zip) {
        lookupRentcast(streetAddress, city, state, zip);
      }
    });
  }, [lookupRentcast]);

  useEffect(() => {
    if (window.google?.maps?.places) { initAutocomplete(); return; }
    window.initGoogleMaps = initAutocomplete;
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_KEY}&libraries=places&callback=initGoogleMaps`;
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
  }, [initAutocomplete]);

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
          sqft:      form.sqft      ? Number(form.sqft)      : undefined,
          bedrooms:  form.bedrooms  ? Number(form.bedrooms)  : undefined,
          bathrooms: form.bathrooms ? Number(form.bathrooms) : undefined,
          floors:    form.floors    ? Number(form.floors)    : undefined,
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
      <div>
        <Link href="/pm-portal/properties" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-700 text-sm font-semibold mb-4">
          <ArrowLeft size={14} /> My Properties
        </Link>
        <h1 className="text-2xl font-black text-[#0A1628]">Add a Property</h1>
        <p className="text-slate-400 text-sm">Register a new rental unit to your portfolio.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Property Type */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-black text-[#0A1628] mb-4 flex items-center gap-2">
            <Building2 size={17} className="text-[#F97316]" /> Property Type
          </h2>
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
                <Image src={t.icon} alt={t.label} width={56} height={56} className="object-contain" />
                <span className="text-xs leading-tight text-center">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Address with autocomplete */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-black text-[#0A1628] flex items-center gap-2">
            <MapPin size={17} className="text-[#F97316]" /> Property Address
          </h2>

          {/* Street View preview */}
          {hasStreetView && (
            <div className="relative rounded-xl overflow-hidden border border-slate-200 h-44 bg-slate-100">
              <div ref={streetViewRef} className="w-full h-full" />
              {lookingUp && (
                <div className="absolute inset-0 bg-white/70 flex items-center justify-center gap-2 text-sm font-semibold text-[#F97316]">
                  <Loader2 size={16} className="animate-spin" />
                  Looking up property data…
                </div>
              )}
            </div>
          )}

          {/* Rentcast auto-fill indicator */}
          {!lookingUp && (form.sqft || form.bedrooms) && (
            <div className="flex items-center gap-2 text-xs text-emerald-600 font-semibold bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              <Sparkles size={13} /> Property data auto-filled from public records
            </div>
          )}

          <div>
            <label className="block text-slate-600 text-xs font-bold mb-1.5">Street Address *</label>
            <input
              ref={addressInputRef}
              required
              value={form.address}
              onChange={(e) => set("address", e.target.value)}
              placeholder="Start typing an address…"
              className={inputCls}
              autoComplete="off"
            />
            <p className="text-slate-400 text-xs mt-1">Select from the dropdown — Google will auto-fill city, state & ZIP</p>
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

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5">Unit / Apt # <span className="text-slate-400 font-normal">(optional)</span></label>
              <input value={form.unit} onChange={(e) => set("unit", e.target.value)} placeholder="Apt 2B" className={inputCls} />
            </div>
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5">Property Name <span className="text-slate-400 font-normal">(optional)</span></label>
              <input value={form.propertyName} onChange={(e) => set("propertyName", e.target.value)} placeholder="e.g. Oak Street House" className={inputCls} />
            </div>
          </div>
        </div>

        {/* Property Details — auto-filled by Rentcast */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-black text-[#0A1628] flex items-center gap-2">
            <Home size={17} className="text-[#F97316]" /> Property Details
            {lookingUp && <Loader2 size={14} className="animate-spin text-[#F97316] ml-1" />}
          </h2>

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
            <label className="block text-slate-600 text-xs font-bold mb-1.5">Internal Reference <span className="text-slate-400 font-normal">(optional)</span></label>
            <input value={form.internalRef} onChange={(e) => set("internalRef", e.target.value)} placeholder="e.g. PROP-042" className={inputCls} />
          </div>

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
