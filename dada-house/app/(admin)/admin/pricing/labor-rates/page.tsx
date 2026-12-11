import { db } from "@/lib/db";
import { LaborRatesClient } from "./LaborRatesClient";
export const dynamic = "force-dynamic";

export default async function LaborRatesPage() {
  const profiles = await db.laborProfile.findMany({ orderBy: { name: "asc" } });
  return <LaborRatesClient profiles={profiles} />;
}
