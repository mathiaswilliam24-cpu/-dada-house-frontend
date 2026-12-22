import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle, Calendar, ArrowRight, Phone, Droplets, Wind, Layers, Shield, Star, TrendingUp, Home, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import CTASection from "@/components/home/cta-section";

export const metadata: Metadata = {
  title: "Premium Home Maintenance Plan — DADA HOUSE | From $389/Year",
  description:
    "Keep your home clean, protected and looking beautiful. From $389/year — 2 exterior service visits: house washing, AC condenser cleaning, gutter cleaning, driveway cleaning & preventive exterior care. Serving Texas & North Carolina.",
  alternates: { canonical: "/home-maintenance-plan" },
};

const planIncludes = [
  {
    icon: Droplets,
    title: "Exterior House Washing",
    sub: "Siding & Façade",
    desc: "Professional pressure washing of your home's exterior siding and façade — removes dirt, mold, mildew, and algae buildup that damages paint and siding over time.",
    color: "text-blue-500",
    bg: "bg-blue-50 border-blue-200",
  },
  {
    icon: Wind,
    title: "AC System Cleaning",
    sub: "Condenser Coils",
    desc: "Thorough cleaning of your outdoor condenser unit coils — removes grass, debris, and buildup that restricts airflow and reduces cooling efficiency by up to 30%.",
    color: "text-cyan-500",
    bg: "bg-cyan-50 border-cyan-200",
  },
  {
    icon: Layers,
    title: "Gutter Cleaning",
    sub: "Full Clear-Out",
    desc: "Complete gutter and downspout cleaning — removes leaves, debris, and blockages that cause water damage, roof rot, and foundation issues.",
    color: "text-green-500",
    bg: "bg-green-50 border-green-200",
  },
  {
    icon: Droplets,
    title: "Driveway Cleaning",
    sub: "Pressure Washing",
    desc: "High-pressure washing of your driveway — removes oil stains, dirt, algae, and discoloration to restore your driveway's clean appearance.",
    color: "text-purple-500",
    bg: "bg-purple-50 border-purple-200",
  },
  {
    icon: Shield,
    title: "Preventive Exterior Care",
    sub: "Inspection & Report",
    desc: "Visual inspection of your home's exterior — identifying early signs of damage, wear, or areas needing attention before they become costly repairs.",
    color: "text-orange-500",
    bg: "bg-orange-50 border-orange-200",
  },
];

const benefits = [
  { icon: Shield,     title: "Protect Your Investment",       desc: "Regular exterior maintenance extends the life of your siding, gutters, and HVAC system." },
  { icon: Zap,        title: "Improve Energy Efficiency",     desc: "A clean condenser can reduce your cooling costs by 20–30% during peak summer months." },
  { icon: Home,       title: "Enhance Your Curb Appeal",      desc: "A clean, well-maintained exterior boosts your home's value and makes it stand out." },
  { icon: TrendingUp, title: "Save Money in the Long Run",    desc: "Preventive maintenance costs far less than emergency repairs — protect your budget." },
];

const faqs = [
  {
    q: "What is included in the 2 annual services?",
    a: "Each visit includes all 5 services: exterior house washing (siding & façade), AC condenser coil cleaning, gutter cleaning, driveway pressure washing, and a preventive exterior inspection with a written report. Visits are typically scheduled spring and fall.",
  },
  {
    q: "Does this cover HVAC repairs or plumbing?",
    a: "No. This plan covers exterior cleaning services only — no HVAC repairs, plumbing, electrical, or construction work. For HVAC tune-ups and repairs, see our HVAC Maintenance Plan.",
  },
  {
    q: "What areas do you serve?",
    a: "We currently serve Texas and North Carolina. Call (844) 928-0875 to confirm your city.",
  },
  {
    q: "Can I combine this with the HVAC Maintenance Plan?",
    a: "Yes! Many customers enroll in both plans to get complete home coverage — HVAC tune-ups with our HVAC plan, and exterior care with the Home Maintenance Plan.",
  },
  {
    q: "How do I schedule my visits?",
    a: "After enrollment, our team will contact you to schedule your first visit. Members get priority scheduling and receive reminder calls before each seasonal service.",
  },
  {
    q: "Can I cancel?",
    a: "Annual plans can be cancelled anytime — no long-term commitment required. If no visits have occurred, a full refund applies within 5 business days.",
  },
];

