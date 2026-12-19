import { CheckCircle, MapPin } from "lucide-react";
import type { NcCity } from "@/lib/nc-cities";
import type { ServiceCatalogEntry } from "./catalog";
import ServiceHero from "./service-hero";
import ServiceFeatures from "./service-features";
import ServiceCta from "./service-cta";
import ServiceFaq from "./service-faq";
import StickyCallBar from "./sticky-call-bar";

const WHY_US = [
  "Same-day and next-day availability",
  "Background-checked, vetted technicians",
  "Flat-rate pricing — no surprise fees",
  "No diagnostic fee",
  "Military & veteran discount",
  "Before & after photos on every job",
  "Licensed & insured",
  "Satisfaction guaranteed",
];

export default function CityServicePage({
  service,
  city,
}: {
  service: ServiceCatalogEntry;
  city: NcCity;
}) {
  const serviceLower = service.name.toLowerCase();

  const faqs = [
    {
      question: `Do you offer ${serviceLower} services in ${city.name}, NC?`,
      answer: `Yes — DADA HOUSE serves ${city.name} and all of ${city.county}. We offer ${serviceLower} services with same-day and next-day availability. Call (844) 928-0875 to schedule.`,
    },
    {
      question: `How quickly can you come to ${city.name}?`,
      answer: `We offer same-day and next-day service for most ${serviceLower} calls in ${city.name}, NC. Emergency calls are dispatched as a priority — call (844) 928-0875 for the fastest response.`,
    },
    {
      question: `Do you charge a diagnostic fee in ${city.name}?`,
      answer: `No diagnostic fee. DADA HOUSE provides flat-rate pricing upfront before starting any work in ${city.name} or anywhere in ${city.county}. No surprise fees, ever.`,
    },
    {
      question: `Do you serve the areas around ${city.name}?`,
      answer: `Yes — in addition to ${city.name}, we serve ${city.nearbyAreas.join(", ")} and the broader ${city.county} area.`,
    },
  ];

  return (
    <>
      <ServiceHero
        title={`${service.name} Services in ${city.name}, NC`}
        description={`Professional ${serviceLower} services in ${city.name}, NC. ${city.blurb} Flat-rate pricing. No diagnostic fee. Military discount available.`}
        icon={service.icon}
        badge={service.badge}
      />

      {/* Local area strip */}
      <section className="bg-white py-6 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500">
            <span className="flex items-center gap-1.5">
              <MapPin size={14} className="text-[#F7921A]" />
              <strong className="text-slate-700">{city.name}</strong>, {city.county}
            </span>
            <span className="text-slate-300 hidden sm:block">|</span>
            <span>Also serving: {city.nearbyAreas.join(" · ")}</span>
            <span className="text-slate-300 hidden sm:block">|</span>
            <span>~{city.distance} miles from Jacksonville NC</span>
          </div>
        </div>
      </section>

      <ServiceFeatures
        features={service.features}
        sectionTitle={`${service.name} Services in ${city.name}, NC`}
      />

      {/* Why choose us */}
      <section className="py-20 bg-[#1B3FA8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-black text-white mb-3">
              Why {city.name} Chooses DADA HOUSE
            </h2>
            <p className="text-blue-200 max-w-xl mx-auto">
              Trusted by homeowners throughout {city.county}.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WHY_US.map((reason) => (
              <div key={reason} className="flex items-start gap-3 bg-white/10 rounded-xl p-4">
                <CheckCircle size={16} className="text-[#F7921A] mt-0.5 shrink-0" />
                <span className="text-sm text-blue-100">{reason}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ServiceFaq faqs={faqs} />
      <ServiceCta serviceName={service.name} />
      <StickyCallBar serviceName={service.name} />
    </>
  );
}
