/**
 * Seed script for PM service packages, add-ons, and service areas.
 * Run: npx tsx prisma/seed-pm.ts
 */
import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const adapter = new PrismaPg(pool);
const db = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding PM packages…");

  // ── Service Areas ──────────────────────────────────────────────────────────
  const areas = [
    { city: "Jacksonville", state: "NC", zipCodes: ["28540", "28541", "28542", "28543", "28544", "28546"], travelFee: 0, minimumOrder: 879 },
    { city: "Camp Lejeune", state: "NC", zipCodes: ["28547"], travelFee: 0, minimumOrder: 879 },
    { city: "Swansboro", state: "NC", zipCodes: ["28584"], travelFee: 25, minimumOrder: 879 },
    { city: "Richlands", state: "NC", zipCodes: ["28574"], travelFee: 25, minimumOrder: 879 },
    { city: "Sneads Ferry", state: "NC", zipCodes: ["28460"], travelFee: 35, minimumOrder: 879 },
    { city: "Surf City", state: "NC", zipCodes: ["28445"], travelFee: 45, minimumOrder: 879 },
    { city: "Wilmington", state: "NC", zipCodes: ["28401", "28403", "28405", "28409", "28411", "28412"], travelFee: 55, minimumOrder: 879 },
  ];

  for (const area of areas) {
    await db.pMServiceArea.upsert({
      where: { id: area.city.toLowerCase().replace(/\s/g, "-") + "-nc" },
      create: { id: area.city.toLowerCase().replace(/\s/g, "-") + "-nc", ...area },
      update: area,
    });
  }
  console.log(`✓ ${areas.length} service areas`);

  // ── Service Packages ───────────────────────────────────────────────────────
  const pkg1 = await db.pMServicePackage.upsert({
    where: { slug: "make-ready-essential" },
    create: {
      name: "Make-Ready Essential",
      slug: "make-ready-essential",
      description: "Complete unit turnover for standard 3-bed/2-bath properties. Deep cleaning, touch-up painting, light repairs, and inspection-ready report.",
      basePrice: 879,
      maxSqft: 1500,
      maxBedrooms: 3,
      maxBathrooms: 2,
      maxPaintGallons: 2,
      maxDrywallHoles: 10,
      maxAirFilters: 2,
      maxLightBulbs: 6,
      maxPressureWashSqft: 0,
      maxTrashBags: 8,
      sortOrder: 1,
      items: {
        create: [
          { category: "Cleaning", description: "Full deep clean — all rooms, kitchen, bathrooms", sortOrder: 1 },
          { category: "Cleaning", description: "Appliance cleaning (oven, fridge, microwave)", sortOrder: 2 },
          { category: "Cleaning", description: "Window cleaning (interior)", sortOrder: 3 },
          { category: "Painting", description: "Touch-up painting (up to 2 gallons)", sortOrder: 4 },
          { category: "Repairs", description: "Drywall hole patching (up to 10 holes)", sortOrder: 5 },
          { category: "Repairs", description: "Air filter replacement (up to 2 filters)", sortOrder: 6 },
          { category: "Repairs", description: "Light bulb replacement (up to 6 bulbs)", sortOrder: 7 },
          { category: "Report", description: "Before/after photo documentation", sortOrder: 8 },
          { category: "Report", description: "Digital completion report", sortOrder: 9 },
        ],
      },
    },
    update: { basePrice: 879 },
  });

  const pkg2 = await db.pMServicePackage.upsert({
    where: { slug: "make-ready-pro" },
    create: {
      name: "Make-Ready Pro",
      slug: "make-ready-pro",
      description: "Full-service turnover for larger properties (4-5 bed). Includes everything in Essential plus full paint, carpet cleaning, and pressure washing.",
      basePrice: 1249,
      maxSqft: 2500,
      maxBedrooms: 5,
      maxBathrooms: 3,
      maxPaintGallons: 5,
      maxDrywallHoles: 25,
      maxAirFilters: 4,
      maxLightBulbs: 12,
      maxPressureWashSqft: 500,
      maxTrashBags: 15,
      sortOrder: 2,
      items: {
        create: [
          { category: "Cleaning", description: "Full deep clean — all rooms, kitchen, bathrooms", sortOrder: 1 },
          { category: "Cleaning", description: "Appliance cleaning (oven, fridge, microwave, dishwasher)", sortOrder: 2 },
          { category: "Cleaning", description: "Window cleaning (interior + exterior)", sortOrder: 3 },
          { category: "Cleaning", description: "Carpet shampooing (all carpeted areas)", sortOrder: 4 },
          { category: "Painting", description: "Full interior repaint (up to 5 gallons)", sortOrder: 5 },
          { category: "Repairs", description: "Drywall hole patching (up to 25 holes)", sortOrder: 6 },
          { category: "Repairs", description: "Air filter replacement (up to 4 filters)", sortOrder: 7 },
          { category: "Repairs", description: "Light bulb replacement (up to 12 bulbs)", sortOrder: 8 },
          { category: "Exterior", description: "Pressure washing (driveway + walkways, up to 500 sqft)", sortOrder: 9 },
          { category: "Report", description: "Before/after photo documentation", sortOrder: 10 },
          { category: "Report", description: "Digital + PDF completion report", sortOrder: 11 },
        ],
      },
    },
    update: { basePrice: 1249 },
  });

  const pkg3 = await db.pMServicePackage.upsert({
    where: { slug: "make-ready-elite" },
    create: {
      name: "Make-Ready Elite",
      slug: "make-ready-elite",
      description: "Premium all-inclusive package for large or high-end properties. Full renovation-level make-ready with priority scheduling.",
      basePrice: 1799,
      maxSqft: 4000,
      maxBedrooms: 7,
      maxBathrooms: 5,
      maxPaintGallons: 10,
      maxDrywallHoles: 50,
      maxAirFilters: 8,
      maxLightBulbs: 20,
      maxPressureWashSqft: 1200,
      maxTrashBags: 25,
      sortOrder: 3,
      items: {
        create: [
          { category: "Cleaning", description: "Full deep clean — all rooms + bonus areas", sortOrder: 1 },
          { category: "Cleaning", description: "Full appliance cleaning (all appliances)", sortOrder: 2 },
          { category: "Cleaning", description: "Window cleaning (interior + exterior, all windows)", sortOrder: 3 },
          { category: "Cleaning", description: "Carpet shampooing + deodorizing", sortOrder: 4 },
          { category: "Cleaning", description: "Garage sweep + clean", sortOrder: 5 },
          { category: "Painting", description: "Full interior repaint (up to 10 gallons)", sortOrder: 6 },
          { category: "Repairs", description: "Drywall patching (up to 50 holes)", sortOrder: 7 },
          { category: "Repairs", description: "Air filter + vent cleaning", sortOrder: 8 },
          { category: "Repairs", description: "Light bulb + fixture inspection", sortOrder: 9 },
          { category: "Exterior", description: "Full property pressure washing (up to 1200 sqft)", sortOrder: 10 },
          { category: "Priority", description: "Priority scheduling (24–48h availability)", sortOrder: 11 },
          { category: "Report", description: "Full before/after documentation + PDF report", sortOrder: 12 },
        ],
      },
    },
    update: { basePrice: 1799 },
  });

  console.log("✓ 3 service packages");

  // ── Add-on Services ─────────────────────────────────────────────────────────
  const addons = [
    { name: "Carpet Shampooing", description: "Professional carpet cleaning with deodorizer", basePrice: 149, priceType: "STARTING_AT", sortOrder: 1 },
    { name: "Garage Cleaning", description: "Sweep, clean, and remove debris from garage", basePrice: 99, priceType: "FIXED", sortOrder: 2 },
    { name: "Window Cleaning (Exterior)", description: "Full exterior window cleaning", basePrice: 79, priceType: "STARTING_AT", sortOrder: 3 },
    { name: "Pressure Washing", description: "Driveway, walkway, and exterior surfaces", basePrice: 129, priceType: "STARTING_AT", sortOrder: 4 },
    { name: "Appliance Deep Clean", description: "Thorough cleaning of all appliances including inside oven", basePrice: 89, priceType: "FIXED", sortOrder: 5 },
    { name: "Move-Out Trash Removal", description: "Removal of left-behind items and debris (per bag/load)", basePrice: 49, priceType: "PER_UNIT", unit: "per load", sortOrder: 6 },
    { name: "Blinds Cleaning", description: "Full blind dusting and wipe-down", basePrice: 59, priceType: "FIXED", sortOrder: 7 },
    { name: "Fridge/Freezer Defrost & Clean", description: "Defrost and deep clean refrigerator", basePrice: 69, priceType: "FIXED", sortOrder: 8 },
  ];

  for (const addon of addons) {
    await db.pMAdditionalService.upsert({
      where: { id: addon.name.toLowerCase().replace(/[^a-z0-9]/g, "-") },
      create: { id: addon.name.toLowerCase().replace(/[^a-z0-9]/g, "-"), ...addon },
      update: { basePrice: addon.basePrice },
    });
  }
  console.log(`✓ ${addons.length} add-on services`);

  console.log("\nDone! PM packages and service areas seeded.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await db.$disconnect(); await pool.end(); });
