"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle, Star, DollarSign, Users, TrendingUp, Share2, Award, Shield } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

const BENEFITS = [
  { icon: DollarSign, title: "Earn Real Cash", desc: "Up to 10% commission on every job your referrals book. No cap." },
  { icon: TrendingUp, title: "Lifetime Commissions", desc: "Get paid every time your referred customer books a service — for life." },
  { icon: Users, title: "Build Your Network", desc: "Refer other ambassadors and earn mentor commissions on their sales." },
  { icon: Share2, title: "Sharing Made Simple", desc: "One-click sharing via WhatsApp, SMS, email, or QR code." },
  { icon: Award, title: "Marketing Materials", desc: "Ready-to-use scripts, posts, and templates — we do the heavy lifting." },
  { icon: Shield, title: "Trusted Brand", desc: "Houston's #1 home-services company — easy sell to anyone with a home." },
];

const HOW_IT_WORKS = [
  { step: "01", title: "Apply Today", desc: "Fill out a simple 2-minute form. We review and activate your account within 1–2 business days." },
  { step: "02", title: "Get Your Link", desc: "Receive a personal referral link, QR code, and a full library of marketing materials." },
  { step: "03", title: "Share & Earn", desc: "Every time someone books through your link and pays, you earn commission — automatically." },
];

const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD",
  "MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC",
  "SD","TN","TX","UT","VT","VA","WA","WV","WI","WY",
];

type FormData = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  state: string;
  city: string;
  zipCode: string;
  termsAccepted: boolean;
};

type Step = "hero" | "form" | "success";

