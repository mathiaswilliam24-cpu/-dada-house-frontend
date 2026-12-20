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
    title: `Driveway Cleaning ${city.name}, NC — DADA HOUSE`,
    description: `Professional driveway pressure washing in ${city.name}, NC. ${city.blurb} Oil stains, mold & mildew removal. Same-day service. Call (844) 928-0875.`,
    alternates: { canonical: `/services/driveway-cleaning/${city.slug}` },
  };
}

export default async function DrivewayCleaningCityPage(
  { params }: { params: Promise<{ city: string }> }
) {
  const { city: citySlug } = await params;
  const city = NC_CITIES.find((c) => c.slug === citySlug);
  if (!city) notFound();
  return <CityServicePage service={SERVICE_CATALOG["driveway-cleaning"]} city={city} />;
}
