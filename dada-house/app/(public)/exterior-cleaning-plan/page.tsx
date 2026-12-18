import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle, Home, Droplets, Layers, ArrowRight, Phone, Star } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Exterior Cleaning Plan — $199 | DADA HOUSE",
  description: "Home exterior washing, driveway cleaning & gutter cleaning in one package. $199 flat — no hidden fees. Serving Jacksonville, NC and surrounding areas.",
};

const SERVICES = [
  {
    icon: Home,
    title: "Home Exterior Cleaning",
    desc: "Professional pressure washing of your home's siding, façade, and surfaces — removes dirt, mold, mildew, and algae that damage paint and siding.",
  },
  {
    icon: Layers,
    title: "Driveway Cleaning",
    desc: "High-pressure washing of your driveway — removes oil stains, dirt, algae, and discoloration to restore a clean, like-new appearance.",
  },
  {
    icon: Droplets,
    title: "Gutter Cleaning",
    desc: "Complete gutter and downspout clearing — removes leaves, debris, and blockages that cause water damage, roof rot, and foundation issues.",
  },
];

export default function ExteriorCleaningPlanPage() {
  return (
    <main className="min-h-screen bg-white">
      {/* Hero */}
      <section className="bg-[#0A1628] text-white pt-20 pb-16 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-[#F97316]/20 border border-[#F97316]/30 text-[#F97316] text-sm font-black px-4 py-1.5 rounded-full mb-6 uppercase tracking-wider">
            One-Time Service Package
          </div>
          <h1 className="text-4xl sm:text-5xl font-black mb-4 leading-tight">
            Exterior Cleaning Plan
          </h1>
          <p className="text-white/60 text-lg mb-8 max-w-xl mx-auto">
            Three essential exterior services in one visit — your home looking its best, guaranteed.
          </p>
          <div className="flex items-end justify-center gap-2 mb-10">
            <span className="text-7xl font-black text-[#F97316]">$199</span>
            <span className="text-white/50 text-lg pb-3">flat rate</span>
          </div>
          <Link
            href="/booking?service=Exterior+Cleaning+Plan"
            className={cn(buttonVariants(), "bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black px-10 py-4 rounded-xl text-lg")}
          >
            Book Now <ArrowRight size={18} className="ml-2" />
          </Link>
          <p className="text-white/40 text-sm mt-4">No hidden fees · Same-week availability · Licensed & insured</p>
        </div>
      </section>

      {/* Services included */}
      <section className="py-16 px-4 bg-slate-50">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-black text-[#0A1628] text-center mb-10">What&apos;s Included</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {SERVICES.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.title} className="bg-white border border-slate-200 rounded-2xl p-6">
                  <div className="w-12 h-12 bg-[#F97316]/10 rounded-xl flex items-center justify-center mb-4">
                    <Icon size={22} className="text-[#F97316]" />
                  </div>
                  <h3 className="font-black text-[#0A1628] mb-2">{s.title}</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why choose */}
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

      {/* Reviews */}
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

      {/* CTA */}
      <section className="py-16 px-4 bg-[#0A1628] text-white text-center">
        <div className="max-w-xl mx-auto">
          <h2 className="text-3xl font-black mb-4">Ready to Book?</h2>
          <p className="text-white/60 mb-8">Schedule online in 2 minutes or call us directly.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/booking?service=Exterior+Cleaning+Plan"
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
