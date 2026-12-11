import { db } from "@/lib/db";
import { PricingSettingsClient } from "./PricingSettingsClient";
export const dynamic = "force-dynamic";

export default async function PricingSettingsPage() {
  const settings = await db.pricingSettings.findFirst();
  return <PricingSettingsClient settings={settings} />;
}
