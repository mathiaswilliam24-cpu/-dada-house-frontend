"use client";

import { useRef, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle, ArrowLeft, ArrowRight, Loader2, Shield, Home, Droplets, Wind, Layers, Phone, FileText, PenLine, Type } from "lucide-react";
import SignatureCanvas from "react-signature-canvas";
import { calcHomePlanTier, type PropertyProfile } from "@/lib/home-plan-pricing";
import { HOME_PLAN_CONTRACT_HTML, HOME_PLAN_SIGNATURE_STATEMENT } from "@/lib/home-plan-contract-template";

type Step = 0 | 1 | 2 | 3 | 4 | 5;

interface FormState {
  firstName: string; lastName: string; email: string; phone: string;
  address: string; city: string; state: string; zipCode: string;
  privacyAccepted: boolean;
}

interface SignState {
  mode: "draw" | "type";
  typedName: string;
  signatureUrl: string;
  consent1: boolean; // read & agree to agreement
  consent2: boolean; // consent to e-signature
  consent3: boolean; // authorized to approve services
  consent4: boolean; // payment authorization
}

const EMPTY_FORM: FormState = {
  firstName: "", lastName: "", email: "", phone: "",
  address: "", city: "", state: "TX", zipCode: "",
  privacyAccepted: false,
};

const EMPTY_SIGN: SignState = {
  mode: "draw", typedName: "", signatureUrl: "",
  consent1: false, consent2: false, consent3: false, consent4: false,
};

const STEPS = ["Property Profile", "Service Address", "Your Information", "Review Agreement", "Sign Agreement", "Review & Pay"] as const;

const INCLUDES = [
  { icon: Droplets, label: "Exterior House Washing",         sub: "Siding & façade" },
  { icon: Wind,     label: "AC Condenser Coil Cleaning",     sub: "Outdoor unit" },
  { icon: Layers,   label: "Gutter Cleaning",                sub: "Full clear-out" },
  { icon: Droplets, label: "Driveway Cleaning",              sub: "Pressure washing" },
  { icon: Shield,   label: "Preventive Exterior Inspection", sub: "Written report" },
];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-bold text-slate-700 mb-1">{label}</label>
      {children}
    </div>
  );
}

const inputCls = "w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8] transition-colors";

