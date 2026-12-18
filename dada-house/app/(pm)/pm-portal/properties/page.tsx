"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Building2, Plus, Search, Bed, Bath, Square, MapPin,
  CalendarPlus, Edit, Trash2, ChevronDown,
  X, ChevronLeft, ChevronRight, Check, Loader2, AlertCircle,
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

const SERVICE_TYPES = [
  { label: "Air Conditioning Repair",           hvac: true,  makeReady: false },
  { label: "Air Conditioning Installation",     hvac: true,  makeReady: false },
  { label: "HVAC Tune-Up",                      hvac: true,  makeReady: false },
  { label: "Heating Repair",                    hvac: true,  makeReady: false },
  { label: "Heating Installation",              hvac: true,  makeReady: false },
  { label: "Make-Ready Essential ($879)",       hvac: false, makeReady: true  },
  { label: "Make-Ready Pro ($1,249)",           hvac: false, makeReady: true  },
  { label: "Elite Make-Ready ($1,799)",         hvac: false, makeReady: true  },
  { label: "Air Duct Cleaning",                 hvac: false, makeReady: false },
  { label: "Plumbing",                          hvac: false, makeReady: false },
  { label: "Handyman",                          hvac: false, makeReady: false },
  { label: "Remodeling Estimate",               hvac: false, makeReady: false },
  { label: "Exterior Cleaning",                 hvac: false, makeReady: false },
  { label: "Pressure Washing",                  hvac: false, makeReady: false },
  { label: "HVAC Maintenance Plan ($199/yr)",   hvac: true,  makeReady: false },
  { label: "Premium Home Plan ($389/yr)",       hvac: false, makeReady: false },
  { label: "Exterior Cleaning Plan ($199)",     hvac: false, makeReady: false },
  { label: "Other",                             hvac: false, makeReady: false },
];

const HVAC_SERVICES = new Set(SERVICE_TYPES.filter((s) => s.hvac).map((s) => s.label));
const MAKE_READY_SERVICES = new Set(SERVICE_TYPES.filter((s) => s.makeReady).map((s) => s.label));

function suggestMakeReadyTier(sqft?: number): string {
  if (!sqft || sqft <= 1500) return "Make-Ready Essential ($879)";
  if (sqft <= 2500) return "Make-Ready Pro ($1,249)";
  return "Elite Make-Ready ($1,799)";
}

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
  photos: string[];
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

const inputCls =
  "w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:border-[#F97316]/60 bg-white";

// ── Booking Drawer ────────────────────────────────────────────────────────────

