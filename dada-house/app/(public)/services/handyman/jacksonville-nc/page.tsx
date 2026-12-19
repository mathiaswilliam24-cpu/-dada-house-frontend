import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Phone, CheckCircle, MapPin, Wrench, Tv, Package, Scissors } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import CTASection from "@/components/home/cta-section";
import StickyCallBar from "@/components/services/sticky-call-bar";

export const metadata: Metadata = {
  title: "Handyman Services Jacksonville NC — DADA HOUSE",
  description:
    "Professional handyman services in Jacksonville, NC. TV mounting, furniture assembly, door repair, ceiling fan installation, pressure washing & more. Same-day availability. Military discount. Call (844) 928-0875.",
  alternates: { canonical: "/services/handyman/jacksonville-nc" },
};

const tasks = [
  {
    icon: Tv,
    category: "Installation",
    items: [
      "TV Mounting & Cable Management",
      "Ceiling Fan Installation",
      "Light Fixture Replacement",
      "Shelf & Closet Installation",
      "Smart Thermostat Install",
      "Curtain & Blind Hanging",
    ],
  },
  {
    icon: Package,
    category: "Assembly",
    items: [
      "Furniture Assembly (IKEA, Amazon, etc.)",
      "Outdoor Furniture & Grills",
      "Office Desk & Chair Assembly",
      "Bed Frame & Headboard Assembly",
      "Storage Unit Assembly",
      "Playground & Swing Sets",
    ],
  },
  {
    icon: Wrench,
    category: "Repairs",
    items: [
      "Door Hinge & Lock Repair",
      "Window Screen Replacement",
      "Caulking & Weatherstripping",
      "Drywall Patch (small holes)",
      "Cabinet Door & Drawer Repair",
      "Fence & Gate Repair",
    ],
  },
  {
    icon: Scissors,
    category: "Outdoor & Exterior",
    items: [
      "Pressure Washing (Driveway, Deck, Siding)",
      "Gutter Cleaning & Inspection",
      "Deck Staining & Sealing",
      "Exterior Caulking",
      "Mailbox Installation",
      "Exterior Light Fixtures",
    ],
  },
];

const whyUs = [
  "Same-day and next-day availability",
  "Background-checked, vetted technicians",
  "Flat-rate pricing — no surprise fees",
  "No diagnostic fee",
  "Military discount for active duty & veterans",
  "Serving Camp Lejeune & all of Jacksonville NC",
  "Before & after photos on every job",
  "Satisfaction guaranteed",
];

const faqs = [
  {
    q: "Do you serve the Camp Lejeune area?",
    a: "Yes — we serve all of Jacksonville NC including Camp Lejeune, Sneads Ferry, Surf City, Richlands, Hubert, and Holly Ridge.",
  },
  {
    q: "Is there a military discount?",
    a: "Yes. We offer a military discount for active duty service members, veterans, and their families. Mention your service when booking.",
  },
  {
    q: "Do you charge a diagnostic fee?",
    a: "No diagnostic fee. We provide flat-rate pricing upfront before starting any work — no surprise fees.",
  },
  {
    q: "How quickly can you come out?",
    a: "We offer same-day and next-day availability for most handyman services in the Jacksonville NC area.",
  },
  {
    q: "What if the job turns out to be bigger than expected?",
    a: "We'll always communicate with you before proceeding if a job requires more than initially scoped. No surprises.",
  },
];

export default function HandymanJacksonvilleNcPage() {
  return (
    <>
      {/* Hero */}
      <section className="hero-gradient py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F7921A]/10 border border-[#F7921A]/30 text-[#F7921A] text-xs font-bold rounded-full uppercase tracking-wider">
              <MapPin size={12} />Jacksonville, NC
            </span>
            <span className="inline-block px-3 py-1 bg-blue-50 border border-blue-200 text-blue-600 text-xs font-bold rounded-full uppercase tracking-wider">
              Most Popular Service
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-[#1B3FA8] mb-4 leading-tight">
            Handyman Services<br />
            <span className="text-[#F7921A]">Jacksonville, NC</span>
          </h1>
          <p className="text-xl text-slate-500 max-w-2xl mx-auto mb-3">
            TV mounting, furniture assembly, door repairs, ceiling fans, pressure washing & more.
            <strong className="text-slate-700"> Same-day availability. No diagnostic fee. Flat-rate pricing.</strong>
          </p>
          <p className="text-sm text-slate-400 mb-8">
            Serving Jacksonville · Camp Lejeune · Sneads Ferry · Surf City · Swansboro · Richlands
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/booking" className={cn(buttonVariants({ variant: "default", size: "lg" }), "gap-2")}>
              Book a Handyman <ArrowRight size={16} />
            </Link>
            <Link href="tel:+18449280875" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "gap-2")}>
              <Phone size={16} /> (844) 928-0875
            </Link>
          </div>
          <p className="text-xs text-slate-400 mt-4">Military discount available · Flat-rate pricing · No diagnostic fee</p>
        </div>
      </section>

      {/* Services grid */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-[#1B3FA8] mb-3">What We Handle in Jacksonville NC</h2>
            <p className="text-slate-500 max-w-xl mx-auto">From quick fixes to furniture assembly — one call, one crew, done right.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {tasks.map((group) => (
              <div key={group.category} className="bg-slate-50 rounded-xl p-6 border border-slate-100">
                <div className="flex items-center gap-2 mb-4">
                  <group.icon size={18} className="text-[#F7921A]" />
                  <h3 className="font-bold text-slate-800">{group.category}</h3>
                </div>
                <ul className="space-y-2">
                  {group.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-slate-500">
                      <CheckCircle size={14} className="text-green-500 mt-0.5 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why choose us */}
      <section className="py-20 bg-[#1B3FA8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-black text-white mb-3">Why Jacksonville NC Chooses DADA HOUSE</h2>
            <p className="text-blue-200 max-w-xl mx-auto">Trusted by homeowners and military families throughout the Jacksonville area.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {whyUs.map((reason) => (
              <div key={reason} className="flex items-start gap-3 bg-white/10 rounded-xl p-4">
                <CheckCircle size={16} className="text-[#F7921A] mt-0.5 shrink-0" />
                <span className="text-sm text-blue-100">{reason}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA with price */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-black text-[#1B3FA8] mb-4">Book a Handyman in Jacksonville NC Today</h2>
          <p className="text-slate-500 mb-6 max-w-xl mx-auto">
            Same-day and next-day availability. Flat-rate pricing with no diagnostic fee. Military discount available.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/booking" className={cn(buttonVariants({ variant: "default", size: "lg" }), "gap-2")}>
              Book Online Now <ArrowRight size={16} />
            </Link>
            <Link href="tel:+18449280875" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "gap-2")}>
              <Phone size={16} /> Call (844) 928-0875
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-black text-[#1B3FA8] mb-10 text-center">FAQs — Handyman Jacksonville NC</h2>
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
      <StickyCallBar serviceName="Handyman" />
    </>
  );
}