function BecomeAmbassadorInner() {
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("token") ?? undefined;

  const [step, setStep] = useState<Step>(inviteToken ? "form" : "hero");
  const [defaultRate, setDefaultRate] = useState(5);
  const [form, setForm] = useState<FormData>({
    firstName: "", lastName: "", email: "", phone: "",
    state: "TX", city: "", zipCode: "", termsAccepted: false,
  });
  const [errors, setErrors] = useState<Partial<FormData>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    // Load commission rate from settings
    fetch("/api/ambassador/apply-settings").then(r => r.json()).then(d => {
      if (d.rate) setDefaultRate(d.rate);
    }).catch(() => {});
  }, []);

  function validate(): boolean {
    const e: Partial<FormData> = {};
    if (!form.firstName.trim()) e.firstName = "Required";
    if (!form.lastName.trim()) e.lastName = "Required";
    if (!form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.email = "Valid email required";
    if (form.phone.replace(/\D/g, "").length < 7) e.phone = "Valid phone required";
    if (!form.state) e.state = "Required";
    if (!form.city.trim()) e.city = "Required";
    if (!form.zipCode.trim()) e.zipCode = "Required";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.termsAccepted) { setServerError("You must accept the terms to continue."); return; }
    if (!validate()) return;
    setSubmitting(true);
    setServerError("");
    try {
      const res = await fetch("/api/ambassador/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, termsAccepted: true, inviteToken }),
      });
      const data = await res.json();
      if (!res.ok) { setServerError(data.error ?? "An error occurred. Please try again."); return; }
      setStep("success");
    } catch {
      setServerError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function set(key: keyof FormData, value: string | boolean) {
    setForm(f => ({ ...f, [key]: value }));
    setErrors(e => { const n = { ...e }; delete n[key]; return n; });
  }

  if (step === "success") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0D1D5E] to-[#1B3FA8] flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="h-20 w-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-10 w-10 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Submitted!</h2>
          <p className="text-gray-500 mb-6 leading-relaxed">
            Thank you, <strong>{form.firstName}</strong>! We've received your application and you'll receive a confirmation email shortly. Our team will review it within 1–2 business days.
          </p>
          <p className="text-sm text-gray-400 mb-6">Check your inbox at <strong>{form.email}</strong></p>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>Back to Home</Link>
        </div>
      </div>
    );
  }

  if (step === "form") {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header bar */}
        <div className="bg-gradient-to-r from-[#0D1D5E] to-[#1B3FA8] py-6 px-4">
          <div className="max-w-2xl mx-auto text-center">
            <div className="text-[#F7921A] font-black text-xl tracking-tight">DADA HOUSE</div>
            <h1 className="text-white text-2xl font-bold mt-1">Ambassador Application</h1>
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-4 py-8">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 md:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* First Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={e => set("firstName", e.target.value)}
                  className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ${errors.firstName ? "border-red-400" : "border-gray-300"}`}
                  placeholder="John"
                />
                {errors.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName}</p>}
              </div>
              {/* Last Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={e => set("lastName", e.target.value)}
                  className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ${errors.lastName ? "border-red-400" : "border-gray-300"}`}
                  placeholder="Doe"
                />
                {errors.lastName && <p className="text-red-500 text-xs mt-1">{errors.lastName}</p>}
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address *</label>
              <input
                type="email"
                value={form.email}
                onChange={e => set("email", e.target.value)}
                className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ${errors.email ? "border-red-400" : "border-gray-300"}`}
                placeholder="john@example.com"
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number *</label>
              <input
                type="tel"
                value={form.phone}
                onChange={e => set("phone", e.target.value)}
                className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ${errors.phone ? "border-red-400" : "border-gray-300"}`}
                placeholder="(713) 555-0100"
              />
              {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
            </div>

            {/* State + City */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">State *</label>
                <select
                  value={form.state}
                  onChange={e => set("state", e.target.value)}
                  className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ${errors.state ? "border-red-400" : "border-gray-300"}`}
                >
                  <option value="">Select State</option>
                  {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={e => set("city", e.target.value)}
                  className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ${errors.city ? "border-red-400" : "border-gray-300"}`}
                  placeholder="Houston"
                />
              </div>
            </div>

            {/* Zip */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Zip Code *</label>
              <input
                type="text"
                value={form.zipCode}
                onChange={e => set("zipCode", e.target.value)}
                className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ${errors.zipCode ? "border-red-400" : "border-gray-300"}`}
                placeholder="77001"
              />
            </div>

            {/* Terms */}
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="terms"
                checked={form.termsAccepted}
                onChange={e => set("termsAccepted", e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="terms" className="text-sm text-gray-600 leading-relaxed">
                I agree to the{" "}
                <Link href="/about" className="text-blue-600 hover:underline">Ambassador Terms & Conditions</Link>
                {" "}and confirm that all information provided is accurate.
              </label>
            </div>

            {serverError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{serverError}</div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#F7921A] hover:bg-orange-500 text-white font-bold py-3 rounded-xl text-base transition-colors disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit Application →"}
            </button>

            <p className="text-xs text-gray-400 text-center">
              We respond within 1–2 business days. No spam, ever.
            </p>
          </form>
        </div>
      </div>
    );
  }

  // Hero / landing
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="bg-gradient-to-br from-[#0D1D5E] via-[#1B3FA8] to-[#1a3a9e] text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 20% 50%, #F7921A 0%, transparent 50%), radial-gradient(circle at 80% 20%, #93c5fd 0%, transparent 50%)" }} />
        <div className="relative max-w-5xl mx-auto px-4 py-20 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-1.5 text-sm font-medium mb-6">
            <Star className="h-4 w-4 text-[#F7921A]" /> Ambassador Program
          </div>
          <h1 className="text-4xl md:text-6xl font-black leading-tight mb-6">
            Earn Up to <span className="text-[#F7921A]">{defaultRate}% Commission</span><br />
            on Every Referral
          </h1>
          <p className="text-xl text-blue-100 max-w-2xl mx-auto mb-10 leading-relaxed">
            Join Houston's #1 home-services ambassador program. Share your link, watch customers book, collect your check — it's that simple.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => setStep("form")}
              className="bg-[#F7921A] hover:bg-orange-500 text-white font-bold px-8 py-4 rounded-xl text-lg transition-colors shadow-lg shadow-orange-500/20"
            >
              Apply Now — It's Free
            </button>
            <Link href="/ambassador/activate" className="bg-white/10 hover:bg-white/20 text-white font-semibold px-8 py-4 rounded-xl text-lg transition-colors border border-white/20">
              Already an Ambassador?
            </Link>
          </div>
          <p className="mt-6 text-blue-200 text-sm">No monthly fees · No purchase required · Lifetime commissions</p>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 py-10 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { label: "Commission Rate", value: `Up to ${defaultRate}%` },
            { label: "Payout Method", value: "Direct Transfer" },
            { label: "Attribution", value: "Lifetime" },
            { label: "Min Payout", value: "$50" },
          ].map(stat => (
            <div key={stat.label}>
              <div className="text-2xl font-black text-[#1B3FA8]">{stat.value}</div>
              <div className="text-sm text-gray-500 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits */}
      <section className="bg-gray-50 py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Why Ambassadors Love This Program</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {BENEFITS.map(b => (
              <div key={b.title} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                <div className="h-10 w-10 bg-blue-50 rounded-lg flex items-center justify-center mb-4">
                  <b.icon className="h-5 w-5 text-[#1B3FA8]" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{b.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">How It Works</h2>
          <div className="space-y-8">
            {HOW_IT_WORKS.map((step, i) => (
              <div key={step.step} className="flex items-start gap-6">
                <div className="flex-shrink-0 h-14 w-14 rounded-full bg-[#1B3FA8] text-white flex items-center justify-center font-black text-lg">
                  {step.step}
                </div>
                <div className="pt-2">
                  <h3 className="text-lg font-semibold text-gray-900">{step.title}</h3>
                  <p className="text-gray-500 mt-1 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gradient-to-br from-[#0D1D5E] to-[#1B3FA8] py-16 px-4 text-center text-white">
        <h2 className="text-3xl font-bold mb-4">Ready to Start Earning?</h2>
        <p className="text-blue-200 mb-8 max-w-xl mx-auto">Join hundreds of Houston-area ambassadors already earning commission with DADA HOUSE.</p>
        <button
          onClick={() => setStep("form")}
          className="bg-[#F7921A] hover:bg-orange-500 text-white font-bold px-10 py-4 rounded-xl text-lg transition-colors shadow-lg"
        >
          Apply Free in 2 Minutes →
        </button>
      </section>
    </div>
  );
}

export default function BecomeAmbassadorPage() {
  return (
    <Suspense>
      <BecomeAmbassadorInner />
    </Suspense>
  );
}
