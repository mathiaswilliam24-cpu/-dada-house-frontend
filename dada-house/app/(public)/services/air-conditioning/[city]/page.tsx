import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NC_CITIES } from "@/lib/nc-cities";
import { SERVICE_CATALOG } from "@/components/services/catalog";
import CityServicePage from "@/components/services/city-service-page";

export function generateStaticParams() {
  return NC_CITIES.map((c) => ({ city: c.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ city: string }> }
): Promise<Metadata> {
  const { city: citySlug } = await params;
  const city = NC_CITIES.find((c) => c.slug === citySlug);
  if (!city) return {};
  return {
    title: `Air Conditioning Services ${city.name}, NC — DADA HOUSE`,
    description: `Professional AC repair & installation in ${city.name}, NC. ${city.blurb} Flat-rate pricing. No diagnostic fee. Call (844) 928-0875.`,
    alternates: { canonical: `/services/air-conditioning/${city.slug}` },
  };
}

export default async function AcCityPage(
  { params }: { params: Promise<{ city: string }> }
) {
  const { city: citySlug } = await params;
  const city = NC_CITIES.find((c) => c.slug === citySlug);
  if (!city) notFound();
  return <CityServicePage service={SERVICE_CATALOG["air-conditioning"]} city={city} />;
}