export default function HomeMaintenancePlanPage() {
  return (
    <>
      {/* ── HERO ── */}
      <section className="relative overflow-hidden" style={{ background: "linear-gradient(135deg, #0A1628 0%, #0D2550 55%, #102050 100%)" }}>
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Cpath d='M40 0 L0 0 0 40' fill='none' stroke='%23ffffff' stroke-width='0.5'/%3E%3C/svg%3E")`,
          backgroundSize: "40px 40px",
        }} />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full blur-3xl opacity-10 pointer-events-none"
          style={{ background: "radial-gradient(circle, #F7921A, transparent 70%)", transform: "translate(30%,-30%)" }} />

        <div className="relative max-w-6xl mx-auto px-5 md:px-10 py-16 md:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-6"
                style={{ background: "rgba(247,146,26,0.15)", border: "1px solid rgba(247,146,26,0.4)", color: "#F7921A" }}>
                ★ Premium Home Maintenance Plan
              </span>

              <h1 className="text-4xl md:text-6xl font-black text-white leading-[1.05] mb-5">
                Keep Your Home<br />
                <span className="text-[#F7921A]">Clean, Protected<br />&amp; Beautiful.</span>
              </h1>

              <p className="text-slate-300 text-xl mb-8 leading-relaxed max-w-lg">
                One annual plan — 2 complete exterior service visits per year. House washing, AC cleaning, gutter clearing, driveway cleaning, and a full exterior inspection.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 mb-8">
                <Link
                  href="/home-maintenance-plan/enroll"
                  className={cn(buttonVariants({ size: "lg" }), "gap-2 font-bold text-base shadow-xl shadow-orange-900/30")}
                >
                  <Calendar size={18} />
                  Enroll Now — From $389/Year
                </Link>
                <a href="tel:+18449280875"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-base text-white transition-colors"
                  style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }}>
                  <Phone size={16} />
                  (844) 928-0875
                </a>
              </div>

              <div className="flex flex-wrap gap-4 text-slate-400 text-sm">
                {["2 visits/year", "No commitment", "Professional pros", "TX & NC"].map(t => (
                  <span key={t} className="flex items-center gap-1.5">
                    <CheckCircle size={13} className="text-green-400" />
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {/* Price cards */}
            <div className="space-y-3">
              {/* Tier 1 — $389 */}
              <div className="rounded-2xl p-5 border-2 border-[#F7921A]" style={{ background: "rgba(247,146,26,0.08)" }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white font-black text-sm">Standard — 1 Story · ≤1,500 sq ft · 1-car</span>
                  <span className="px-2.5 py-1 bg-[#F7921A] text-white text-xs font-bold rounded-full uppercase">Most Popular</span>
                </div>
                <div className="flex items-baseline gap-2 mb-3">
                  <span className="text-4xl font-black text-[#F7921A]">$389</span>
                  <span className="text-slate-400 text-sm">/year</span>
                </div>
                <Link href="/home-maintenance-plan/enroll" className={cn(buttonVariants(), "w-full justify-center gap-2 font-bold text-sm")}>
                  <Calendar size={14} /> Enroll Now
                </Link>
              </div>

              {/* Tier 2 — $589 */}
              <div className="rounded-2xl p-5 border border-white/15" style={{ background: "rgba(255,255,255,0.05)" }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white font-black text-sm">Medium — 2 Stories · 1,500–2,500 sq ft · 2-car</span>
                </div>
                <div className="flex items-baseline gap-2 mb-3">
                  <span className="text-4xl font-black text-white">$589</span>
                  <span className="text-slate-400 text-sm">/year</span>
                </div>
                <Link href="/home-maintenance-plan/enroll"
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-bold text-white transition-colors"
                  style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)" }}>
                  <Calendar size={14} /> Enroll Now
                </Link>
              </div>

              {/* Tier 3 — $789 */}
              <div className="rounded-2xl p-5 border border-white/15" style={{ background: "rgba(255,255,255,0.05)" }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white font-black text-sm">Large — 2 Stories · 2,500–3,500 sq ft · 2+ cars</span>
                </div>
                <div className="flex items-baseline gap-2 mb-3">
                  <span className="text-4xl font-black text-white">$789</span>
                  <span className="text-slate-400 text-sm">/year</span>
                </div>
                <Link href="/home-maintenance-plan/enroll"
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-bold text-white transition-colors"
                  style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)" }}>
                  <Calendar size={14} /> Enroll Now
                </Link>
              </div>

              <p className="text-slate-400 text-xs text-center pt-1">All plans: 2 visits/year · Same 5 services · Cancel anytime</p>

              <div className="flex items-center gap-3 p-4 rounded-xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <span className="text-2xl">🇺🇸</span>
                <div>
                  <p className="text-white font-bold text-sm">Military Discount — Extra 10% Off</p>
                  <p className="text-slate-400 text-xs">Active duty &amp; veterans honored on every job</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── WHAT'S INCLUDED ── */}
      <section id="includes" className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-5 md:px-10">
          <div className="text-center mb-14">
            <span className="inline-block px-3 py-1 bg-[#F7921A]/10 border border-[#F7921A]/30 text-[#F7921A] text-xs font-bold rounded-full uppercase tracking-wider mb-4">
              Plan Includes
            </span>
            <h2 className="text-3xl md:text-4xl font-black text-[#0A1628] mb-4">
              Every Visit Covers All 4 Services
            </h2>
            <p className="text-slate-500 max-w-xl mx-auto text-lg">
              Your 2 annual visits are comprehensive — not just a quick rinse. Each includes all four services, performed by trained professionals.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {planIncludes.map(item => (
              <div key={item.title} className={`rounded-2xl p-6 border ${item.bg}`}>
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl bg-white border flex items-center justify-center shrink-0 ${item.bg}`}>
                    <item.icon size={22} className={item.color} />
                  </div>
                  <div>
                    <h3 className="font-black text-[#0A1628] text-base">{item.title}</h3>
                    <p className={`text-xs font-bold mb-2 ${item.color}`}>{item.sub}</p>
                    <p className="text-slate-600 text-sm leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BENEFITS ── */}
      <section className="py-20 bg-[#F8FAFC]">
        <div className="max-w-6xl mx-auto px-5 md:px-10">
          <div className="text-center mb-14">
            <span className="inline-block px-3 py-1 bg-[#1B3FA8]/10 border border-[#1B3FA8]/30 text-[#1B3FA8] text-xs font-bold rounded-full uppercase tracking-wider mb-4">
              Why It Matters
            </span>
            <h2 className="text-3xl md:text-4xl font-black text-[#0A1628] mb-4">
              One Plan. Total Peace of Mind.
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {benefits.map(b => (
              <div key={b.title} className="bg-white rounded-2xl p-6 border border-slate-200 hover:border-[#F7921A]/40 hover:shadow-lg transition-all">
                <div className="w-11 h-11 bg-[#F7921A]/10 rounded-xl flex items-center justify-center mb-4">
                  <b.icon size={20} className="text-[#F7921A]" />
                </div>
                <h3 className="font-black text-[#0A1628] mb-2 text-sm">{b.title}</h3>
                <p className="text-slate-500 text-xs leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRICING COMPARE ── */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-5 md:px-10">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-[#0A1628] mb-3">Choose Your Plan</h2>
            <p className="text-slate-500">No hidden fees — pick the option that fits your needs.</p>
          </div>

          {/* Annual tiers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
            {[
              { price: "$389", label: "Standard", desc: "1-story · ≤1,500 sq ft · 1-car driveway", popular: true },
              { price: "$589", label: "Medium",   desc: "2-story · 1,500–2,500 sq ft · 2-car driveway", popular: false },
              { price: "$789", label: "Large",    desc: "2-story · 2,500–3,500 sq ft · 2-car or more", popular: false },
            ].map(t => (
              <div key={t.label} className={`rounded-3xl p-7 flex flex-col ${t.popular ? "border-2 border-[#F7921A] bg-gradient-to-br from-[#0A1628] to-[#0D2550] text-white relative overflow-hidden" : "border-2 border-slate-200 bg-[#F8FAFC]"}`}>
                {t.popular && <div className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl opacity-20 pointer-events-none" style={{ background: "radial-gradient(circle, #F7921A, transparent 70%)", transform: "translate(30%,-30%)" }} />}
                <div className="mb-2">
                  {t.popular
                    ? <span className="inline-block px-3 py-1 bg-[#F7921A] text-white text-xs font-bold rounded-full uppercase tracking-wider">Most Popular</span>
                    : <span className="inline-block px-3 py-1 bg-slate-200 text-slate-600 text-xs font-bold rounded-full uppercase tracking-wider">{t.label}</span>}
                </div>
                <div className="flex items-baseline gap-2 mb-1 mt-3">
                  <span className={`text-5xl font-black ${t.popular ? "text-[#F7921A]" : "text-[#0A1628]"}`}>{t.price}</span>
                  <span className={`text-base ${t.popular ? "text-slate-400" : "text-slate-400"}`}>/year</span>
                </div>
                <p className={`text-sm mb-5 ${t.popular ? "text-slate-400" : "text-slate-500"}`}>{t.desc}</p>
                <div className="space-y-2 mb-6 flex-1">
                  {["Exterior House Washing", "AC Condenser Coil Cleaning", "Gutter Cleaning", "Driveway Cleaning", "Preventive Exterior Inspection"].map(s => (
                    <div key={s} className={`flex items-center gap-2 text-sm ${t.popular ? "text-slate-300" : "text-slate-700"}`}>
                      <CheckCircle size={14} className={t.popular ? "text-[#F7921A] shrink-0" : "text-slate-400 shrink-0"} />
                      {s}
                    </div>
                  ))}
                </div>
                <Link href="/home-maintenance-plan/enroll"
                  className={t.popular
                    ? cn(buttonVariants({ size: "lg" }), "gap-2 font-bold text-sm shadow-xl shadow-orange-900/40 justify-center")
                    : "inline-flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm text-[#0A1628] border-2 border-[#0A1628] hover:bg-[#0A1628] hover:text-white transition-colors"}>
                  <Calendar size={15} /> Enroll Now
                </Link>
              </div>
            ))}
          </div>

          {/* One-time tiers */}
          <div className="rounded-2xl border-2 border-slate-200 bg-[#F8FAFC] p-6 mb-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <span className="inline-block px-3 py-1 bg-slate-200 text-slate-600 text-xs font-bold rounded-full uppercase tracking-wider mb-1">One-Time Service</span>
                <p className="text-slate-500 text-sm">1 visit · No annual commitment · Same 5 services</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
              {[
                { price: "$199", label: "Standard", desc: "1-story · ≤1,500 sq ft · 1-car driveway" },
                { price: "$299", label: "Medium",   desc: "2-story · 1,500–2,500 sq ft · 2-car driveway" },
                { price: "$399", label: "Large",    desc: "2-story · 2,500–3,500 sq ft · 2-car or more" },
              ].map(t => (
                <div key={t.label} className="bg-white rounded-xl border border-slate-200 p-4 text-center">
                  <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-500 text-xs font-bold rounded-full uppercase tracking-wider mb-2">{t.label}</span>
                  <div className="flex items-baseline justify-center gap-1 mb-1">
                    <span className="text-3xl font-black text-[#0A1628]">{t.price}</span>
                    <span className="text-slate-400 text-xs">flat</span>
                  </div>
                  <p className="text-slate-500 text-xs">{t.desc}</p>
                </div>
              ))}
            </div>
            <Link href="/exterior-cleaning-plan/enroll" className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl font-bold text-sm text-[#0A1628] border-2 border-[#0A1628] hover:bg-[#0A1628] hover:text-white transition-colors">
              Book a One-Time Service <ArrowRight size={15} />
            </Link>
          </div>

          {/* Custom quote */}
          <div className="rounded-2xl p-6 border-2 border-dashed border-slate-300 bg-slate-50 text-center">
            <p className="text-2xl mb-2">🏠</p>
            <p className="font-black text-[#0A1628] mb-1">Larger Home?</p>
            <p className="text-slate-500 text-sm mb-4">3+ floors or over 3,500 sq ft? We'll come out and give you a custom quote.</p>
            <a href="tel:+18449280875" className="inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-bold text-sm bg-[#0A1628] text-white hover:bg-[#0D2550] transition-colors">
              <Phone size={14} /> Call (844) 928-0875
            </a>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="py-20 bg-[#F8FAFC]">
        <div className="max-w-3xl mx-auto px-5 md:px-10">
          <div className="text-center mb-10">
            <span className="inline-block px-3 py-1 bg-[#F7921A]/10 border border-[#F7921A]/30 text-[#F7921A] text-xs font-bold rounded-full uppercase tracking-wider mb-4">FAQ</span>
            <h2 className="text-3xl font-black text-[#0A1628]">Common Questions</h2>
          </div>
          <div className="space-y-4">
            {faqs.map(({ q, a }) => (
              <div key={q} className="bg-white rounded-2xl p-6 border border-slate-200">
                <div className="flex items-start gap-3">
                  <Star size={16} className="text-[#F7921A] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#0A1628] mb-2">{q}</p>
                    <p className="text-slate-600 text-sm leading-relaxed">{a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ALSO AVAILABLE ── */}
      <section className="py-14 bg-white border-t border-slate-100">
        <div className="max-w-4xl mx-auto px-5 md:px-10 text-center">
          <p className="text-slate-500 text-sm mb-4">Also available from DADA HOUSE</p>
          <div className="flex flex-wrap justify-center gap-3">
            {["Painting", "Renovation", "Handyman Services", "Air Duct Cleaning", "Plumbing", "Remodeling"].map(s => (
              <Link key={s} href="/booking"
                className="px-4 py-2 bg-slate-100 hover:bg-[#F7921A]/10 hover:text-[#F7921A] text-slate-600 text-sm font-semibold rounded-full border border-slate-200 hover:border-[#F7921A]/30 transition-all">
                {s}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CTASection />
    </>
  );
}
