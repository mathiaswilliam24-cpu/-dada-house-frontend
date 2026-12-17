import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, CheckCircle, Building2, Clock, CreditCard, Camera,
  FileText, Star, Shield, Phone, ChevronRight, Users, BarChart3,
  ClipboardList, Wrench, AlertCircle,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import CTASection from "@/components/home/cta-section";

export const metadata: Metadata = {
  title: "Rental Property Make-Ready Services | DADA HOUSE Property Management",
  description:
    "All-in-One Rental Make-Ready Package for property managers & landlords in Eastern North Carolina. $879 flat rate. Cleaning, paint touch-ups, repairs, photos & digital report. Book online 24/7. No monthly fees.",
  keywords: [
    "rental property turnover services Jacksonville NC",
    "property make-ready services North Carolina",
    "move-out cleaning Jacksonville NC",
    "rental property refresh services",
    "apartment turnover services NC",
    "property management maintenance services",
    "make-ready services near me",
  ].join(", "),
  alternates: { canonical: "/property-management" },
  openGraph: {
    title: "Rental Make-Ready — $879 Flat Rate | DADA HOUSE",
    description: "One package. One price. We get your rental property move-in ready in 24–48 hours.",
    images: [{ url: "/pm/hero-concept.webp", width: 1200, height: 630 }],
  },
};

const packageItems = [
  "Complete move-out cleaning",
  "Interior paint touch-ups (up to 2 gallons)",
  "Minor drywall repairs (up to 10 holes)",
  "Minor door, cabinet & baseboard repairs",
  "Kitchen & appliance cleaning",
  "Bathroom cleaning & caulking",
  "Air filter replacement (up to 2 standard)",
  "Light bulb replacement (up to 5 standard)",
  "Light pressure washing (up to 200 sq. ft.)",
  "Minor trash removal (up to 5 bags)",
  "Before-and-after photos",
  "Final property condition report",
];

const packageLimits = [
  "Maximum 1,500 sq. ft.",
  "Maximum 3 bedrooms",
  "Maximum 2 bathrooms",
  "Vacant property only",
  "Normal property condition",
  "Excludes major renovations, full repaints & regulated trades",
];

const addons = [
  { name: "Full Room Painting", price: "From $249/room" },
  { name: "Additional Bathroom Cleaning", price: "$59" },
  { name: "Additional Bedroom Cleaning", price: "$49" },
  { name: "Carpet Cleaning", price: "From $99" },
  { name: "Garage Cleaning", price: "From $99" },
  { name: "Additional Pressure Washing", price: "From $129" },
  { name: "Additional Drywall Repairs", price: "From $89" },
  { name: "Additional Trash Removal", price: "From $99" },
  { name: "Door Painting", price: "$59/door" },
  { name: "Refrigerator Deep Cleaning", price: "$49" },
  { name: "Oven Deep Cleaning", price: "$49" },
  { name: "Window Cleaning", price: "From $99" },
  { name: "Minor Handyman Services", price: "$65/hr" },
];

const portalFeatures = [
  { icon: Building2, title: "Register & Manage Multiple Properties", desc: "Add unlimited rental units to your portfolio in minutes." },
  { icon: Clock, title: "Book Online 24/7", desc: "No phone calls. Schedule services any time from any device." },
  { icon: Wrench, title: "Customize Your Package", desc: "Add on extra services specific to each property's needs." },
  { icon: CreditCard, title: "Secure Online Payments", desc: "Card, ACH, Apple Pay & Google Pay — stored safely via Stripe." },
  { icon: Camera, title: "Before & After Photos", desc: "Access professional documentation for every job instantly." },
  { icon: FileText, title: "Digital Reports & Invoices", desc: "Download completion reports, invoices & receipts anytime." },
  { icon: BarChart3, title: "Real-Time Job Tracking", desc: "Live status updates from team assigned to job completed." },
  { icon: Users, title: "Multi-User Team Access", desc: "Invite property managers and coordinators to your account." },
];

const workflow = [
  { step: "01", title: "Create a Free Account", desc: "Register your agency in 2 minutes. No credit card required." },
  { step: "02", title: "Add Your Properties", desc: "Build your portfolio — address, bedrooms, access instructions." },
  { step: "03", title: "Book a Make-Ready", desc: "Select property, choose services, pick a date, pay online." },
  { step: "04", title: "We Handle Everything", desc: "Our team arrives, works through the checklist, documents everything." },
  { step: "05", title: "Get Your Report", desc: "Receive photos, completion report & invoice — ready to share." },
];

