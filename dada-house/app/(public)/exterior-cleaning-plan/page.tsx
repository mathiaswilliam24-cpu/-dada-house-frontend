import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle, ArrowRight, Phone, Star } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Exterior Cleaning Plan — $199 | DADA HOUSE",
  description: "Home exterior washing, driveway cleaning & gutter cleaning in one package. $199 flat — no hidden fees. Serving Texas & North Carolina.",
};

export default function ExteriorCleaningPlanPage() {
  return (
    <main className="min-h-screen bg-white">

      {/* Hero — full-width background image */}
      <section className="relative w-full">
        <Image
          src="/exterior-cleaning-hero.png"
          alt="DADA HOUSE Exterior Cleaning Plan — $199 flat rate"
          width={1920}
          height={800}
          className="w-full h-auto object-cover"
          priority
        />
        {/* Overlay CTA at bottom of image on mobile */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-full max-w-xs px-4 sm:hidden">
          <Link
            href="/booking"
            className={cn(buttonVariants(), "w-full justify-center bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black py-4 rounded-xl text-base")}
          >
            Book Now — $199 <ArrowRight size={16} className="ml-2" />
          </Link>
        </div>
      </section>

      {/* CTA bar below image — desktop */}
      <section className="bg-[#0A1628] py-6 px-4 hidden sm:block">
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/booking"
            className={cn(buttonVariants(), "bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black px-10 py-4 rounded-xl text-lg justify-center")}
          >
            Book Now — $199 <ArrowRight size={18} className="ml-2" />
          </Link>
          <a
            href="tel:+18449280875"
            className="inline-flex items-center justify-center gap-2 border border-white/20 hover:border-white/40 text-white font-bold px-8 py-4 rounded-xl transition-colors text-base"
          >
            <Phone size={16} /> Call (844) 928-0875
          </a>
        </div>
        <p className="text-white/40 text-sm text-center mt-3">No hidden fees · Same-week availability · Licensed &amp; insured</p>
      </section>

      {/* Why DADA HOUSE */}
      <section className="py-16 px-4">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-black text-[#0A1628] text-center mb-8">Why DADA HOUSE?</h2>
          <ul className="space-y-3">
            {[
              "Licensed, insured, and background-checked technicians",
              "Before & after photos provided after every visit",
              "Flat $199 rate — no surprises on the invoice",
              "Same-week scheduling available in most areas",
              "Satisfaction guaranteed — we come back if you're not happy",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3 text-slate-700">
                <CheckCircle size={18} className="text-[#F97316] mt-0.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Review */}
      <section className="py-12 px-4 bg-slate-50">
        <div className="max-w-2xl mx-auto text-center">
          <div className="flex justify-center gap-1 mb-3">
            {[...Array(5)].map((_, i) => <Star key={i} size={20} className="fill-[#F97316] text-[#F97316]" />)}
          </div>
          <blockquote className="text-slate-700 text-lg italic mb-3">
            &ldquo;They did my exterior, driveway, and gutters in under 3 hours. The house looks brand new. Absolutely worth every penny.&rdquo;
          </blockquote>
          <p className="text-slate-400 text-sm font-semibold">— Maria T., Jacksonville NC</p>
        </div>
      </section>

      {/* All Services Showcase */}
      <section className="py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-black text-[#0A1628] text-center mb-2">Explore All Our Services</h2>
          <p className="text-slate-500 text-center mb-10">One call, one team — everything your home needs.</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[
              { emoji: "❄️", label: "Air Conditioning", sub: "Installation & repair", href: "/booking?service=Air+Conditioning" },
              { emoji: "🔥", label: "Heating", sub: "Furnace & heat pump", href: "/booking?service=Heating" },
              { emoji: "🛡️", label: "HVAC Maintenance", sub: "$199 / year", href: "/hvac-maintenance-plan", badge: "Plan" },
              { emoji: "🏡", label: "Home Maintenance", sub: "$389 / year", href: "/home-maintenance-plan", badge: "Plan" },
              { emoji: "🏗️", label: "Remodeling", sub: "Kitchen, bath & more", href: "/booking?service=Remodeling" },
              { emoji: "🎨", label: "Painting", sub: "Interior & exterior", href: "/booking?service=Painting" },
              { emoji: "🔨", label: "Handyman", sub: "Repairs & installs", href: "/booking?service=Handyman" },
              { emoji: "💨", label: "Air Duct Cleaning", sub: "Improve air quality", href: "/booking?service=Air+Duct+Cleaning" },
            ].map(({ emoji, label, sub, href, badge }) => (
              <Link
                key={label}
                href={href}
                className="group flex flex-col items-center gap-2 rounded-2xl border border-slate-200 hover:border-[#F97316]/60 bg-white hover:bg-orange-50/40 p-5 transition-all text-center"
              >
                <span className="text-3xl">{emoji}</span>
                <div>
                  <p className="font-bold text-[#0A1628] text-sm leading-tight">{label}</p>
                  {badge && <span className="inline-block text-[10px] font-black uppercase tracking-wide bg-[#F97316] text-white px-1.5 py-0.5 rounded mt-0.5">{badge}</span>}
                  <p className="text-slate-400 text-xs mt-0.5">{sub}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 px-4 bg-[#0A1628] text-white text-center">
        <div className="max-w-xl mx-auto">
          <h2 className="text-3xl font-black mb-4">Ready to Book?</h2>
          <p className="text-white/60 mb-8">Schedule online in 2 minutes or call us directly.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/booking"
              className={cn(buttonVariants(), "bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black px-8 py-4 rounded-xl text-base justify-center")}
            >
              Book Online — $199 <ArrowRight size={16} className="ml-2" />
            </Link>
            <a
              href="tel:+18449280875"
              className="inline-flex items-center justify-center gap-2 border border-white/20 hover:border-white/40 text-white font-bold px-8 py-4 rounded-xl transition-colors text-base"
            >
              <Phone size={16} /> Call (844) 928-0875
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
