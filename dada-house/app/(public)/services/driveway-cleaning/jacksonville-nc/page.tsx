import type { Metadata } from "next";
import Link from "next/link";
import { Phone, CheckCircle, MapPin, Calendar } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import CTASection from "@/components/home/cta-section";
import StickyCallBar from "@/components/services/sticky-call-bar";

export const metadata: Metadata = {
  title: "Driveway Cleaning Jacksonville NC — DADA HOUSE",
  description:
    "Professional driveway pressure washing in Jacksonville, NC. Remove oil stains, mold, mildew & tire marks from concrete and asphalt. Same-day service. Military discount. Call (844) 928-0875.",
  alternates: { canonical: "/services/driveway-cleaning/jacksonville-nc" },
};

const included = [
  "High-pressure concrete & asphalt wash",
  "Oil & grease stain pre-treatment",
  "Tire mark removal",
  "Mold, mildew & algae treatment",
  "Edge & border cleaning",
  "Curb & street apron wash",
  "Eco-friendly detergents — safe for lawn",
  "Before & after photos provided",
];

const faqs = [
  {
    q: "How often should I pressure wash my driveway in Jacksonville NC?",
    a: "Once or twice a year is typical. Jacksonville's humid climate accelerates mold, mildew, and algae growth on concrete. If you have pine trees nearby, pollen and sap make quarterly cleaning worthwhile.",
  },
  {
    q: "Can you remove oil stains from my driveway?",
    a: "Yes. We pre-treat oil and grease stains with professional degreasers before pressure washing. Most fresh to medium-age stains come out completely. Very old or deep stains may lighten significantly but not fully disappear.",
  },
  {
    q: "Is pressure washing safe for my concrete driveway?",
    a: "Absolutely. We use the correct PSI settings for your surface type. Too much pressure can pit concrete — our technicians are trained to match pressure to the material, whether concrete, asphalt, or pavers.",
  },
  {
    q: "Do you offer a military discount in Jacksonville?",
    a: "Yes — we offer a military discount for active-duty, veterans, and military families at Camp Lejeune and throughout Onslow County. Mention it when booking.",
  },
];

export default function DrivewayCleaningJacksonvilleNC() {
  return (
    <>
      <section className="hero-gradient py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <MapPin size={16} className="text-[#F7921A]" />
            <span className="text-[#F7921A] text-sm font-bold uppercase tracking-wider">Jacksonville, NC — Onslow County</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-white mb-5">
            Driveway Cleaning in Jacksonville, NC
          </h1>
          <p className="text-blue-200 text-xl max-w-2xl mx-auto mb-8">
            Oil stains, mold, mildew, tire marks — gone in one visit. Commercial-grade pressure washing serving Camp Lejeune, Onslow County, and all of Jacksonville NC.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/booking" className={cn(buttonVariants({ size: "lg" }), "gap-2 font-bold text-base")}>
              <Calendar size={18} />
              Book Driveway Cleaning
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
      <StickyCallBar serviceName="Driveway Cleaning" />
    </>
  );
}
