/**
 * Run once to create the MaintenancePlanType rows for the Annual Home Maintenance Plan tiers.
 * Usage: npx tsx scripts/seed-home-plan-contract.ts
 *
 * This creates (or updates) 3 plan types:
 *   - Home Maintenance Plan — Standard  ($389/yr)
 *   - Home Maintenance Plan — Medium    ($589/yr)
 *   - Home Maintenance Plan — Large     ($789/yr)
 *
 * Each gets the same contract HTML template with the price filled in at checkout.
 */
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import { HOME_PLAN_CONTRACT_HTML } from "../lib/home-plan-contract-template";

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const adapter = new PrismaPg(pool);
const db = new PrismaClient({ adapter });

const TIERS = [
  { name: "Home Maintenance Plan — Standard", annualPrice: 389, monthlyPrice: 0, sortOrder: 10 },
  { name: "Home Maintenance Plan — Medium",   annualPrice: 589, monthlyPrice: 0, sortOrder: 11 },
  { name: "Home Maintenance Plan — Large",    annualPrice: 789, monthlyPrice: 0, sortOrder: 12 },
];

async function main() {
  for (const tier of TIERS) {
    const existing = await db.maintenancePlanType.findFirst({ where: { name: tier.name } });
    if (existing) {
      await db.maintenancePlanType.update({
        where: { id: existing.id },
        data: { contractHtml: HOME_PLAN_CONTRACT_HTML, annualPrice: tier.annualPrice, isActive: true },
      });
      console.log(`Updated: ${tier.name}`);
    } else {
      await db.maintenancePlanType.create({
        data: {
          name: tier.name,
          annualPrice: tier.annualPrice,
          monthlyPrice: tier.monthlyPrice,
          contractHtml: HOME_PLAN_CONTRACT_HTML,
          isActive: true,
          sortOrder: tier.sortOrder,
        },
      });
      console.log(`Created: ${tier.name}`);
    }
  }
  console.log("Done.");
  await db.$disconnect();
  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
