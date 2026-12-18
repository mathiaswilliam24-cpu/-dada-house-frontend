"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Home, Package, ClipboardList, Key, Calendar, Plus, Check,
  ChevronRight, ChevronLeft, AlertCircle, Sparkles, Loader2,
} from "lucide-react";

type Property = { id: string; address: string; city: string; state: string; type: string; sqft: number | null };
type PkgItem = { description: string };
type Pkg = { id: string; name: string; description: string | null; basePrice: number; maxSqft: number | null; items: PkgItem[] };
type Addon = { id: string; name: string; description: string | null; basePrice: number };

const STEPS = [
  { label: "Property", icon: Home },
  { label: "Service", icon: Package },
  { label: "Condition", icon: ClipboardList },
  { label: "Access", icon: Key },
  { label: "Schedule", icon: Calendar },
  { label: "Add-ons", icon: Plus },
  { label: "Confirm", icon: Check },
];

const inputCls = "w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:border-[#F97316]/60 bg-white";

function BookingWizardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedPropertyId = searchParams.get("propertyId");

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [properties, setProperties] = useState<Property[]>([]);
  const [packages, setPackages] = useState<Pkg[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);

  const [selectedPropertyId, setSelectedPropertyId] = useState(preselectedPropertyId ?? "");
  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [conditionNotes, setConditionNotes] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("09:00");

  // AI assessment state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiRec, setAiRec] = useState<{ recommendedPackage: string; reasoning: string; keyNotes: string[] } | null>(null);

  async function runAiAssess() {
    if (!selectedProperty) return;
    setAiLoading(true); setAiRec(null);
    try {
      const res = await fetch("/api/pm/ai-assess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyType: selectedProperty.type,
          squareFootage: selectedProperty.sqft,
          notes: conditionNotes || undefined,
        }),
      });
      const data = await res.json();
      if (data.recommendedPackage) setAiRec(data);
    } catch { /* ignore */ }
    finally { setAiLoading(false); }
  }

  // Promo code state
  const [promoInput, setPromoInput] = useState("");
  const [promoId, setPromoId] = useState<string | null>(null);
  const [promoLabel, setPromoLabel] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoChecking, setPromoChecking] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch("/api/pm/properties").then((r) => r.json()),
      fetch("/api/pm/packages").then((r) => r.json()),
      fetch("/api/pm/addons").then((r) => r.json()),
    ]).then(([pd, pkd, ad]) => {
      setProperties(pd.properties ?? []);
      setPackages(pkd.packages ?? []);
      setAddons(ad.addons ?? []);
      setLoading(false);
    });
  }, []);

  const selectedProperty = properties.find((p) => p.id === selectedPropertyId);
  const selectedPackage = packages.find((p) => p.id === selectedPackageId);

  function isPkgCompatible(pkg: Pkg) {
    if (!selectedProperty?.sqft || !pkg.maxSqft) return true;
    return selectedProperty.sqft <= pkg.maxSqft;
  }
  const selectedAddonObjects = addons.filter((a) => selectedAddonIds.includes(a.id));
  const addonsTotal = selectedAddonObjects.reduce((s, a) => s + a.basePrice, 0);
  const subtotalBeforeDiscount = (selectedPackage?.basePrice ?? 0) + addonsTotal;
  const total = Math.max(0, subtotalBeforeDiscount - discountAmount);

  async function applyPromo() {
    if (!promoInput.trim()) return;
    setPromoChecking(true);
    setPromoError(null);
    try {
      const res = await fetch("/api/pm/promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoInput.trim(), orderAmount: subtotalBeforeDiscount }),
      });
      const data = await res.json();
      if (data.valid) {
        setPromoId(data.promoId);
        setDiscountAmount(data.discountAmount);
        setPromoLabel(`${promoInput.toUpperCase()} (−$${data.discountAmount.toFixed(2)})`);
      } else {
        setPromoError(data.error ?? "Invalid code");
        setPromoId(null); setDiscountAmount(0); setPromoLabel(null);
      }
    } catch {
      setPromoError("Could not validate code. Try again.");
    } finally {
      setPromoChecking(false);
    }
  }

  function clearPromo() {
    setPromoInput(""); setPromoId(null); setDiscountAmount(0); setPromoLabel(null); setPromoError(null);
  }

  function canProceed() {
    if (step === 0) return !!selectedPropertyId;
    if (step === 1) return !!selectedPackageId;
    if (step === 4) return !!preferredDate && !!preferredTime;
    return true;
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/pm/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: selectedPropertyId,
          packageId: selectedPackageId,
          addonIds: selectedAddonIds,
          preferredDate,
          preferredTime,
          conditionNotes: conditionNotes || undefined,
          promoId: promoId ?? undefined,
          discountAmount: discountAmount > 0 ? discountAmount : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "An error occurred"); setSubmitting(false); return; }
      router.push(`/pm-portal/jobs/${data.booking.id}?booked=1`);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  if (loading) return <div className="text-center py-16 text-slate-400 text-sm">Loading booking form…</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0A1628]">Book a Service</h1>
        <p className="text-slate-400 text-sm">Step {step + 1} of {STEPS.length}</p>
      </div>

      <div className="flex gap-1">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className={`flex-1 h-1.5 rounded-full ${i <= step ? "bg-[#F97316]" : "bg-slate-100"}`} />
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="font-black text-[#0A1628] flex items-center gap-2"><Home size={16} className="text-[#F97316]" /> Select a Property</h2>
            {properties.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-slate-400 text-sm">No properties added yet.</p>
                <a href="/pm-portal/properties/new" className="text-[#F97316] text-sm font-bold mt-1 inline-block">Add a property →</a>
              </div>
            ) : (
              <ul className="space-y-2">
                {properties.map((p) => (
                  <li
                    key={p.id}
                    onClick={() => setSelectedPropertyId(p.id)}
                    className={`cursor-pointer border-2 rounded-xl p-4 transition-colors ${selectedPropertyId === p.id ? "border-[#F97316] bg-orange-50" : "border-slate-200 hover:border-slate-300"}`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-slate-800 text-sm">{p.address}</p>
                        <p className="text-slate-400 text-xs">{p.city}, {p.state} · {p.type.replace("_", " ")}</p>
                      </div>
                      {selectedPropertyId === p.id && <Check size={16} className="text-[#F97316]" />}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-black text-[#0A1628] flex items-center gap-2"><Package size={16} className="text-[#F97316]" /> Select a Service Package</h2>
              {selectedProperty && (
                <button onClick={runAiAssess} disabled={aiLoading}
                  className="flex items-center gap-1.5 text-xs bg-purple-50 border border-purple-200 text-purple-700 px-3 py-1.5 rounded-xl font-bold hover:bg-purple-100 disabled:opacity-50">
                  {aiLoading ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                  AI Recommend
                </button>
              )}
            </div>
            {aiRec && (
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 text-sm">
                <p className="font-bold text-purple-800 flex items-center gap-1.5"><Sparkles size={13} /> AI Recommendation: <span className="text-[#F97316]">{aiRec.recommendedPackage}</span></p>
                <p className="text-purple-700 text-xs mt-1">{aiRec.reasoning}</p>
                {aiRec.keyNotes.length > 0 && (
                  <ul className="mt-2 space-y-0.5">
                    {aiRec.keyNotes.map((n, i) => <li key={i} className="text-xs text-purple-600 flex items-start gap-1"><span className="mt-0.5">•</span>{n}</li>)}
                  </ul>
                )}
              </div>
            )}
            {packages.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-8">No packages available. Contact DADA HOUSE to set up packages.</p>
            ) : (
              <ul className="space-y-3">
                {packages.map((pkg) => {
                  const compatible = isPkgCompatible(pkg);
                  const selected = selectedPackageId === pkg.id;
                  return (
                    <li
                      key={pkg.id}
                      onClick={() => compatible && setSelectedPackageId(pkg.id)}
                      className={`border-2 rounded-xl p-4 transition-colors ${
                        !compatible
                          ? "opacity-50 cursor-not-allowed border-slate-200 bg-slate-50"
                          : selected
                          ? "cursor-pointer border-[#F97316] bg-orange-50"
                          : "cursor-pointer border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-black text-slate-800 text-sm">{pkg.name}</p>
                            {pkg.maxSqft && (
                              <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-semibold">
                                Max {pkg.maxSqft.toLocaleString()} sqft
                              </span>
                            )}
                            {selected && <Check size={14} className="text-[#F97316]" />}
                          </div>
                          {!compatible && selectedProperty?.sqft && (
                            <p className="text-xs text-amber-600 font-semibold mt-1">
                              Your property ({selectedProperty.sqft.toLocaleString()} sqft) exceeds this package&apos;s limit — choose a larger package below.
                            </p>
                          )}
                          {pkg.description && <p className="text-slate-400 text-xs mt-0.5">{pkg.description}</p>}
                          {pkg.items.length > 0 && (
                            <ul className="mt-2 space-y-0.5">
                              {pkg.items.map((item, i) => (
                                <li key={i} className="text-xs text-slate-500 flex items-center gap-1.5">
                                  <Check size={10} className="text-[#F97316] shrink-0" /> {item.description}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <p className={`font-black text-lg ${compatible ? "text-[#F97316]" : "text-slate-400"}`}>${pkg.basePrice}</p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="font-black text-[#0A1628] flex items-center gap-2"><ClipboardList size={16} className="text-[#F97316]" /> Property Condition</h2>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5">Describe the current condition (optional)</label>
              <textarea
                value={conditionNotes}
                onChange={(e) => setConditionNotes(e.target.value)}
                rows={4}
                placeholder="e.g. Recently vacated, light cleaning needed, some wall scuffs in bedroom 2…"
                className={inputCls}
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-black text-[#0A1628] flex items-center gap-2"><Key size={16} className="text-[#F97316]" /> Access Instructions</h2>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-700">
              Access codes are encrypted and only visible to the assigned technician. Never shared in emails or public reports.
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5">Entry Instructions (optional)</label>
              <textarea
                rows={4}
                placeholder="e.g. Key under welcome mat, door code 1234, ring bell twice…"
                className={inputCls}
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="font-black text-[#0A1628] flex items-center gap-2"><Calendar size={16} className="text-[#F97316]" /> Schedule</h2>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5">Preferred Date *</label>
              <input
                type="date"
                min={new Date(Date.now() + 86400000).toISOString().split("T")[0]}
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5">Preferred Time</label>
              <select value={preferredTime} onChange={(e) => setPreferredTime(e.target.value)} className={inputCls}>
                {["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"].map((t) => (
                  <option key={t} value={t}>{t.replace(":", "h")}{parseInt(t) < 12 ? " AM" : " PM"}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="font-black text-[#0A1628] flex items-center gap-2"><Plus size={16} className="text-[#F97316]" /> Optional Add-ons</h2>
            {addons.length === 0 ? (
              <p className="text-slate-400 text-sm">No add-ons available currently.</p>
            ) : (
              <ul className="space-y-2">
                {addons.map((a) => {
                  const sel = selectedAddonIds.includes(a.id);
                  return (
                    <li
                      key={a.id}
                      onClick={() => setSelectedAddonIds((prev) => sel ? prev.filter((x) => x !== a.id) : [...prev, a.id])}
                      className={`cursor-pointer border-2 rounded-xl p-3 flex items-center justify-between gap-3 transition-colors ${sel ? "border-[#F97316] bg-orange-50" : "border-slate-200 hover:border-slate-300"}`}
                    >
                      <div>
                        <p className="font-bold text-slate-800 text-sm">{a.name}</p>
                        {a.description && <p className="text-slate-400 text-xs">{a.description}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-black text-[#F97316] text-sm">+${a.basePrice}</span>
                        {sel && <Check size={14} className="text-[#F97316]" />}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <h2 className="font-black text-[#0A1628] flex items-center gap-2"><Check size={16} className="text-[#F97316]" /> Confirm Booking</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Property</span>
                <span className="font-bold text-slate-800">{selectedProperty?.address}, {selectedProperty?.city}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Service</span>
                <span className="font-bold text-slate-800">{selectedPackage?.name}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Date</span>
                <span className="font-bold text-slate-800">{preferredDate} at {preferredTime}</span>
              </div>
              {selectedAddonObjects.length > 0 && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Add-ons</span>
                  <span className="font-bold text-slate-800">{selectedAddonObjects.map((a) => a.name).join(", ")}</span>
                </div>
              )}
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Base price</span>
                <span className="font-bold text-slate-800">${selectedPackage?.basePrice.toFixed(2)}</span>
              </div>
              {addonsTotal > 0 && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Add-ons total</span>
                  <span className="font-bold text-slate-800">+${addonsTotal.toFixed(2)}</span>
                </div>
              )}

              {/* Promo code */}
              <div className="py-2 border-b border-slate-100">
                {promoLabel ? (
                  <div className="flex items-center justify-between">
                    <span className="text-green-600 text-xs font-bold">🎟 {promoLabel}</span>
                    <button onClick={clearPromo} className="text-xs text-slate-400 hover:text-red-500 underline">Remove</button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500">Promo Code (optional)</label>
                    <div className="flex gap-2">
                      <input
                        value={promoInput}
                        onChange={e => { setPromoInput(e.target.value.toUpperCase()); setPromoError(null); }}
                        placeholder="ENTER CODE"
                        className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#F97316] uppercase"
                      />
                      <button
                        onClick={applyPromo}
                        disabled={promoChecking || !promoInput.trim()}
                        className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white font-bold px-4 py-2 rounded-xl text-xs"
                      >
                        {promoChecking ? "…" : "Apply"}
                      </button>
                    </div>
                    {promoError && <p className="text-xs text-red-500">{promoError}</p>}
                  </div>
                )}
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-green-600 text-sm font-semibold">Discount</span>
                  <span className="font-bold text-green-600">−${discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between py-2">
                <span className="font-black text-[#0A1628]">Total</span>
                <span className="font-black text-[#F97316] text-lg">${total.toFixed(2)}</span>
              </div>
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 text-xs text-orange-700">
                Our team will confirm availability and contact you to arrange payment.
              </div>
            </div>
            {error && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
                <AlertCircle size={14} className="shrink-0" /> {error}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex gap-3">
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="flex items-center gap-1.5 border border-slate-200 text-slate-600 font-bold px-5 py-3 rounded-xl text-sm hover:bg-slate-50 transition-colors"
          >
            <ChevronLeft size={15} /> Back
          </button>
        )}
        <div className="flex-1" />
        {step < STEPS.length - 1 ? (
          <button
            type="button"
            disabled={!canProceed()}
            onClick={() => setStep((s) => s + 1)}
            className="flex items-center gap-1.5 bg-[#F97316] hover:bg-[#ea6a0a] disabled:opacity-40 text-white font-black px-6 py-3 rounded-xl text-sm transition-colors"
          >
            Next <ChevronRight size={15} />
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="flex items-center gap-1.5 bg-[#F97316] hover:bg-[#ea6a0a] disabled:opacity-50 text-white font-black px-6 py-3 rounded-xl text-sm transition-colors"
          >
            <Check size={15} /> {submitting ? "Submitting…" : "Confirm Booking"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function BookPage() {
  return (
    <Suspense fallback={<div className="text-center py-16 text-slate-400 text-sm">Loading…</div>}>
      <BookingWizardInner />
    </Suspense>
  );
}
