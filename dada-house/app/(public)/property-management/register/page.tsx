"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, User, Phone, Mail, Lock, Eye, EyeOff, CheckCircle, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

const BUSINESS_TYPES = [
  { value: "REAL_ESTATE_AGENCY", label: "Real Estate Agency" },
  { value: "PROPERTY_MANAGEMENT_COMPANY", label: "Property Management Company" },
  { value: "INDEPENDENT_PROPERTY_MANAGER", label: "Independent Property Manager" },
  { value: "LANDLORD", label: "Landlord" },
  { value: "REAL_ESTATE_INVESTOR", label: "Real Estate Investor" },
];

const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA",
  "KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT",
  "VA","WA","WV","WI","WY",
];

type Step = 1 | 2 | 3;

export default function PMRegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [form, setForm] = useState({
    // Company
    companyName: "",
    businessType: "",
    address: "",
    city: "",
    state: "NC",
    zipCode: "",
    phone: "",
    email: "",
    website: "",
    propertyCount: "",
    // Admin
    firstName: "",
    lastName: "",
    jobTitle: "",
    adminEmail: "",
    adminPhone: "",
    password: "",
    confirmPassword: "",
    // Agreements
    termsAccepted: false,
    privacyAccepted: false,
  });

  const set = (k: keyof typeof form, v: string | boolean) =>
    setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!form.termsAccepted || !form.privacyAccepted) {
      setError("You must accept the Terms and Privacy Policy.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/pm/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Registration failed."); return; }
      router.push(`/property-management/register/verify?email=${encodeURIComponent(form.adminEmail)}`);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const isIndividual =
    form.businessType === "LANDLORD" ||
    form.businessType === "INDEPENDENT_PROPERTY_MANAGER";

  const stepLabels = ["Business Info", "Account Admin", "Review & Agree"];

  return (
    <div className="min-h-screen bg-[#0A1628] flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[420px] flex-col justify-between p-10 relative overflow-hidden flex-shrink-0">
        <div className="absolute inset-0">
          <Image src="/pm/portal-concept.webp" alt="" fill className="object-cover opacity-20" />
          <div className="absolute inset-0 bg-[#0A1628]/70" />
        </div>
        <div className="relative">
          <Link href="/property-management" className="inline-flex items-center gap-2 text-white/60 hover:text-white text-sm mb-10 transition-colors">
            <ArrowLeft size={14} /> Back to Property Management
          </Link>
          <Image src="/pm/brand/logo-officiel.webp" alt="DADA HOUSE" width={160} height={48} className="object-contain mb-8" />
          <h2 className="text-3xl font-black text-white mb-3">Create Your Free Business Account</h2>
          <p className="text-white/60 leading-relaxed">
            Register your agency in 2 minutes. Access the full Property Management Portal immediately after email verification.
          </p>
        </div>
        <div className="relative space-y-3">
          {["Register properties instantly", "Book make-ready services 24/7", "Track jobs in real time", "Download reports & invoices"].map((f) => (
            <div key={f} className="flex items-center gap-2 text-white/70 text-sm">
              <CheckCircle size={14} className="text-[#F97316]" /> {f}
            </div>
          ))}
        </div>
        <div className="relative">
          <Image src="/pm/technicians/technicien-noir.webp" alt="Technician" width={200} height={300} className="object-contain mx-auto" />
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-10">
          {/* Mobile back */}
          <Link href="/property-management" className="lg:hidden inline-flex items-center gap-2 text-white/60 hover:text-white text-sm mb-6">
            <ArrowLeft size={14} /> Back
          </Link>

          {/* Progress */}
          <div className="flex items-center gap-3 mb-10">
            {stepLabels.map((label, i) => {
              const n = (i + 1) as Step;
              const done = step > n;
              const active = step === n;
              return (
                <div key={label} className="flex items-center gap-2 flex-1">
                  <div className={cn(
                    "w-7 h-7 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0 transition-colors",
                    done ? "bg-green-500 text-white" : active ? "bg-[#F97316] text-white" : "bg-white/10 text-white/40"
                  )}>
                    {done ? <CheckCircle size={14} /> : n}
                  </div>
                  <span className={cn("text-xs font-semibold hidden sm:block", active ? "text-white" : "text-white/40")}>{label}</span>
                  {i < 2 && <div className="flex-1 h-px bg-white/10 mx-1" />}
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSubmit}>
            {/* ── STEP 1: Company Information ── */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-black text-white mb-1">
                    {isIndividual ? "Your Information" : "Company Information"}
                  </h1>
                  <p className="text-white/50 text-sm">
                    {isIndividual ? "Tell us about yourself." : "Tell us about your business."}
                  </p>
                </div>

                {/* Business type */}
                <div>
                  <label className="block text-white/70 text-sm font-semibold mb-2">Business Type *</label>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {BUSINESS_TYPES.map((t) => (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => set("businessType", t.value)}
                        className={cn(
                          "px-4 py-3 rounded-xl border text-sm font-semibold text-left transition-colors",
                          form.businessType === t.value
                            ? "bg-[#F97316] border-[#F97316] text-white"
                            : "bg-white/5 border-white/10 text-white/60 hover:border-white/30 hover:text-white"
                        )}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Field label={isIndividual ? "Full Name *" : "Company Name *"} icon={<Building2 size={15} />}>
                  <input required value={form.companyName} onChange={(e) => set("companyName", e.target.value)} placeholder={isIndividual ? "John Smith" : "ABC Property Management LLC"} className={inputCls} />
                </Field>

                <Field label={isIndividual ? "Home / Mailing Address *" : "Business Address *"} icon={null}>
                  <input required value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="123 Main Street" className={inputCls} />
                </Field>

                <div className="grid grid-cols-3 gap-3">
                  <Field label="City *" icon={null} className="col-span-1">
                    <input required value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Jacksonville" className={inputCls} />
                  </Field>
                  <Field label="State *" icon={null} className="col-span-1">
                    <select required value={form.state} onChange={(e) => set("state", e.target.value)} className={inputCls}>
                      {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </Field>
                  <Field label="ZIP *" icon={null} className="col-span-1">
                    <input required value={form.zipCode} onChange={(e) => set("zipCode", e.target.value)} placeholder="28540" className={inputCls} />
                  </Field>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label={isIndividual ? "Phone *" : "Company Phone *"} icon={<Phone size={15} />}>
                    <input required type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="(910) 555-0100" className={inputCls} />
                  </Field>
                  <Field label={isIndividual ? "Email *" : "Company Email *"} icon={<Mail size={15} />}>
                    <input required type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder={isIndividual ? "john@email.com" : "info@company.com"} className={inputCls} />
                  </Field>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label={isIndividual ? "Website (optional)" : "Company Website"} icon={null}>
                    <input type="url" value={form.website} onChange={(e) => set("website", e.target.value)} placeholder="https://yoursite.com" className={inputCls} />
                  </Field>
                  <Field label="Number of Properties Managed" icon={null}>
                    <input type="number" min="0" value={form.propertyCount} onChange={(e) => set("propertyCount", e.target.value)} placeholder="12" className={inputCls} />
                  </Field>
                </div>

                <button
                  type="button"
                  disabled={!form.companyName || !form.businessType || !form.address || !form.city || !form.zipCode || !form.phone || !form.email}
                  onClick={() => setStep(2)}
                  className={cn(buttonVariants(), "w-full bg-[#F97316] hover:bg-[#ea6a0a] disabled:opacity-40 disabled:cursor-not-allowed text-white font-black py-4 rounded-xl justify-center")}
                >
                  Continue — Account Administrator
                  <ArrowRight size={16} className="ml-2" />
                </button>
              </div>
            )}

            {/* ── STEP 2: Account Administrator ── */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-black text-white mb-1">Account Administrator</h1>
                  <p className="text-white/50 text-sm">Your login credentials for the portal.</p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="First Name *" icon={<User size={15} />}>
                    <input required value={form.firstName} onChange={(e) => set("firstName", e.target.value)} placeholder="John" className={inputCls} />
                  </Field>
                  <Field label="Last Name *" icon={<User size={15} />}>
                    <input required value={form.lastName} onChange={(e) => set("lastName", e.target.value)} placeholder="Smith" className={inputCls} />
                  </Field>
                </div>

                <Field label="Job Title *" icon={null}>
                  <input required value={form.jobTitle} onChange={(e) => set("jobTitle", e.target.value)} placeholder="Property Manager" className={inputCls} />
                </Field>

                <Field label="Email Address *" icon={<Mail size={15} />}>
                  <input required type="email" value={form.adminEmail} onChange={(e) => set("adminEmail", e.target.value)} placeholder="john@company.com" className={inputCls} />
                </Field>

                <Field label="Phone Number *" icon={<Phone size={15} />}>
                  <input required type="tel" value={form.adminPhone} onChange={(e) => set("adminPhone", e.target.value)} placeholder="(910) 555-0101" className={inputCls} />
                </Field>

                <Field label="Password *" icon={<Lock size={15} />}>
                  <div className="relative">
                    <input
                      required
                      type={showPw ? "text" : "password"}
                      value={form.password}
                      onChange={(e) => set("password", e.target.value)}
                      placeholder="Min. 8 characters"
                      minLength={8}
                      className={cn(inputCls, "pr-10")}
                    />
                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70">
                      {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </Field>

                <Field label="Confirm Password *" icon={<Lock size={15} />}>
                  <div className="relative">
                    <input
                      required
                      type={showConfirm ? "text" : "password"}
                      value={form.confirmPassword}
                      onChange={(e) => set("confirmPassword", e.target.value)}
                      placeholder="Repeat password"
                      className={cn(inputCls, "pr-10")}
                    />
                    <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70">
                      {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </Field>

                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(1)} className="flex-1 py-4 border border-white/20 hover:border-white/40 text-white/70 font-bold rounded-xl transition-colors text-sm">
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!form.firstName || !form.lastName || !form.jobTitle || !form.adminEmail || !form.adminPhone || form.password.length < 8}
                    onClick={() => setStep(3)}
                    className={cn(buttonVariants(), "flex-1 bg-[#F97316] hover:bg-[#ea6a0a] disabled:opacity-40 disabled:cursor-not-allowed text-white font-black py-4 rounded-xl justify-center")}
                  >
                    Continue — Review
                    <ArrowRight size={16} className="ml-2" />
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP 3: Review & Agree ── */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-black text-white mb-1">Review &amp; Submit</h1>
                  <p className="text-white/50 text-sm">Confirm your information before creating your account.</p>
                </div>

                {/* Summary */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
                  <Section title={isIndividual ? "Your Profile" : "Company"}>
                    <Row label={isIndividual ? "Name" : "Company Name"} value={form.companyName} />
                    <Row label="Business Type" value={BUSINESS_TYPES.find(t => t.value === form.businessType)?.label ?? ""} />
                    <Row label="Address" value={`${form.address}, ${form.city}, ${form.state} ${form.zipCode}`} />
                    <Row label="Email" value={form.email} />
                    <Row label="Phone" value={form.phone} />
                  </Section>
                  <div className="border-t border-white/10" />
                  <Section title="Administrator">
                    <Row label="Name" value={`${form.firstName} ${form.lastName}`} />
                    <Row label="Title" value={form.jobTitle} />
                    <Row label="Email" value={form.adminEmail} />
                    <Row label="Phone" value={form.adminPhone} />
                  </Section>
                </div>

                {/* Agreements */}
                <div className="space-y-3">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.termsAccepted}
                      onChange={(e) => set("termsAccepted", e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#F97316]"
                    />
                    <span className="text-white/70 text-sm">
                      I accept the{" "}
                      <Link href="/terms" className="text-[#F97316] hover:underline">Terms and Conditions</Link>
                      {" "}and the{" "}
                      <Link href="/terms" className="text-[#F97316] hover:underline">Service Agreement</Link>,
                      including package scope, cancellation, and refund policies.
                    </span>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.privacyAccepted}
                      onChange={(e) => set("privacyAccepted", e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#F97316]"
                    />
                    <span className="text-white/70 text-sm">
                      I accept the{" "}
                      <Link href="/privacy" className="text-[#F97316] hover:underline">Privacy Policy</Link>.
                    </span>
                  </label>
                </div>

                {error && (
                  <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
                    {error}
                  </div>
                )}

                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(2)} className="flex-1 py-4 border border-white/20 hover:border-white/40 text-white/70 font-bold rounded-xl transition-colors text-sm">
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !form.termsAccepted || !form.privacyAccepted}
                    className={cn(buttonVariants(), "flex-1 bg-[#F97316] hover:bg-[#ea6a0a] disabled:opacity-50 disabled:cursor-not-allowed text-white font-black py-4 rounded-xl justify-center")}
                  >
                    {loading ? "Creating Account…" : "Create Business Account"}
                    {!loading && <ArrowRight size={16} className="ml-2" />}
                  </button>
                </div>
              </div>
            )}
          </form>

          <p className="text-center text-white/40 text-xs mt-8">
            Already have an account?{" "}
            <Link href="/property-management/login" className="text-[#F97316] hover:underline">Sign in here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const inputCls =
  "w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#F97316]/60 focus:bg-white/8 transition-colors";

function Field({
  label, icon, children, className,
}: {
  label: string; icon: React.ReactNode; children: React.ReactNode; className?: string;
}) {
  return (
    <div className={className}>
      <label className="block text-white/70 text-sm font-semibold mb-2 flex items-center gap-1.5">
        {icon && <span className="text-[#F97316]">{icon}</span>}
        {label}
      </label>
      {children}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[#F97316] text-xs font-black uppercase tracking-widest mb-2">{title}</div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-white/40">{label}</span>
      <span className="text-white font-medium">{value}</span>
    </div>
  );
}
