import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Phone, AlertTriangle } from "lucide-react";
import CTASection from "@/components/home/cta-section";

export const metadata: Metadata = {
  title: "Home Services — HVAC, Plumbing, Handyman & Remodeling | DADA HOUSE",
  description:
    "DADA HOUSE offers AC, heating, plumbing, handyman, remodeling & home maintenance plan services in Texas & North Carolina. Same-day service. Call (844) 928-0875.",
};

const services = [
  {
    slug: "air-conditioning",
    label: "Air Conditioning",
    emoji: "❄️",
    comingSoon: true,
    image: "https://images.unsplash.com/photo-1718203862467-c33159fdc504?w=640&q=80&fit=crop",
    imageAlt: "Air conditioning unit installed on exterior brick wall",
    description:
      "Expert AC installation, repair, and seasonal tune-ups. Keep your home cool and energy-efficient all summer long with our professional HVAC technicians.",
    features: [
      "AC Installation",
      "AC Repair",
      "AC Tune-Up",
      "Refrigerant Recharge",
      "Thermostat Installation",
      "Ductless Mini-Split",
    ],
  },
  {
    slug: "heating",
    label: "Heating",
    emoji: "🔥",
    comingSoon: true,
    image: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=640&q=80&fit=crop",
    imageAlt: "Warm cozy home interior with heating system",
    description:
      "Furnace and heat pump installation, repair, and seasonal tune-ups. Stay warm and efficient all winter with our heating experts.",
    features: [
      "Furnace Installation",
      "Furnace Repair",
      "Heat Pump Service",
      "Heating Tune-Up",
      "Thermostat Installation",
      "Carbon Monoxide Testing",
    ],
  },
  {
    slug: "air-duct-cleaning",
    label: "Air Duct Cleaning",
    emoji: "💨",
    comingSoon: true,
    image: "https://images.unsplash.com/photo-1737012197886-7d5a52ded45b?w=640&q=80&fit=crop",
    imageAlt: "Technician performing professional air duct cleaning",
    description:
      "Professional duct cleaning removes dust, allergens, mold spores, and debris — improving your indoor air quality and HVAC efficiency.",
    features: [
      "Full Duct Cleaning",
      "Dryer Vent Cleaning",
      "Sanitization & Deodorizing",
      "Mold Inspection",
      "Air Quality Test",
      "Filter Replacement",
    ],
  },
  {
    slug: "services/maintenance-plan",
    label: "HVAC Maintenance Plan",
    emoji: "🛡️",
    comingSoon: true,
    image: "https://images.unsplash.com/photo-1698479603408-1a66a6d9e80f?w=640&q=80&fit=crop",
    imageAlt: "HVAC technician performing annual maintenance inspection",
    description:
      "Annual maintenance plan — 2 professional tune-ups per year (spring AC + fall heating), priority scheduling, $69 service calls, and 10% off all repairs.",
    features: [
      "Spring AC Tune-Up",
      "Fall Heating Tune-Up",
      "Priority Scheduling",
      "10% Off All Repairs",
      "$69 Service Call Fee",
      "Military Discount",
    ],
  },
  {
    slug: "services/handyman",
    label: "Handyman Services",
    emoji: "🪛",
    image: "https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?w=640&q=80&fit=crop",
    imageAlt: "Handyman installing a ceiling fan in a home",
    description:
      "TV mounting, furniture assembly, door repairs, ceiling fan installation, pressure washing & more. Flat-rate pricing, no diagnostic fee, same-day availability.",
    features: [
      "TV Mounting",
      "Furniture Assembly",
      "Door & Lock Repair",
      "Ceiling Fan Installation",
      "Drywall Patching",
      "Pressure Washing",
    ],
  },
  {
    slug: "services/remodeling",
    label: "Remodeling & Renovation",
    emoji: "🏠",
    image: "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?w=640&q=80&fit=crop",
    imageAlt: "Modern white kitchen interior after professional renovation",
    description:
      "Kitchen and bathroom remodels, flooring, painting, drywall, and storm-damage repairs. Free on-site estimates. No deposit required. We quote before we start.",
    features: [
      "Kitchen Remodeling",
      "Bathroom Renovation",
      "Flooring Installation",
      "Interior Painting",
      "Drywall & Finishing",
      "Storm Damage Repair",
    ],
  },
  {
    slug: "services/gutter-cleaning",
    label: "Gutter Cleaning",
    emoji: "🍂",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=640&q=80&fit=crop",
    imageAlt: "Technician cleaning gutters on a residential home",
    description:
      "Clogged gutters cause water damage, roof rot, and foundation problems. Our technicians clean, flush, and inspect your gutters — removing all debris and confirming full drainage.",
    features: [
      "Full Gutter Flush",
      "Downspout Clearing",
      "Gutter Inspection",
      "Minor Repairs On-Site",
      "Roof Edge Check",
      "Before & After Photos",
    ],
  },
  {
    slug: "services/driveway-cleaning",
    label: "Driveway Cleaning",
    emoji: "🚗",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=640&q=80&fit=crop",
    imageAlt: "Professional pressure washing a concrete driveway",
    description:
      "Commercial-grade pressure washing removes oil stains, mold, mildew, and tire marks. We restore your driveway to like-new condition in a single visit.",
    features: [
      "High-Pressure Washing",
      "Oil & Grease Treatment",
      "Mold & Mildew Removal",
      "Concrete & Asphalt Safe",
      "Edging & Borders",
      "Same-Day Service",
    ],
  },
  {
    slug: "home-maintenance-plan",
    label: "Home Maintenance Plan",
    emoji: "🏡",
    image: "https://images.unsplash.com/photo-1688573156630-950f631f1c38?w=640&q=80&fit=crop",
    imageAlt: "Beautiful clean house exterior after professional maintenance",
    description:
      "$389/year — 2 full exterior service visits. House washing, AC coil cleaning, gutter cleaning, driveway pressure washing & preventive inspection. Military discount. No contracts.",
    features: [
      "Exterior House Washing",
      "AC Coil Cleaning",
      "Gutter Cleaning",
      "Driveway Pressure Washing",
      "Preventive Inspection",
      "Military Discount",
    ],
  },
];