const serviceAreas = [
  "Jacksonville, NC", "Richlands, NC", "Hubert, NC", "Swansboro, NC",
  "Sneads Ferry, NC", "Holly Ridge, NC", "New Bern, NC", "Wilmington, NC",
];

export default function PropertyManagementPage() {
  return (
    <>
      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section className="relative bg-[#0A1628] min-h-[92vh] flex items-center overflow-hidden">
        {/* Background image */}
        <div className="absolute inset-0">
          <Image
            src="/pm/hero-concept.webp"
            alt="Property management services"
            fill
            className="object-cover opacity-30"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A1628] via-[#0A1628]/80 to-transparent" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-[#F97316]/20 border border-[#F97316]/40 rounded-full px-4 py-1.5 mb-6">
              <Building2 size={14} className="text-[#F97316]" />
              <span className="text-[#F97316] text-sm font-bold uppercase tracking-widest">
                Property Managers &amp; Landlords
              </span>
            </div>

            <h1 className="text-5xl sm:text-6xl font-black text-white leading-[1.05] mb-6">
              TENANT OUT?{" "}
              <span className="text-[#F97316]">NEW TENANT</span>{" "}
              MOVING IN?
            </h1>

            <p className="text-2xl font-bold text-white/90 mb-4">
              We Get Your Rental Property Move-In Ready{" "}
              <span className="text-[#F97316]">for Only $879.</span>
            </p>

            <p className="text-white/70 text-lg mb-8 leading-relaxed">
              Stop coordinating multiple service providers. DADA HOUSE simplifies rental
              property turnovers with one convenient package, one booking, and one invoice.
            </p>

            {/* Trust signals */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-10">
              {[
                "No phone calls required",
                "Book online 24/7",
                "Secure online payments",
                "Before-and-after photos",
                "Digital completion reports",
                "No monthly fees",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 text-white/80 text-sm">
                  <CheckCircle size={15} className="text-[#F97316] flex-shrink-0" />
                  {item}
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/property-management/register"
                className={cn(
                  buttonVariants(),
                  "bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black px-8 py-4 text-base rounded-xl"
                )}
              >
                BOOK A MAKE-READY SERVICE
                <ArrowRight size={18} className="ml-2" />
              </Link>
              <Link
                href="/property-management/register"
                className="inline-flex items-center justify-center gap-2 px-6 py-4 border-2 border-white/30 hover:border-white text-white font-bold text-sm rounded-xl transition-colors"
              >
                CREATE A FREE BUSINESS ACCOUNT
              </Link>
              <Link
                href="/property-management/login"
                className="inline-flex items-center justify-center gap-2 px-6 py-4 border border-white/20 hover:border-white/50 text-white/70 hover:text-white font-semibold text-sm rounded-xl transition-colors"
              >
                PROPERTY MANAGER LOGIN
              </Link>
            </div>
          </div>
        </div>

        {/* Technician visual */}
        <div className="hidden lg:block absolute right-0 bottom-0 w-[380px]">
          <Image
            src="/pm/technicians/technicien-blanc.webp"
            alt="DADA HOUSE technician"
            width={380}
            height={560}
            className="object-contain"
          />
        </div>
      </section>

      {/* ── PACKAGE ──────────────────────────────────────────────────────── */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-[#F97316] text-sm font-bold uppercase tracking-widest">All-In-One</span>
            <h2 className="text-4xl font-black text-[#0A1628] mt-2 mb-3">
              Rental Make-Ready Package
            </h2>
            <p className="text-slate-500 text-xl font-semibold">One Package. One Price. Move-In Ready.</p>
          </div>

          <div className="grid lg:grid-cols-2 gap-12 items-start">
            {/* What's included */}
            <div>
              <div className="relative rounded-3xl overflow-hidden mb-8 aspect-[4/3]">
                <Image src="/pm/service-cleaning.webp" alt="Move-out cleaning service" fill className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1628]/70 to-transparent" />
                <div className="absolute bottom-4 left-5">
                  <span className="text-white font-black text-2xl">Move-Out Cleaning</span>
                </div>
              </div>

              <h3 className="text-xl font-black text-[#0A1628] mb-5 flex items-center gap-2">
                <ClipboardList size={20} className="text-[#F97316]" />
                What&apos;s Included
              </h3>
              <ul className="grid sm:grid-cols-2 gap-3">
                {packageItems.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle size={17} className="text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-700 text-sm font-medium">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <div className="flex items-start gap-2">
                  <AlertCircle size={16} className="text-amber-600 mt-0.5 flex-shrink-0" />
                  <p className="text-amber-800 text-sm">
                    Major renovations, full interior repaints, and regulated trade work (HVAC,
                    plumbing, electrical) are not included. Estimated completion: 24–48 hours
                    after work begins, subject to property condition and team availability.
                  </p>
                </div>
              </div>
            </div>

            {/* Price card + limits */}
            <div className="space-y-6">
              <div className="bg-[#0A1628] rounded-3xl p-8 text-white">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <div className="text-5xl font-black text-[#F97316]">$879</div>
                    <div className="text-white/60 text-sm mt-1">flat rate · no surprises</div>
                  </div>
                  <div className="bg-[#F97316]/20 rounded-2xl p-4">
                    <Star size={28} className="text-[#F97316]" />
                  </div>
                </div>

                <ul className="space-y-2.5 mb-7">
                  {packageLimits.map((l) => (
                    <li key={l} className="flex items-center gap-2 text-white/80 text-sm">
                      <Shield size={14} className="text-[#F97316] flex-shrink-0" />
                      {l}
                    </li>
                  ))}
                </ul>

                <Link
                  href="/property-management/register"
                  className={cn(
                    buttonVariants(),
                    "w-full bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black py-4 text-base rounded-xl justify-center"
                  )}
                >
                  Book Now — $879
                  <ArrowRight size={16} className="ml-2" />
                </Link>
                <p className="text-center text-white/40 text-xs mt-3">No monthly fees. No long-term commitment.</p>
              </div>

              {/* Before/after photos grid */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { src: "/pm/kitchen-before-after.webp", label: "Kitchen" },
                  { src: "/pm/bathroom-before-after.webp", label: "Bathroom" },
                  { src: "/pm/living-room-before-after.webp", label: "Living Room" },
                  { src: "/pm/house-exterior.webp", label: "Exterior" },
                ].map(({ src, label }) => (
                  <div key={label} className="relative aspect-[4/3] rounded-xl overflow-hidden">
                    <Image src={src} alt={label} fill className="object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <span className="absolute bottom-2 left-2.5 text-white text-xs font-bold">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── ADD-ONS ──────────────────────────────────────────────────────── */}
      <section className="py-20 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-[#F97316] text-sm font-bold uppercase tracking-widest">Optional</span>
            <h2 className="text-3xl font-black text-[#0A1628] mt-2 mb-2">Customize Your Package</h2>
            <p className="text-slate-500">Add exactly what each property needs. Prices update instantly at checkout.</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {addons.map((a) => (
              <div key={a.name} className="bg-white border border-slate-200 rounded-2xl px-5 py-4 hover:border-[#F97316]/40 transition-colors">
                <div className="font-semibold text-[#0A1628] text-sm mb-1">{a.name}</div>
                <div className="text-[#F97316] font-black text-base">{a.price}</div>
              </div>
            ))}
          </div>
          <p className="text-center text-slate-400 text-xs mt-6">All add-on prices are starting rates. Variable-price services require an online estimate before checkout.</p>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────────────────── */}
      <section className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="text-[#F97316] text-sm font-bold uppercase tracking-widest">Simple Process</span>
            <h2 className="text-3xl font-black text-[#0A1628] mt-2">How It Works</h2>
          </div>

          <div className="relative">
            {/* connector line */}
            <div className="hidden lg:block absolute top-8 left-[10%] right-[10%] h-0.5 bg-gradient-to-r from-[#F97316]/20 via-[#F97316] to-[#F97316]/20" />
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
              {workflow.map((w) => (
                <div key={w.step} className="flex flex-col items-center text-center">
                  <div className="relative z-10 w-16 h-16 bg-[#0A1628] rounded-2xl flex items-center justify-center mb-4 border-4 border-white shadow-lg">
                    <span className="text-[#F97316] font-black text-sm">{w.step}</span>
                  </div>
                  <h3 className="font-black text-[#0A1628] mb-1 text-sm">{w.title}</h3>
                  <p className="text-slate-500 text-xs leading-relaxed">{w.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── PORTAL FEATURES ──────────────────────────────────────────────── */}
      <section className="py-24 bg-[#0A1628]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <span className="text-[#F97316] text-sm font-bold uppercase tracking-widest">Free Portal</span>
              <h2 className="text-4xl font-black text-white mt-3 mb-4">
                Everything Available Online —<br />
                <span className="text-[#F97316]">No Phone Calls Required.</span>
              </h2>
              <p className="text-white/60 text-lg mb-8 leading-relaxed">
                Your free DADA HOUSE business account gives you a complete dashboard to register
                properties, place orders, track jobs, and access all your documents — 24/7,
                from any device.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  href="/property-management/register"
                  className={cn(buttonVariants(), "bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black px-7 py-4 rounded-xl")}
                >
                  Create Free Business Account
                  <ArrowRight size={16} className="ml-2" />
                </Link>
                <Link
                  href="/property-management/login"
                  className="inline-flex items-center gap-2 px-7 py-4 border border-white/20 hover:border-white/50 text-white/70 hover:text-white font-semibold rounded-xl transition-colors text-sm"
                >
                  Sign In
                  <ChevronRight size={15} />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {portalFeatures.map((f) => (
                <div key={f.title} className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-[#F97316]/40 transition-colors">
                  <div className="w-10 h-10 bg-[#F97316]/20 rounded-xl flex items-center justify-center mb-3">
                    <f.icon size={20} className="text-[#F97316]" />
                  </div>
                  <h3 className="text-white font-bold text-sm mb-1 leading-tight">{f.title}</h3>
                  <p className="text-white/50 text-xs leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── SERVICES PHOTOS ──────────────────────────────────────────────── */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-[#F97316] text-sm font-bold uppercase tracking-widest">Our Work</span>
            <h2 className="text-3xl font-black text-[#0A1628] mt-2">Professional Turnover Services</h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { src: "/pm/service-cleaning.webp", label: "Deep Cleaning" },
              { src: "/pm/service-painting.webp", label: "Paint Touch-Ups" },
              { src: "/pm/service-repairs.webp", label: "Minor Repairs" },
              { src: "/pm/service-pressure-washing.webp", label: "Pressure Washing" },
            ].map(({ src, label }) => (
              <div key={label} className="relative aspect-[3/4] rounded-2xl overflow-hidden group">
                <Image src={src} alt={label} fill className="object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1628]/80 to-transparent" />
                <span className="absolute bottom-4 left-4 text-white font-bold text-sm">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SERVICE AREAS ────────────────────────────────────────────────── */}
      <section className="py-16 bg-[#F8FAFC]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-[#F97316] text-sm font-bold uppercase tracking-widest">Coverage</span>
          <h2 className="text-2xl font-black text-[#0A1628] mt-2 mb-6">Service Areas — Eastern North Carolina</h2>
          <div className="flex flex-wrap justify-center gap-3">
            {serviceAreas.map((area) => (
              <span key={area} className="px-4 py-2 bg-white border border-slate-200 rounded-full text-sm font-semibold text-[#0A1628]">
                {area}
              </span>
            ))}
          </div>
          <p className="text-slate-400 text-sm mt-4">Don&apos;t see your city? Contact us — we&apos;re expanding.</p>
        </div>
      </section>

      {/* ── WHO IT'S FOR ─────────────────────────────────────────────────── */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-[#F97316] text-sm font-bold uppercase tracking-widest">Who We Work With</span>
            <h2 className="text-3xl font-black text-[#0A1628] mt-2">Built for Property Professionals</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: "Real Estate Agencies", img: "/pm/partner-concept.webp" },
              { title: "Property Management Companies", img: "/pm/portal-concept.webp" },
              { title: "Independent Property Managers", img: "/pm/workflow-concept.webp" },
              { title: "Landlords & Investors", img: "/pm/team-concept.webp" },
            ].map(({ title, img }) => (
              <div key={title} className="relative rounded-2xl overflow-hidden aspect-[3/4] group">
                <Image src={img} alt={title} fill className="object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1628] via-[#0A1628]/30 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <p className="text-white font-black text-sm leading-tight">{title}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ────────────────────────────────────────────────────── */}
      <section className="py-20 bg-[#0A1628]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <h2 className="text-4xl font-black text-white mb-4 leading-tight">
                You manage the properties.<br />
                <span className="text-[#F97316]">We get them move-in ready.</span>
              </h2>
              <p className="text-white/60 mb-8">
                Create your free DADA HOUSE business account and book your first make-ready service entirely online — no calls, no paperwork.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  href="/property-management/register"
                  className={cn(buttonVariants(), "bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black px-8 py-4 rounded-xl")}
                >
                  Create Free Account
                  <ArrowRight size={16} className="ml-2" />
                </Link>
                <a
                  href="tel:+18449280875"
                  className="inline-flex items-center gap-2 px-7 py-4 border border-white/20 hover:border-white/50 text-white/70 hover:text-white font-bold rounded-xl transition-colors text-sm"
                >
                  <Phone size={16} />
                  (844) 928-0875
                </a>
              </div>
            </div>
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden">
              <Image src="/pm/package-concept.webp" alt="Make-ready package" fill className="object-cover" />
            </div>
          </div>
        </div>
      </section>

      <CTASection />
    </>
  );
}
