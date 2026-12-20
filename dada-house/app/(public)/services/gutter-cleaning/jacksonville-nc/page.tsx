import type { Metadata } from "next";
import Link from "next/link";
import { Phone, CheckCircle, MapPin, Calendar } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import CTASection from "@/components/home/cta-section";
import StickyCallBar from "@/components/services/sticky-call-bar";

export const metadata: Metadata = {
  title: "Gutter Cleaning Jacksonville NC — DADA HOUSE",
  description:
    "Professional gutter cleaning in Jacksonville, NC. We flush gutters, clear downspouts, and inspect for damage. Same-day availability. Military discount. Call (844) 928-0875.",
  alternates: { canonical: "/services/gutter-cleaning/jacksonville-nc" },
};

const included = [
  "Leaf & debris removal from all gutters",
  "Full gutter flush — every section",
  "Downspout unclogging & flush test",
  "Gutter slope & hanger inspection",
  "Fascia board & roof edge check",
  "Minor repairs on-site (loose hangers, reseal joints)",
  "Before & after photos provided",
  "Debris bagged and hauled away",
];

const faqs = [
  {
    q: "How often should I clean my gutters in Jacksonville NC?",
    a: "At least twice a year — once in late spring after oak pollen and seed drops, and once in late fall after the leaves have fallen. Jacksonville's pine trees also drop needles year-round, so some homes benefit from 3-4 cleanings per year.",
  },
  {
    q: "What happens if I don't clean my gutters?",
    a: "Clogged gutters overflow and push water against your fascia boards, siding, and foundation. Over time this causes rot, mold, foundation settling, and basement flooding — all far more expensive than a routine cleaning.",
  },
  {
    q: "Do you do same-day gutter cleaning in Jacksonville?",
    a: "Yes. We serve Jacksonville, Onslow County, and surrounding areas with same-day and next-day availability. Book online or call (844) 928-0875 to check today's schedule.",
  },
  {
    q: "Is there a military discount?",
    a: "Yes — DADA HOUSE offers a military discount for all active-duty, veterans, and military families in the Jacksonville NC area. Mention your military status when you book.",
  },
];

export default function GutterCleaningJacksonvilleNC() {
  return (
    <>
      <section className="hero-gradient py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <MapPin size={16} className="text-[#F7921A]" />
            <span className="text-[#F7921A] text-sm font-bold uppercase tracking-wider">Jacksonville, NC — Onslow County</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-white mb-5">
            Gutter Cleaning in Jacksonville, NC
          </h1>
          <p className="text-blue-200 text-xl max-w-2xl mx-auto mb-8">
            Serving Camp Lejeune, Onslow County, and all of Jacksonville. We flush, clear, and inspect your gutters — same day, flat-rate pricing, military discount available.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/booking" className={cn(buttonVariants({ size: "lg" }), "gap-2 font-bold text-base")}>
              <Calendar size={18} />
              Book Gutter Cleaning
            </Link>
            <a href="tel:+18449280875" className="flex items-center gap-2 text-white/70 hover:text-white text-sm font-semibold transition-colors">
              <Phone size={14} />
              Call (844) 928-0875
            </a>
          </div>
        </div>
        <div className="wave-divider">
          <svg viewBox="0 0 1440 50" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,25 C360,50 1080,0 1440,25 L1440,50 L0,50 Z" fill="#ffffff" />
          </svg>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-black text-[#1B3FA8] mb-8 text-center">Everything Included — One Flat Rate</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {included.map((item) => (
              <div key={item} className="flex items-start gap-3 bg-[#F8FAFC] border border-slate-200 rounded-xl p-4">
                <CheckCircle size={16} className="text-[#F7921A] mt-0.5 shrink-0" />
                <span className="text-slate-700 text-sm font-medium">{item}</span>
              </div>
            ))}
          </div>
          <div className="text-center mt-10">
            <Link href="/booking" className={cn(buttonVariants({ size: "lg" }), "gap-2 font-bold")}>
              <Calendar size={16} />
              Book Now — Jacksonville NC
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#F8FAFC]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-black text-[#1B3FA8] mb-8 text-center">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {faqs.map((faq) => (
              <div key={faq.q} className="bg-white border border-slate-200 rounded-2xl p-6">
                <h3 className="text-[#1B3FA8] font-bold mb-2">{faq.q}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CTASection />
      <StickyCallBar serviceName="Gutter Cleaning" />
    </>
  );
}