export default function ServicesPage() {
  return (
    <>
      {/* Hero */}
      <section className="hero-gradient py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="inline-block px-3 py-1 bg-[#F7921A]/10 border border-[#F7921A]/30 text-[#F7921A] text-xs font-bold rounded-full uppercase tracking-wider mb-5">
            What We Do
          </span>
          <h1 className="text-4xl sm:text-5xl font-black text-white mb-5">
            All Home Services
          </h1>
          <p className="text-blue-200 text-xl max-w-2xl mx-auto mb-8">
            HVAC, plumbing, handyman, remodeling & home maintenance — professional technicians across Texas &amp; North Carolina. Same-day service, 24/7 emergency.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <a
              href="tel:+18449280875"
              className="flex items-center gap-2 text-white/70 hover:text-white text-sm font-semibold transition-colors"
            >
              <Phone size={14} />
              +1 (844) 928-0875
            </a>
            <span className="text-white/20">|</span>
            <a
              href="tel:+18449280875"
              className="flex items-center gap-2 text-red-400 hover:text-red-300 text-sm font-semibold transition-colors"
            >
              <AlertTriangle size={14} />
              Emergency: (844) 928-0875
            </a>
          </div>
        </div>
        <div className="wave-divider">
          <svg viewBox="0 0 1440 50" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,25 C360,50 1080,0 1440,25 L1440,50 L0,50 Z" fill="#ffffff" />
          </svg>
        </div>
      </section>

      {/* Services list */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-8">
            {services.map((service, i) => (
              <div
                key={service.slug}
                className={`flex flex-col ${i % 2 === 1 ? "lg:flex-row-reverse" : "lg:flex-row"} gap-8 items-center bg-[#F8FAFC] border border-slate-200 hover:border-[#F7921A]/30 rounded-3xl p-8 transition-colors`}
              >
                <div className="flex-1">
                  <div className="text-4xl mb-4">{service.emoji}</div>
                  <h2 className="text-3xl font-black text-[#1B3FA8] mb-3">
                    {service.label}
                  </h2>
                  {service.comingSoon && (
                    <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-4">
                      <AlertTriangle size={16} className="text-amber-500 mt-0.5 flex-shrink-0" />
                      <p className="text-amber-800 text-sm font-medium leading-snug">
                        For AC and heating specifically, we work in partnership with a licensed HVAC contractor who handles the contract and the work. DADA HOUSE coordinates everything for you, so your experience is seamless.
                      </p>
                    </div>
                  )}
                  <p className="text-slate-500 text-lg mb-5 leading-relaxed">
                    {service.description}
                  </p>
                  <div className="flex flex-wrap gap-2 mb-6">
                    {service.features.map((f) => (
                      <span
                        key={f}
                        className="px-3 py-1.5 bg-white border border-slate-200 rounded-full text-sm text-slate-600 font-medium"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                  {service.comingSoon ? (
                    <span className="inline-flex items-center gap-2 px-6 py-3 bg-slate-200 text-slate-400 text-sm font-bold rounded-xl cursor-not-allowed">
                      Coming Soon
                    </span>
                  ) : (
                    <Link
                      href={`/${service.slug}`}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#1B3FA8] hover:bg-[#0D1D5E] text-white text-sm font-bold rounded-xl transition-colors"
                    >
                      View {service.label}
                      <ArrowRight size={15} />
                    </Link>
                  )}
                </div>

                <div className="w-full lg:w-80 h-64 rounded-2xl overflow-hidden flex-shrink-0 relative shadow-lg">
                  <Image
                    src={service.image}
                    alt={service.imageAlt}
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 320px"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1B3FA8]/60 to-transparent" />
                  <span className="absolute bottom-3 left-4 text-3xl">{service.emoji}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CTASection />
    </>
  );
}