function BookingDrawer({
  property,
  onClose,
  onSuccess,
}: {
  property: Property;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [step, setStep] = useState(0); // 0 = service, 1 = schedule, 2 = confirm, 3 = done
  const [service, setService] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];

  function feeInfo(svc: string): { label: string; color: string } {
    if (!svc) return { label: "", color: "" };
    if (["Air Conditioning Repair","Air Conditioning Installation","Heating Repair","Heating Installation"].some((s) => svc.startsWith(s.split(" ")[0]) && svc.includes(s.split(" ")[1]))) {
      return { label: "⚠️ $89 diagnostic fee — applied to your total if you approve the repair.", color: "amber" };
    }
    if (svc === "HVAC Tune-Up") return { label: "⚠️ $89 diagnostic fee for the tune-up visit.", color: "amber" };
    if (svc.includes("HVAC Maintenance Plan")) return { label: "✅ Includes 2 tune-ups/year + 10% off repairs + $69 diagnostic fee (vs $89).", color: "green" };
    if (svc.includes("Premium Home Plan")) return { label: "✅ $389/year — 2 exterior visits: house washing, AC coil cleaning, gutter & driveway cleaning.", color: "green" };
    if (svc.includes("Exterior Cleaning Plan")) return { label: "✅ $199 flat rate — one-time, no commitment.", color: "green" };
    if (svc === "Make-Ready Essential ($879)") return { label: "✅ $879 flat rate — up to 1,500 sqft. Includes deep cleaning, paint touch-ups, minor repairs, and inspection report.", color: "green" };
    if (svc === "Make-Ready Pro ($1,249)") return { label: "✅ $1,249 flat rate — up to 2,500 sqft. Includes everything in Essential + full paint, carpet cleaning, and pressure washing.", color: "green" };
    if (svc === "Elite Make-Ready ($1,799)") return { label: "✅ $1,799 flat rate — 2,500+ sqft. White-glove service: full deep clean, appliance detailing, full paint, photo report.", color: "green" };
    if (svc === "Handyman") return { label: "✅ Flat-rate pricing by task — confirmed by technician on arrival. No diagnostic fee.", color: "green" };
    if (svc === "Remodeling Estimate") return { label: "✅ FREE on-site estimate — a project manager visits and provides a written quote. No charge.", color: "green" };
    return { label: "✅ FREE estimate — no diagnostic fee.", color: "green" };
  }

  const fee = feeInfo(service);

  const fullAddress = `${property.address}${property.unit ? ` #${property.unit}` : ""}, ${property.city}, ${property.state} ${property.zipCode}`;

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Property Manager",
          phone: "",
          address: property.address + (property.unit ? ` #${property.unit}` : ""),
          city: property.city,
          service,
          description: notes || `PM portal booking for ${fullAddress}`,
          preferredDate: date,
          preferredTime: time,
          pmPropertyId: property.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "An error occurred. Please try again."); setSubmitting(false); return; }
      setStep(3);
      onSuccess();
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Drawer */}
      <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div>
            <h2 className="font-black text-[#0A1628] text-lg">Book a Service</h2>
            <p className="text-slate-400 text-xs mt-0.5 truncate max-w-[260px]">{fullAddress}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Progress */}
        {step < 3 && (
          <div className="px-6 pt-4">
            <div className="flex gap-1.5">
              {["Service", "Schedule", "Confirm"].map((label, i) => (
                <div key={i} className="flex-1">
                  <div className={`h-1 rounded-full ${i <= step ? "bg-[#F97316]" : "bg-slate-100"}`} />
                  <p className={`text-[10px] mt-1 font-semibold ${i === step ? "text-[#F97316]" : "text-slate-400"}`}>{label}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

          {/* Step 0 — Service */}
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Type of Service *</label>
                <select
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  className={inputCls}
                >
                  <option value="">Select a service…</option>
                  <optgroup label="── Make-Ready / Tenant Turnover">
                    {SERVICE_TYPES.filter((s) => s.makeReady).map((s) => (
                      <option key={s.label} value={s.label}>{s.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="── AC & Heating">
                    {SERVICE_TYPES.filter((s) => s.hvac && !s.label.includes("Plan")).map((s) => (
                      <option key={s.label} value={s.label}>{s.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="── Maintenance Plans">
                    {SERVICE_TYPES.filter((s) => s.label.includes("Plan")).map((s) => (
                      <option key={s.label} value={s.label}>{s.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="── Other Services">
                    {SERVICE_TYPES.filter((s) => !s.hvac && !s.label.includes("Plan") && !s.makeReady).map((s) => (
                      <option key={s.label} value={s.label}>{s.label}</option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {/* Make-Ready pricing card */}
              {MAKE_READY_SERVICES.has(service) && (
                <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-xs text-orange-900 space-y-3">
                  <p className="font-bold text-sm text-orange-800">🏠 Tenant Turnover — What&apos;s Included</p>
                  <p className="text-orange-700 leading-relaxed">
                    All tiers include: deep cleaning (all rooms, bathrooms, kitchen, appliances), touch-up painting (up to 2 gallons), minor drywall repairs (up to 10 holes), and an inspection-ready photo report.
                  </p>
                  <div className="space-y-2">
                    {[
                      { name: "Essential", price: "$879",   sqft: "Up to 1,500 sqft", time: "3–5 hrs", extra: "Standard turnover, 3-bed/2-bath" },
                      { name: "Pro",       price: "$1,249", sqft: "Up to 2,500 sqft", time: "5–8 hrs", extra: "+ full paint, carpet cleaning, pressure washing" },
                      { name: "Elite",     price: "$1,799", sqft: "2,500+ sqft",       time: "8h+",    extra: "+ appliance detailing, white-glove service" },
                    ].map((tier) => {
                      const isSelected = service.includes(tier.name);
                      const isSuggested = suggestMakeReadyTier(property.sqft).includes(tier.name);
                      return (
                        <div
                          key={tier.name}
                          className={`rounded-lg p-2.5 border ${
                            isSelected
                              ? "border-orange-400 bg-white"
                              : isSuggested
                              ? "border-orange-300 bg-orange-100/50"
                              : "border-orange-200 bg-white/60"
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-orange-900">
                              Make-Ready {tier.name}
                              {isSuggested && !isSelected && (
                                <span className="ml-1.5 text-[10px] font-semibold bg-orange-200 text-orange-800 px-1.5 py-0.5 rounded-full">
                                  Suggested for this property
                                </span>
                              )}
                            </span>
                            <span className="font-black text-[#F97316]">{tier.price}</span>
                          </div>
                          <p className="text-orange-600 mt-0.5">{tier.sqft} · {tier.time} · {tier.extra}</p>
                        </div>
                      );
                    })}
                  </div>
                  {property.sqft && (
                    <p className="text-orange-600 text-[11px]">
                      📐 This property is {property.sqft.toLocaleString()} sqft — we suggest <strong>{suggestMakeReadyTier(property.sqft)}</strong>.
                    </p>
                  )}
                </div>
              )}

              {/* HVAC partnership notice */}
              {HVAC_SERVICES.has(service) && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-800 leading-relaxed">
                  <span className="font-bold block mb-1">HVAC Partnership Notice</span>
                  For AC and heating services, DADA HOUSE works in partnership with a licensed HVAC contractor who handles the contract and performs the work. DADA HOUSE coordinates the scheduling and your experience remains seamless.
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Additional Notes (optional)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  placeholder="Describe the issue or any access instructions…"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {/* Step 1 — Schedule */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Preferred Date *</label>
                <input
                  type="date"
                  min={tomorrow}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Preferred Time</label>
                <select value={time} onChange={(e) => setTime(e.target.value)} className={inputCls}>
                  {["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"].map((t) => {
                    const h = parseInt(t);
                    return (
                      <option key={t} value={t}>{h <= 12 ? `${h}:00 AM` : `${h - 12}:00 PM`}</option>
                    );
                  })}
                </select>
              </div>
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-blue-700">
                Our team will confirm the exact arrival window by text once your request is reviewed.
              </div>
            </div>
          )}

          {/* Step 2 — Confirm */}
          {step === 2 && (
            <div className="space-y-3">
              <h3 className="font-black text-[#0A1628]">Review your request</h3>
              {[
                ["Property", fullAddress],
                ["Service", service],
                ["Date", date],
                ["Time", (() => { const h = parseInt(time); return h <= 12 ? `${h}:00 AM` : `${h - 12}:00 PM`; })()],
                ...(notes ? [["Notes", notes] as [string, string]] : []),
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2 border-b border-slate-100 text-sm">
                  <span className="text-slate-500 shrink-0">{label}</span>
                  <span className="font-semibold text-slate-800 text-right">{value}</span>
                </div>
              ))}
              {fee.label && (
                <div className={`rounded-xl p-3 text-xs mt-2 ${
                  fee.color === "amber"
                    ? "bg-amber-50 border border-amber-200 text-amber-800"
                    : "bg-green-50 border border-green-200 text-green-800"
                }`}>
                  {fee.label}
                </div>
              )}
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 text-xs text-orange-700 mt-2">
                Your request will be reviewed by our dispatch team. Payment is handled after the visit.
              </div>
              {error && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" /> {error}
                </div>
              )}
            </div>
          )}

          {/* Step 3 — Done */}
          {step === 3 && (
            <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                <Check size={28} className="text-green-600" />
              </div>
              <div>
                <h3 className="font-black text-[#0A1628] text-xl">Request Submitted!</h3>
                <p className="text-slate-400 text-sm mt-1">
                  Our team will confirm the arrival window by text shortly.
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm w-full text-left space-y-1">
                <div className="flex justify-between"><span className="text-slate-500">Service</span><span className="font-semibold">{service}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Date</span><span className="font-semibold">{date}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Property</span><span className="font-semibold text-right max-w-[180px]">{property.address}</span></div>
              </div>
              <Link
                href="/pm-portal/jobs"
                className="text-[#F97316] text-sm font-bold hover:underline"
              >
                View My Jobs →
              </Link>
            </div>
          )}
        </div>

        {/* Footer */}
        {step < 3 && (
          <div className="border-t border-slate-100 px-6 py-4 flex gap-3">
            {step > 0 && (
              <button
                onClick={() => setStep((s) => s - 1)}
                className="flex items-center gap-1.5 border border-slate-200 text-slate-600 font-bold px-5 py-3 rounded-xl text-sm hover:bg-slate-50 transition-colors"
              >
                <ChevronLeft size={15} /> Back
              </button>
            )}
            <div className="flex-1" />
            {step < 2 ? (
              <button
                disabled={
                  (step === 0 && !service) ||
                  (step === 1 && !date)
                }
                onClick={() => setStep((s) => s + 1)}
                className="flex items-center gap-1.5 bg-[#F97316] hover:bg-[#ea6a0a] disabled:opacity-40 text-white font-black px-6 py-3 rounded-xl text-sm transition-colors"
              >
                Next <ChevronRight size={15} />
              </button>
            ) : (
              <button
                disabled={submitting}
                onClick={submit}
                className="flex items-center gap-2 bg-[#F97316] hover:bg-[#ea6a0a] disabled:opacity-50 text-white font-black px-6 py-3 rounded-xl text-sm transition-colors"
              >
                {submitting ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                {submitting ? "Submitting…" : "Confirm Request"}
              </button>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="border-t border-slate-100 px-6 py-4">
            <button
              onClick={onClose}
              className="w-full border border-slate-200 text-slate-600 font-bold py-3 rounded-xl text-sm hover:bg-slate-50 transition-colors"
            >
              Close
            </button>
          </div>
        )}
      </aside>
    </>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function PMProperties() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [bookingProperty, setBookingProperty] = useState<Property | null>(null);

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
    <>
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
                {/* Header — uploaded photo or Google Street View */}
                <div className="relative h-40 bg-[#0A1628] overflow-hidden">
                  <Image
                    src={
                      p.photos?.[0] ||
                      `https://maps.googleapis.com/maps/api/streetview?size=600x300&location=${encodeURIComponent(
                        `${p.address}${p.unit ? ` ${p.unit}` : ""}, ${p.city}, ${p.state} ${p.zipCode}`
                      )}&key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}`
                    }
                    alt={p.propertyName || p.address}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                  {/* Gradient overlay for text legibility */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  {/* Type badge */}
                  <span className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm text-white/80 text-xs font-semibold px-2 py-0.5 rounded-full">
                    {TYPE_LABELS[p.propertyType] ?? p.propertyType}
                  </span>
                  {/* Address overlay */}
                  <div className="absolute bottom-3 left-4 right-4">
                    <div className="text-white font-black text-sm leading-tight truncate">
                      {p.propertyName || p.address}
                    </div>
                    {p.propertyName && (
                      <div className="text-white/60 text-xs mt-0.5 truncate">{p.address}{p.unit ? ` #${p.unit}` : ""}</div>
                    )}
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
                  <button
                    onClick={() => setBookingProperty(p)}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-[#F97316] hover:bg-[#ea6a0a] text-white font-bold text-xs py-2 rounded-lg transition-colors"
                  >
                    <CalendarPlus size={12} /> Book Service
                  </button>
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

      {/* Booking Drawer */}
      {bookingProperty && (
        <BookingDrawer
          property={bookingProperty}
          onClose={() => setBookingProperty(null)}
          onSuccess={() => load()}
        />
      )}
    </>
  );
}
