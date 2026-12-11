/**
 * Seeds 1400 HVAC component items into the price book with auto-calculated prices.
 * Uses the same Smart Calculator formula as /admin/pricing/calculator.
 *
 * Usage:
 *   npx tsx --env-file=.env scripts/seed-hvac-components.ts           # dry run
 *   npx tsx --env-file=.env scripts/seed-hvac-components.ts --apply   # write to DB
 *   npx tsx --env-file=.env scripts/seed-hvac-components.ts --apply --replace  # delete existing + re-seed
 */
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import * as dotenv from "dotenv";
import { HVAC_COMPONENTS } from "./data/hvac-components-2026-12";

dotenv.config({ path: ".env" });

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const adapter = new PrismaPg(pool);
const db = new PrismaClient({ adapter } as any) as any;

const apply = process.argv.includes("--apply");
const replace = process.argv.includes("--replace");

async function getPricingParams() {
  const [laborProfile, billableConfig, expenses, settings] = await Promise.all([
    db.laborProfile.findFirst({ where: { isActive: true }, orderBy: { createdAt: "asc" } }),
    db.billableHoursConfig.findFirst({ where: { isActive: true } }),
    db.businessExpense.findMany({ where: { isActive: true } }),
    db.pricingSettings.findFirst(),
  ]);

  const annualOverhead = (expenses as any[]).reduce((s: number, e: any) => {
    const mult =
      e.frequency === "WEEKLY" ? 52 :
      e.frequency === "MONTHLY" ? 12 :
      e.frequency === "QUARTERLY" ? 4 :
      e.frequency === "SEMI_ANNUAL" ? 2 : 1;
    return s + e.amount * mult;
  }, 0);

  let availablePerTech = 2000;
  if (billableConfig) {
    const { weeksPerYear = 50, hoursPerWeek = 40, ptoWeeks = 2, trainingDays = 5 } = billableConfig as any;
    const trainingHours = trainingDays * 8;
    availablePerTech = (weeksPerYear - ptoWeeks) * hoursPerWeek - trainingHours;
  }
  const numTech = (billableConfig as any)?.numTechnicians ?? 1;
  const utilization = (billableConfig as any)?.billableUtilizationRate ?? 0.6;
  const totalBillable = availablePerTech * numTech * utilization;
  const overheadPerHour = totalBillable > 0 ? annualOverhead / totalBillable : 0;

  return {
    laborRate: (laborProfile as any)?.fullyLoadedRate ?? (settings as any)?.standardLaborRate ?? 65,
    overheadPerHour,
    margin: (settings as any)?.defaultProfitMargin ?? 0.25,
    commission: (settings as any)?.defaultCommissionRate ?? 0,
    paymentFee: (settings as any)?.paymentProcessingFee ?? 0.029,
    fixedFee: (settings as any)?.fixedTransactionFee ?? 0.30,
  };
}

function calcPrice(
  cost: number,
  standardMinutes: number | null,
  params: { laborRate: number; overheadPerHour: number; margin: number; commission: number; paymentFee: number; fixedFee: number }
): number {
  const hours = standardMinutes != null ? standardMinutes / 60 : 0;
  const laborCost = params.laborRate * hours;
  const overhead = params.overheadPerHour * hours;
  const totalJobCost = cost + laborCost + overhead;
  const denom = 1 - params.margin - params.commission - params.paymentFee;
  return denom > 0
    ? Math.ceil((totalJobCost + params.fixedFee) / denom)
    : Math.ceil(totalJobCost * 1.4);
}

async function main() {
  const params = await getPricingParams();
  console.log("Pricing params:", JSON.stringify(params, null, 2));

  if (replace && apply) {
    const del = await db.priceBookItem.deleteMany({
      where: { industry: "HVAC", taskCode: null },
    });
    console.log(`Deleted ${del.count} existing HVAC items (taskCode=null).`);
  }

  // Build a set of existing name+category to skip duplicates
  const existing = await db.priceBookItem.findMany({
    select: { name: true, category: true },
  });
  const existingKeys = new Set<string>(
    (existing as any[]).map((r: any) => `${r.category}|${r.name}`)
  );

  const toAdd: any[] = [];
  let skipped = 0;

  for (const item of HVAC_COMPONENTS) {
    const key = `${item.category}|${item.name}`;
    if (existingKeys.has(key)) {
      skipped++;
      continue;
    }
    const basePrice = calcPrice(item.cost, item.standardMinutes, params);
    const price = Math.ceil(basePrice * 1.10); // 10% markup; technician can apply 10% discount in estimate editor
    toAdd.push({
      industry: "HVAC",
      category: item.category,
      name: item.name,
      cost: item.cost,
      price,
      standardMinutes: item.standardMinutes,
      taxable: true,
      onlineBooking: false,
    });
  }

  // Category breakdown
  const byCat = new Map<string, number>();
  for (const r of toAdd) byCat.set(r.category, (byCat.get(r.category) ?? 0) + 1);

  console.log(`\n${HVAC_COMPONENTS.length} items in data`);
  console.log(`${skipped} already exist (skipped)`);
  console.log(`${toAdd.length} to add\n`);
  for (const [cat, n] of byCat) console.log(`  ${cat}: ${n}`);

  if (toAdd.length > 0) {
    console.log(`\nSample prices:`);
    for (const r of toAdd.slice(0, 5)) {
      console.log(`  ${r.name}: cost=$${r.cost}, stdMin=${r.standardMinutes ?? "N/A"} → price=$${r.price}`);
    }
  }

  if (!apply) {
    console.log("\nDry run — re-run with --apply to write to DB.");
    return;
  }

  if (toAdd.length === 0) {
    console.log("\nNothing to add.");
    return;
  }

  const result = await db.priceBookItem.createMany({ data: toAdd });
  console.log(`\nInserted ${result.count} items.`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => pool.end());
