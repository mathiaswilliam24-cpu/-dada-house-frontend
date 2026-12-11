import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle, ArrowRight, Phone, Droplets, Wind, Layers, Shield, Star, Home, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import CTASection from "@/components/home/cta-section";

export const metadata: Metadata = {
  title: "Home Maintenance Plan Jacksonville NC — $389/Year | DADA HOUSE",
  description:
    "Jacksonville NC home maintenance plan — $389/year. 2 visits: exterior house washing, AC coil cleaning, gutter cleaning, driveway pressure washing & preventive inspection. Military discount. No contracts.",
  alternates: { canonical: "/home-plan/jacksonville" },
};

const planIncludes = [
  {
    icon: Droplets,
    title: "Exterior House Washing",
    sub: "Siding & Façade",
    desc: "Professional pressure washing removes dirt, mold, salt air buildup, and algae — common in coastal NC. Protects your siding and paint from premature damage.",
    color: "text-blue-500",
    bg: "bg-blue-50 border-blue-200",
  },
  {
    icon: Wind,
    title: "AC System Cleaning",
    sub: "Condenser Coils",
    desc: "Thorough cleaning of your outdoor AC condenser unit — Jacksonville's humidity and pollen clog coils fast. A clean coil reduces cooling costs by up to 30%.",
    color: "text-cyan-500",
    bg: "bg-cyan-50 border-cyan-200",
  },
  {
    icon: Layers,
    title: "Gutter Cleaning",
    sub: "Full Clear-Out",
    desc: "Complete gutter and downspout cleaning — removes leaves, pine needles, and debris that cause water damage and foundation issues, especially after storm season.",
    color: "text-green-500",
    bg: "bg-green-50 border-green-200",
  },
  {
    icon: Droplets,
    title: "Driveway Pressure Washing",
    sub: "High-Pressure Clean",
    desc: "Removes oil stains, algae, and dirt buildup. Jacksonville's humidity causes fast algae growth on concrete — we restore it to like-new condition.",
    color: "text-purple-500",
    bg: "bg-purple-50 border-purple-200",
  },
  {
    icon: Shield,
    title: "Preventive Exterior Inspection",
    sub: "Report Included",
    desc: "Visual inspection of your home's exterior — we identify early signs of damage before they become costly repairs. Written report provided after every visit.",
    color: "text-orange-500",
    bg: "bg-orange-50 border-orange-200",
  },
];

const faqs = [
  {
    q: "Do you serve the entire Jacksonville NC area?",
    a: "Yes — we serve Jacksonville NC and surrounding areas including Camp Lejeune, Richlands, Sneads Ferry, Surf City, and Swansboro.",
  },
  {
    q: "Is there a military discount?",
    a: "Yes. We offer a military discount for active duty, veterans, and their families. Mention your service when booking.",
  },
  {
    q: "What if I need extra services between visits?",
    a: "Plan members receive priority scheduling and discounted rates on any additional services booked throughout the year.",
  },
  {
    q: "Is there a contract?",
    a: "No contracts. The plan is billed annually at $389. Cancel any time.",
  },
  {
    q: "How long does each visit take?",
    a: "Typically 2–3 hours depending on your home size. We'll give you a time window and send a reminder the day before.",
  },
];

