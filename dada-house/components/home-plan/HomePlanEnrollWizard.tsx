"use client";

import { useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle, ArrowLeft, ArrowRight, Loader2, Shield, Home, Droplets, Wind, Layers } from "lucide-react";

type Step = 0 | 1 | 2;

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  privacyAccepted: boolean;
  agreementAccepted: boolean;
}

const EMPTY: FormState = {
  firstName: "", lastName: "", email: "", phone: "",
  address: "", city: "", state: "TX", zipCode: "",
  privacyAccepted: false, agreementAccepted: false,
};

const STEPS = ["Your Property", "Contact & Agreement", "Review & Pay"] as const;

const INCLUDES = [
  { icon: Droplets, label: "Exterior House Washing", sub: "Siding & façade" },
  { icon: Wind,     label: "AC Condenser Coil Cleaning", sub: "Outdoor unit" },
  { icon: Layers,   label: "Gutter Cleaning", sub: "Full clear-out" },
  { icon: Droplets, label: "Driveway Cleaning", sub: "Pressure washing" },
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

export default function HomePlanEnrollWizard() {
  const router = useRouter();
  const params = useSearchParams();
  const cancelled = params.get("cancelled") === "1";

  const [step, setStep] = useState<Step>(0);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set(field: keyof FormState, value: string | boolean) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function canAdvance(): boolean {
    if (step === 0) return !!(form.address && form.city && form.state && form.zipCode);
    if (step === 1) return !!(form.firstName && form.lastName && form.email && form.phone && form.privacyAccepted && form.agreementAccepted);
    return true;
  }

  async function handlePay() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/home-plan/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Enrollment failed");
      window.location.href = data.checkoutUrl;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "An error occurred");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Top bar */}
      <div className="bg-[#0A1628] py-4 px-5">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <span className="text-white font-black text-lg">DADA HOUSE</span>
          <span className="text-slate-400 text-sm">Premium Home Maintenance Plan — $389/year</span>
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
        <div className="max-w-3xl mx-auto flex items-center gap-2">
          {STEPS.map((label, i) => (
            <div key={label} className="flex items-center gap-2 shrink-0">
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                i < step ? "bg-green-100 text-green-700" :
                i === step ? "bg-[#F7921A] text-white" :
                "bg-slate-100 text-slate-400"
              }`}>
                {i < step ? <CheckCircle size={12} /> : <span>{i + 1}</span>}
                <span className="hidden sm:block">{label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`h-0.5 w-6 rounded-full ${i < step ? "bg-green-400" : "bg-slate-200"}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-5 md:px-10 py-8 pb-32">

        {/* Plan summary card — always visible */}
        <div className="bg-white rounded-2xl border border-[#F7921A]/30 p-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Home size={16} className="text-[#F7921A]" />
              <span className="font-black text-[#0A1628] text-sm">Premium Home Maintenance Plan</span>
            </div>
            <p className="text-slate-500 text-xs">2 complete exterior visits/year · Cancel anytime</p>
          </div>
          <div className="text-right shrink-0">
            <span className="text-3xl font-black text-[#F7921A]">$389</span>
            <span className="text-slate-400 text-sm">/year</span>
          </div>
        </div>

        {/* Step 0 — Property address */}
        {step === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-xl font-black text-[#0A1628] mb-1">Service Address</h2>
            <p className="text-slate-500 text-sm mb-6">Where would you like us to perform the services?</p>

            <div className="grid grid-cols-1 gap-4">
              <Field label="Street Address">
                <input className={inputCls} placeholder="123 Main St" value={form.address}
                  onChange={e => set("address", e.target.value)} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="City">
                  <input className={inputCls} placeholder="Houston" value={form.city}
                    onChange={e => set("city", e.target.value)} />
                </Field>
                <Field label="State">
                  <select className={inputCls} value={form.state} onChange={e => set("state", e.target.value)}>
                    <option value="TX">Texas (TX)</option>
                    <option value="NC">North Carolina (NC)</option>
                  </select>
                </Field>
              </div>
              <Field label="ZIP Code">
                <input className={inputCls} placeholder="77001" value={form.zipCode}
                  onChange={e => set("zipCode", e.target.value)} />
              </Field>
            </div>

            {/* What's included reminder */}
            <div className="mt-6 pt-5 border-t border-slate-100">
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

        {/* Step 1 — Contact & Agreement */}
        {step === 1 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-xl font-black text-[#0A1628] mb-1">Your Information</h2>
            <p className="text-slate-500 text-sm mb-6">We'll send your confirmation and schedule updates here.</p>

            <div className="grid grid-cols-1 gap-4">
              <div className="grid grid-cols-2 gap-4">
                <Field label="First Name">
                  <input className={inputCls} placeholder="John" value={form.firstName}
                    onChange={e => set("firstName", e.target.value)} />
                </Field>
                <Field label="Last Name">
                  <input className={inputCls} placeholder="Smith" value={form.lastName}
                    onChange={e => set("lastName", e.target.value)} />
                </Field>
              </div>
              <Field label="Email Address">
                <input className={inputCls} type="email" placeholder="john@email.com" value={form.email}
                  onChange={e => set("email", e.target.value)} />
              </Field>
              <Field label="Phone Number">
                <input className={inputCls} type="tel" placeholder="(346) 000-0000" value={form.phone}
                  onChange={e => set("phone", e.target.value)} />
              </Field>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="mt-0.5 w-4 h-4 accent-[#F7921A]"
                  checked={form.privacyAccepted}
                  onChange={e => set("privacyAccepted", e.target.checked)} />
                <span className="text-sm text-slate-600">
                  I agree to the <a href="/privacy-policy" target="_blank" className="text-[#1B3FA8] underline">Privacy Policy</a>
                </span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="mt-0.5 w-4 h-4 accent-[#F7921A]"
                  checked={form.agreementAccepted}
                  onChange={e => set("agreementAccepted", e.target.checked)} />
                <span className="text-sm text-slate-600">
                  I understand this plan covers <strong>exterior cleaning services only</strong> — no HVAC repairs, plumbing, electrical, or construction. I authorize DADA HOUSE to charge <strong>$389/year</strong> and may cancel anytime.
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Step 2 — Review */}
        {step === 2 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-xl font-black text-[#0A1628] mb-1">Review Your Enrollment</h2>
            <p className="text-slate-500 text-sm mb-6">Please confirm everything is correct before paying.</p>

            <div className="space-y-4">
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
                <p className="text-sm font-black text-[#0A1628]">Premium Home Maintenance Plan</p>
                <p className="text-sm text-slate-600">Annual — $389/year · 2 visits included · Cancel anytime</p>
              </div>
            </div>

            <div className="mt-5 p-4 bg-green-50 border border-green-200 rounded-xl flex items-start gap-3">
              <Shield size={16} className="text-green-600 shrink-0 mt-0.5" />
              <p className="text-xs text-green-800">
                Payment is processed securely via Stripe. Your card is never stored on our servers. You&apos;ll receive a confirmation email after payment.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
            {error}
          </div>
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

          {step < 2 ? (
            <button
              onClick={() => setStep(s => (s + 1) as Step)}
              disabled={!canAdvance()}
              className="flex items-center gap-2 px-6 py-3 bg-[#F7921A] hover:bg-[#e07f10] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm rounded-xl transition-colors"
            >
              Continue
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              onClick={handlePay}
              disabled={submitting}
              className="flex items-center gap-2 px-6 py-3 bg-[#F7921A] hover:bg-[#e07f10] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm rounded-xl transition-colors"
            >
              {submitting
                ? <><Loader2 size={16} className="animate-spin" /> Redirecting…</>
                : <>Pay $389 Securely →</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