function ChoiceCard({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all text-sm font-semibold ${selected ? "border-[#F7921A] bg-[#F7921A]/5 text-[#0A1628]" : "border-slate-200 bg-white text-slate-600 hover:border-[#F7921A]/40"}`}>
      {children}
    </button>
  );
}

/** Fill {{PLACEHOLDER}} tokens client-side for the agreement preview. */
function fillPreviewHtml(html: string, form: FormState, profile: Partial<PropertyProfile>, price: number, tier: { label: string; description: string } | null): string {
  const fmtDate = (d: Date) => d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const today = fmtDate(new Date());
  const addr = [form.address, form.city, form.state, form.zipCode].filter(Boolean).join(", ") || "________";
  const name = [form.firstName, form.lastName].filter(Boolean).join(" ") || "________";
  const floors = profile.floors === 1 ? "1-story" : profile.floors === 2 ? "2-story" : profile.floors ? "3+ story" : "________";
  const sqftLabel = profile.sqft === 750 ? "up to 1,500 sq ft" : profile.sqft === 2000 ? "1,500–2,500 sq ft" : profile.sqft === 3000 ? "2,500–3,500 sq ft" : profile.sqft ? "over 3,500 sq ft" : "________";
  const driveLabel = profile.drivewayCars === 1 ? "1-car driveway" : profile.drivewayCars === 2 ? "2-car driveway" : profile.drivewayCars ? "3+ car driveway" : "________";
  const homeProfile = tier ? tier.description : `${floors} · ${sqftLabel} · ${driveLabel}`;

  return html
    .replace(/\{\{AGREEMENT_NUMBER\}\}/g, "Will be assigned at activation")
    .replace(/\{\{AGREEMENT_DATE\}\}/g, today)
    .replace(/\{\{CUSTOMER_NAME\}\}/g, name)
    .replace(/\{\{CUSTOMER_EMAIL\}\}/g, form.email || "________")
    .replace(/\{\{CUSTOMER_PHONE\}\}/g, form.phone || "________")
    .replace(/\{\{PROPERTY_ADDRESS\}\}/g, addr)
    .replace(/\{\{PLAN_TIER\}\}/g, tier?.label ?? "________")
    .replace(/\{\{HOME_PROFILE\}\}/g, homeProfile)
    .replace(/\{\{ANNUAL_PRICE\}\}/g, price ? `$${price.toLocaleString("en-US", { minimumFractionDigits: 2 })}` : "________")
    .replace(/\{\{MEMBERSHIP_NUMBER\}\}/g, "Will be assigned at activation")
    .replace(/\{\{START_DATE\}\}/g, "Upon payment confirmation")
    .replace(/\{\{END_DATE\}\}/g, "One year from start date");
}

/** Render typed name onto a canvas and return a base64 PNG data URL. */
function typeToSignatureUrl(name: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = 500;
  canvas.height = 100;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 500, 100);
  ctx.fillStyle = "#1B3FA8";
  ctx.font = "italic 38px Georgia, 'Times New Roman', serif";
  ctx.fillText(name, 16, 66);
  return canvas.toDataURL("image/png");
}

export default function HomePlanEnrollWizard() {
  const router = useRouter();
  const params = useSearchParams();
  const cancelled = params.get("cancelled") === "1";

  const [step, setStep] = useState<Step>(0);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [profile, setProfile] = useState<Partial<PropertyProfile>>({});
  const [sign, setSign] = useState<SignState>(EMPTY_SIGN);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sigRef = useRef<SignatureCanvas>(null);

  const tier = profile.floors && profile.sqft && profile.drivewayCars
    ? calcHomePlanTier(profile as PropertyProfile)
    : null;

  const profileComplete = !!(profile.floors && profile.sqft && profile.drivewayCars);
  const needsVisit = profileComplete && tier === null;

  function setF(field: keyof FormState, value: string | boolean) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function setS(field: keyof SignState, value: string | boolean) {
    setSign(prev => ({ ...prev, [field]: value }));
  }

  /** Capture the draw signature from the canvas and store in state. */
  const captureDrawSignature = useCallback(() => {
    if (!sigRef.current || sigRef.current.isEmpty()) return;
    setS("signatureUrl", sigRef.current.toDataURL("image/png"));
  }, []);

  function canAdvance(): boolean {
    if (step === 0) return profileComplete && !needsVisit;
    if (step === 1) return !!(form.address && form.city && form.state && form.zipCode);
    if (step === 2) return !!(form.firstName && form.lastName && form.email && form.phone && form.privacyAccepted);
    if (step === 3) return true; // reading step — always allow to continue
    if (step === 4) {
      const hasSignature = sign.mode === "draw"
        ? sign.signatureUrl.length > 0
        : sign.typedName.trim().length >= 2;
      return hasSignature && sign.consent1 && sign.consent2 && sign.consent3 && sign.consent4;
    }
    return true;
  }

  function handleNext() {
    if (step === 4) {
      // Finalise the signature before advancing
      if (sign.mode === "draw") {
        if (!sigRef.current || sigRef.current.isEmpty()) return;
        const url = sigRef.current.toDataURL("image/png");
        setSign(prev => ({ ...prev, signatureUrl: url }));
      } else {
        const url = typeToSignatureUrl(sign.typedName.trim());
        setSign(prev => ({ ...prev, signatureUrl: url }));
      }
    }
    setStep(s => (s + 1) as Step);
  }

  async function handlePay() {
    if (!tier) return;
    setSubmitting(true);
    setError(null);

    // Ensure signature URL is captured (may already be set from handleNext)
    let sigUrl = sign.signatureUrl;
    if (!sigUrl) {
      if (sign.mode === "draw" && sigRef.current && !sigRef.current.isEmpty()) {
        sigUrl = sigRef.current.toDataURL("image/png");
      } else if (sign.mode === "type" && sign.typedName.trim()) {
        sigUrl = typeToSignatureUrl(sign.typedName.trim());
      }
    }
    if (!sigUrl) {
      setError("Signature is required. Please go back and sign the agreement.");
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/home-plan/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          floors: profile.floors,
          sqft: profile.sqft,
          drivewayCars: profile.drivewayCars,
          signatureUrl: sigUrl,
          signatureType: sign.mode,
          signedName: sign.mode === "type" ? sign.typedName.trim() : [form.firstName, form.lastName].filter(Boolean).join(" "),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Enrollment failed");
      window.location.href = data.checkoutUrl;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "An error occurred");
      setSubmitting(false);
    }
  }

  const priceDisplay = tier ? `$${tier.price}` : "—";
  const priceLabel = tier ? `${tier.label} Plan — $${tier.price}/year` : "Premium Home Maintenance Plan";
  const previewHtml = fillPreviewHtml(HOME_PLAN_CONTRACT_HTML, form, profile, tier?.price ?? 0, tier ?? null);

  const allConsents = sign.consent1 && sign.consent2 && sign.consent3 && sign.consent4;
  const hasSignature = sign.mode === "draw"
    ? (sign.signatureUrl.length > 0 || (sigRef.current && !sigRef.current?.isEmpty()))
    : sign.typedName.trim().length >= 2;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Top bar */}
      <div className="bg-[#0A1628] py-4 px-5">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <span className="text-white font-black text-lg">DADA HOUSE</span>
          <span className="text-slate-400 text-sm">{priceLabel}</span>
        </div>
      </div>

      {cancelled && (
        <div className="bg-amber-50 border-b border-amber-200 px-5 py-3">
          <p className="max-w-3xl mx-auto text-sm text-amber-900">
            Your enrollment was not completed. No charge was made. You can try again below.
          </p>
        </div>
      )}

      {/* Progress */}
      <div className="bg-white border-b border-slate-200 py-3 px-5">
        <div className="max-w-3xl mx-auto flex items-center gap-1.5 overflow-x-auto">
          {STEPS.map((label, i) => (
            <div key={label} className="flex items-center gap-1.5 shrink-0">
              <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                i < step ? "bg-green-100 text-green-700" :
                i === step ? "bg-[#F7921A] text-white" :
                "bg-slate-100 text-slate-400"
              }`}>
                {i < step ? <CheckCircle size={12} /> : <span>{i + 1}</span>}
                <span className="hidden sm:block">{label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`h-0.5 w-4 rounded-full ${i < step ? "bg-green-400" : "bg-slate-200"}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-5 md:px-10 py-8 pb-32">

        {/* Plan summary card — hidden on review/sign steps to save space */}
        {step <= 2 && (
          <div className="bg-white rounded-2xl border border-[#F7921A]/30 p-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Home size={16} className="text-[#F7921A]" />
                <span className="font-black text-[#0A1628] text-sm">Premium Home Maintenance Plan</span>
              </div>
              <p className="text-slate-500 text-xs">2 complete exterior visits/year · Cancel anytime</p>
              {tier && <p className="text-xs font-semibold text-[#F7921A] mt-0.5">{tier.description}</p>}
            </div>
            <div className="text-right shrink-0">
              <span className="text-3xl font-black text-[#F7921A]">{priceDisplay}</span>
              {tier && <span className="text-slate-400 text-sm">/year</span>}
            </div>
          </div>
        )}

        {/* ── STEP 0: Property Profile ── */}
        {step === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
            <div>
              <h2 className="text-xl font-black text-[#0A1628] mb-1">Tell Us About Your Property</h2>
              <p className="text-slate-500 text-sm">We use this to give you the right price for your home.</p>
            </div>

            <div>
              <p className="text-sm font-bold text-slate-700 mb-2">How many floors does your home have?</p>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map(f => (
                  <ChoiceCard key={f} selected={profile.floors === f} onClick={() => setProfile(p => ({ ...p, floors: f }))}>
                    {f === 1 ? "1 floor" : f === 2 ? "2 floors" : "3+ floors"}
                  </ChoiceCard>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-bold text-slate-700 mb-2">Approximate square footage?</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Under 1,500 sq ft", value: 750 },
                  { label: "1,500 – 2,500 sq ft", value: 2000 },
                  { label: "2,500 – 3,500 sq ft", value: 3000 },
                  { label: "Over 3,500 sq ft", value: 4000 },
                ].map(o => (
                  <ChoiceCard key={o.value} selected={profile.sqft === o.value} onClick={() => setProfile(p => ({ ...p, sqft: o.value }))}>
                    {o.label}
                  </ChoiceCard>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-bold text-slate-700 mb-2">How many cars fit in your driveway?</p>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map(c => (
                  <ChoiceCard key={c} selected={profile.drivewayCars === c} onClick={() => setProfile(p => ({ ...p, drivewayCars: c }))}>
                    {c === 1 ? "1 car" : c === 2 ? "2 cars" : "3+ cars"}
                  </ChoiceCard>
                ))}
              </div>
            </div>

            {profileComplete && (
              tier ? (
                <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                  <p className="text-sm font-black text-green-800">
                    Your plan: <span className="text-[#F7921A]">${tier.price}/year</span> — {tier.description}
                  </p>
                  <p className="text-xs text-green-600 mt-1">2 complete exterior visits per year · Cancel anytime</p>
                </div>
              ) : (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3">
                  <p className="text-sm font-black text-amber-800">Your home requires a custom quote</p>
                  <p className="text-xs text-amber-700">Homes larger than 3,500 sq ft or with 3+ floors need an on-site evaluation before we can give you a price.</p>
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <a href="tel:+18449280875"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0A1628] text-white text-sm font-bold rounded-xl">
                      <Phone size={14} /> Call (844) 928-0875
                    </a>
                    <a href="/booking"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border-2 border-[#0A1628] text-[#0A1628] text-sm font-bold rounded-xl hover:bg-[#0A1628] hover:text-white transition-colors">
                      Request a Visit
                    </a>
                  </div>
                </div>
              )
            )}

            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Each visit includes</p>
              <div className="grid grid-cols-2 gap-2">
                {INCLUDES.map(item => (
                  <div key={item.label} className="flex items-start gap-2">
                    <item.icon size={14} className="text-[#F7921A] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-slate-700">{item.label}</p>
                      <p className="text-xs text-slate-400">{item.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 1: Service Address ── */}
        {step === 1 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-xl font-black text-[#0A1628] mb-1">Service Address</h2>
            <p className="text-slate-500 text-sm mb-6">Where would you like us to perform the services?</p>
            <div className="grid grid-cols-1 gap-4">
              <Field label="Street Address">
                <input className={inputCls} placeholder="123 Main St" value={form.address} onChange={e => setF("address", e.target.value)} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="City">
                  <input className={inputCls} placeholder="Houston" value={form.city} onChange={e => setF("city", e.target.value)} />
                </Field>
                <Field label="State">
                  <select className={inputCls} value={form.state} onChange={e => setF("state", e.target.value)}>
                    <option value="TX">Texas (TX)</option>
                    <option value="NC">North Carolina (NC)</option>
                  </select>
                </Field>
              </div>
              <Field label="ZIP Code">
                <input className={inputCls} placeholder="77001" value={form.zipCode} onChange={e => setF("zipCode", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* ── STEP 2: Contact Info ── */}
        {step === 2 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-xl font-black text-[#0A1628] mb-1">Your Information</h2>
            <p className="text-slate-500 text-sm mb-6">We&apos;ll send your agreement, confirmation, and schedule updates here.</p>
            <div className="grid grid-cols-1 gap-4">
              <div className="grid grid-cols-2 gap-4">
                <Field label="First Name">
                  <input className={inputCls} placeholder="John" value={form.firstName} onChange={e => setF("firstName", e.target.value)} />
                </Field>
                <Field label="Last Name">
                  <input className={inputCls} placeholder="Smith" value={form.lastName} onChange={e => setF("lastName", e.target.value)} />
                </Field>
              </div>
              <Field label="Email Address">
                <input className={inputCls} type="email" placeholder="john@email.com" value={form.email} onChange={e => setF("email", e.target.value)} />
              </Field>
              <Field label="Phone Number">
                <input className={inputCls} type="tel" placeholder="(346) 000-0000" value={form.phone} onChange={e => setF("phone", e.target.value)} />
              </Field>
            </div>
            <div className="mt-6 pt-5 border-t border-slate-100">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="mt-0.5 w-4 h-4 accent-[#F7921A]" checked={form.privacyAccepted} onChange={e => setF("privacyAccepted", e.target.checked)} />
                <span className="text-sm text-slate-600">
                  I agree to the <a href="/privacy-policy" target="_blank" className="text-[#1B3FA8] underline">Privacy Policy</a> and to receive service-related communications from DADA HOUSE.
                </span>
              </label>
            </div>
          </div>
        )}

        {/* ── STEP 3: Review Agreement ── */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center gap-3 mb-2">
                <FileText size={20} className="text-[#1B3FA8]" />
                <h2 className="text-xl font-black text-[#0A1628]">Review Your Agreement</h2>
              </div>
              <p className="text-slate-500 text-sm mb-4">
                Please read the full Annual Home Maintenance Plan Agreement carefully before signing.
                Your name, address, and plan details have been filled in below.
              </p>
              <div className="flex items-center justify-between mb-4 p-3 bg-blue-50 border border-blue-100 rounded-xl">
                <span className="text-sm font-bold text-[#1B3FA8]">Annual Home Maintenance Plan Agreement</span>
                <span className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded-full font-semibold">{tier?.label} · {priceDisplay}/yr</span>
              </div>
              {/* Scrollable contract body */}
              <div
                className="border border-slate-200 rounded-xl overflow-y-auto bg-white"
                style={{ maxHeight: "520px", padding: "20px 24px" }}
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
              <p className="text-xs text-slate-400 mt-3 text-center">
                Scroll to read the full agreement before continuing.
              </p>
            </div>
          </div>
        )}

        {/* ── STEP 4: Sign Agreement ── */}
        {step === 4 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <PenLine size={20} className="text-[#1B3FA8]" />
                <h2 className="text-xl font-black text-[#0A1628]">Sign Your Agreement</h2>
              </div>
              <p className="text-slate-500 text-sm">Your electronic signature has the same legal effect as a handwritten signature.</p>
            </div>

            {/* Signature mode toggle */}
            <div>
              <p className="text-sm font-bold text-slate-700 mb-2">How would you like to sign?</p>
              <div className="flex gap-2">
                <button type="button"
                  onClick={() => { setS("mode", "draw"); setS("signatureUrl", ""); }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm font-bold transition-all ${sign.mode === "draw" ? "border-[#1B3FA8] bg-[#1B3FA8]/5 text-[#1B3FA8]" : "border-slate-200 text-slate-500 hover:border-[#1B3FA8]/40"}`}>
                  <PenLine size={15} /> Draw Signature
                </button>
                <button type="button"
                  onClick={() => { setS("mode", "type"); setS("signatureUrl", ""); }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm font-bold transition-all ${sign.mode === "type" ? "border-[#1B3FA8] bg-[#1B3FA8]/5 text-[#1B3FA8]" : "border-slate-200 text-slate-500 hover:border-[#1B3FA8]/40"}`}>
                  <Type size={15} /> Type Full Name
                </button>
              </div>
            </div>

            {/* Draw signature */}
            {sign.mode === "draw" && (
              <div>
                <p className="text-xs text-slate-500 mb-2">Draw your signature in the box below</p>
                <div className="border-2 border-slate-200 rounded-xl overflow-hidden bg-white relative" style={{ touchAction: "none" }}>
                  <SignatureCanvas
                    ref={sigRef}
                    penColor="#1B3FA8"
                    onEnd={captureDrawSignature}
                    canvasProps={{ className: "w-full", style: { height: 120 } }}
                  />
                  <div className="absolute bottom-2 left-3 text-xs text-slate-300 pointer-events-none select-none">Sign here</div>
                </div>
                <button type="button"
                  onClick={() => { sigRef.current?.clear(); setS("signatureUrl", ""); }}
                  className="mt-2 text-xs text-slate-400 hover:text-slate-600 underline">
                  Clear and redo
                </button>
              </div>
            )}

            {/* Type signature */}
            {sign.mode === "type" && (
              <div>
                <p className="text-xs text-slate-500 mb-2">Type your full legal name as it appears on this agreement</p>
                <input
                  className={inputCls}
                  placeholder={`${form.firstName} ${form.lastName}`.trim() || "Full Legal Name"}
                  value={sign.typedName}
                  onChange={e => setS("typedName", e.target.value)}
                />
                {sign.typedName.trim().length >= 2 && (
                  <div className="mt-3 border border-slate-200 rounded-xl px-5 py-4 bg-white">
                    <p className="text-xs text-slate-400 mb-1">Signature preview</p>
                    <p style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontStyle: "italic", fontSize: 32, color: "#1B3FA8", lineHeight: 1.2 }}>
                      {sign.typedName}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Required consents */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <p className="text-sm font-bold text-slate-700">Required acknowledgments</p>
              <p className="text-xs text-slate-500">All boxes must be checked before you can proceed.</p>

              {[
                {
                  key: "consent1" as const,
                  text: "I have read and agree to the DADA HOUSE Annual Home Maintenance Plan Agreement, including the payment terms, cancellation policy, automatic renewal terms, and limitation of liability.",
                },
                {
                  key: "consent2" as const,
                  text: "I consent to the use of electronic signatures and to the electronic delivery of this agreement and all related documents.",
                },
                {
                  key: "consent3" as const,
                  text: "I confirm that I am the owner of the property or am otherwise authorized to approve services at the stated property address.",
                },
                {
                  key: "consent4" as const,
                  text: `I authorize DADA HOUSE to charge ${priceDisplay}/year to my payment method. This plan renews automatically each year. I may cancel at any time by contacting customerservice@dada-house.com.`,
                },
              ].map(c => (
                <label key={c.key} className="flex items-start gap-3 cursor-pointer p-3 rounded-xl hover:bg-slate-50 transition-colors">
                  <input
                    type="checkbox"
                    className="mt-0.5 w-4 h-4 accent-[#F7921A] shrink-0"
                    checked={sign[c.key]}
                    onChange={e => setS(c.key, e.target.checked)}
                  />
                  <span className="text-sm text-slate-600 leading-relaxed">{c.text}</span>
                </label>
              ))}
            </div>

            {/* Status summary */}
            <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${hasSignature && allConsents ? "bg-green-50 border-green-200 text-green-800" : "bg-amber-50 border-amber-200 text-amber-800"}`}>
              {hasSignature && allConsents
                ? <><CheckCircle size={14} className="shrink-0" /> Agreement ready to sign — click &quot;Continue&quot; to proceed to payment.</>
                : <><Shield size={14} className="shrink-0" /> {!hasSignature ? "Signature required." : "All boxes must be checked."}</>
              }
            </div>
          </div>
        )}

        {/* ── STEP 5: Review & Pay ── */}
        {step === 5 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-xl font-black text-[#0A1628] mb-1">Review &amp; Complete Enrollment</h2>
            <p className="text-slate-500 text-sm mb-6">Your agreement is signed. Please confirm your details and complete payment.</p>
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-xl">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Property</p>
                <p className="text-sm font-semibold text-slate-800">
                  {profile.floors === 1 ? "1-story" : profile.floors === 2 ? "2-story" : "3+ story"} ·{" "}
                  {profile.sqft === 750 ? "Under 1,500 sq ft" : profile.sqft === 2000 ? "1,500–2,500 sq ft" : profile.sqft === 3000 ? "2,500–3,500 sq ft" : "Over 3,500 sq ft"} ·{" "}
                  {profile.drivewayCars === 1 ? "1-car" : profile.drivewayCars === 2 ? "2-car" : "3+ car"} driveway
                </p>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Service Address</p>
                <p className="text-sm font-semibold text-slate-800">{form.address}, {form.city}, {form.state} {form.zipCode}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Contact</p>
                <p className="text-sm font-semibold text-slate-800">{form.firstName} {form.lastName}</p>
                <p className="text-sm text-slate-600">{form.email} · {form.phone}</p>
              </div>
              <div className="p-4 bg-[#F7921A]/5 border border-[#F7921A]/20 rounded-xl">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Plan</p>
                <p className="text-sm font-black text-[#0A1628]">Premium Home Maintenance Plan — {tier?.label}</p>
                <p className="text-sm text-slate-600">Annual — ${tier?.price}/year · 2 visits included · Cancel anytime</p>
                {tier && <p className="text-xs text-slate-400 mt-1">{tier.description}</p>}
              </div>
              <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3">
                <CheckCircle size={16} className="text-green-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-green-800">Agreement signed electronically</p>
                  <p className="text-xs text-green-600 mt-0.5">Your signed agreement will be emailed to {form.email} after payment.</p>
                </div>
              </div>
            </div>
            <div className="mt-5 p-4 bg-blue-50 border border-blue-100 rounded-xl flex items-start gap-3">
              <Shield size={16} className="text-[#1B3FA8] shrink-0 mt-0.5" />
              <p className="text-xs text-[#1B3FA8]">
                Payment is processed securely via Stripe. Your card is never stored on our servers.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">{error}</div>
        )}
      </div>

      {/* Bottom navigation */}
      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 px-5 py-4 z-30">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <button
            onClick={() => step > 0 ? setStep(s => (s - 1) as Step) : router.push("/home-maintenance-plan")}
            className="flex items-center gap-2 px-5 py-3 text-sm font-bold text-slate-600 hover:text-[#0A1628] transition-colors"
          >
            <ArrowLeft size={16} />
            {step === 0 ? "Back to Plan" : "Previous"}
          </button>

          <span className="text-slate-400 text-sm hidden sm:block">Step {step + 1} of {STEPS.length}</span>

          {step < 5 ? (
            <button
              onClick={handleNext}
              disabled={!canAdvance()}
              className="flex items-center gap-2 px-6 py-3 bg-[#F7921A] hover:bg-[#e07f10] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm rounded-xl transition-colors"
            >
              {step === 4 ? <>Sign &amp; Continue <CheckCircle size={16} /></> : <>Continue <ArrowRight size={16} /></>}
            </button>
          ) : (
            <button
              onClick={handlePay}
              disabled={submitting}
              className="flex items-center gap-2 px-6 py-3 bg-[#F7921A] hover:bg-[#e07f10] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm rounded-xl transition-colors"
            >
              {submitting
                ? <><Loader2 size={16} className="animate-spin" /> Redirecting…</>
                : <>Pay {priceDisplay} Securely →</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