export default function HomePlanJacksonvillePage() {
  return (
    <>
      {/* Hero */}
      <section className="hero-gradient py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F7921A]/10 border border-[#F7921A]/30 text-[#F7921A] text-xs font-bold rounded-full uppercase tracking-wider">
              <MapPin size={12} />Jacksonville, NC
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-[#1B3FA8] mb-4 leading-tight">
            Home Maintenance Plan<br />
            <span className="text-[#F7921A]">Jacksonville, NC</span>
          </h1>
          <p className="text-xl text-slate-500 max-w-2xl mx-auto mb-3">
            Everything your home needs — exterior washing, AC cleaning, gutters & driveway. Two full visits per year. <strong className="text-slate-700">$389 flat. No contracts.</strong>
          </p>
          <p className="text-sm text-slate-400 mb-8">
            Serving Jacksonville · Camp Lejeune · Sneads Ferry · Surf City · Swansboro
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/home-maintenance-plan/enroll" className={cn(buttonVariants({ variant: "default", size: "lg" }), "gap-2")}>
              Enroll Now — $389/Year <ArrowRight size={16} />
            </Link>
            <Link href="tel:+18449280875" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "gap-2")}>
              <Phone size={16} /> (844) 928-0875
            </Link>
          </div>
          <p className="text-xs text-slate-400 mt-4">Military discount available · No contracts · Cancel anytime</p>
        </div>
      </section>

      {/* Price highlight */}
      <section className="py-10 bg-white border-b border-slate-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#1B3FA8] rounded-2xl p-8 text-center text-white">
            <p className="text-sm font-bold uppercase tracking-widest text-blue-200 mb-2">Annual Plan — Jacksonville NC</p>
            <div className="flex items-baseline justify-center gap-2 mb-3">
              <span className="text-6xl font-black">$389</span>
              <span className="text-blue-200 text-xl">/year</span>
            </div>
            <p className="text-blue-100 mb-6">2 complete exterior service visits · 5 services per visit · Priority scheduling</p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm mb-6">
              {["House Washing", "AC Coil Clean", "Gutter Clean", "Driveway Wash", "Inspection"].map((s) => (
                <div key={s} className="flex flex-col items-center gap-1">
                  <CheckCircle size={16} className="text-[#F7921A]" />
                  <span className="text-blue-100">{s}</span>
                </div>
              ))}
            </div>
            <Link href="/home-maintenance-plan/enroll" className={cn(buttonVariants({ size: "lg" }), "bg-[#F7921A] hover:bg-[#e07d10] text-white gap-2")}>
              Enroll Today <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* What's included */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-[#1B3FA8] mb-3">What's Included Every Visit</h2>
            <p className="text-slate-500 max-w-xl mx-auto">Each of your 2 annual visits covers all 5 services — no upsells, no add-on fees.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {planIncludes.map((item) => (
              <div key={item.title} className={`bg-white rounded-xl border p-6 ${item.bg}`}>
                <div className="flex items-center gap-3 mb-3">
                  <item.icon size={22} className={item.color} />
                  <div>
                    <p className="font-bold text-slate-800">{item.title}</p>
                    <p className="text-xs text-slate-400">{item.sub}</p>
                  </div>
                </div>
                <p className="text-sm text-slate-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
            {/* Bonus card */}
            <div className="bg-[#F7921A]/5 border border-[#F7921A]/30 rounded-xl p-6 flex flex-col justify-center">
              <Star size={22} className="text-[#F7921A] mb-3" />
              <p className="font-bold text-slate-800 mb-1">Member Perks</p>
              <ul className="text-sm text-slate-500 space-y-1">
                <li className="flex items-center gap-1.5"><CheckCircle size={12} className="text-green-500" />Priority scheduling</li>
                <li className="flex items-center gap-1.5"><CheckCircle size={12} className="text-green-500" />Discounts on extra services</li>
                <li className="flex items-center gap-1.5"><CheckCircle size={12} className="text-green-500" />Written inspection report</li>
                <li className="flex items-center gap-1.5"><CheckCircle size={12} className="text-green-500" />Military discount available</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Why Jacksonville homes need this */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-black text-[#1B3FA8] mb-4">Why Jacksonville NC Homes Need Regular Maintenance</h2>
              <div className="space-y-4 text-slate-500">
                <p>Jacksonville's coastal climate — high humidity, salt air, and intense summer heat — accelerates wear on home exteriors faster than inland areas.</p>
                <p>Mold and algae grow rapidly on siding, driveways, and gutters. The AC runs harder in summer. Storm season brings debris and gutter clogs.</p>
                <p>Our plan is designed specifically for the demands of coastal NC homes — 2 visits timed around spring and fall to keep your home protected year-round.</p>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {[
                  "Coastal humidity & salt air",
                  "Hurricane & storm season",
                  "Fast mold & algae growth",
                  "Intense summer AC demand",
                  "Heavy pollen & pine needles",
                  "Military family schedules",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle size={14} className="text-[#F7921A] shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-slate-50 rounded-2xl p-8">
              <h3 className="font-black text-[#1B3FA8] text-xl mb-4">Service Area — Jacksonville NC</h3>
              <div className="grid grid-cols-2 gap-2 text-sm text-slate-500 mb-6">
                {[
                  "Jacksonville", "Camp Lejeune",
                  "Sneads Ferry", "Surf City",
                  "Swansboro", "Richlands",
                  "Hubert", "Holly Ridge",
                ].map((city) => (
                  <div key={city} className="flex items-center gap-1.5">
                    <MapPin size={12} className="text-[#F7921A]" />
                    {city}
                  </div>
                ))}
              </div>
              <Link href="/home-maintenance-plan/enroll" className={cn(buttonVariants({ variant: "default", size: "lg" }), "w-full gap-2 justify-center")}>
                Enroll Now — $389/Year <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-black text-[#1B3FA8] mb-10 text-center">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {faqs.map((faq) => (
              <div key={faq.q} className="bg-white rounded-xl border border-slate-100 p-6">
                <h3 className="font-bold text-slate-800 mb-2">{faq.q}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CTASection />
    </>
  );
}
