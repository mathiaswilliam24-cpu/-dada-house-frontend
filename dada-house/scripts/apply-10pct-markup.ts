/**
 * Applies a 10% markup to ALL PriceBookItem prices.
 * Run once after seeding to align with the estimate editor's
 * "10% discount" button (which divides price by 1.10 to show the formula price).
 *
 *   npx tsx --env-file=.env scripts/apply-10pct-markup.ts           # dry run
 *   npx tsx --env-file=.env scripts/apply-10pct-markup.ts --apply   # write
 */
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env" });

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const adapter = new PrismaPg(pool);
const db = new PrismaClient({ adapter } as any) as any;

const apply = process.argv.includes("--apply");
const MARKUP = 1.10;

async function main() {
  const count = await db.priceBookItem.count();
  console.log(`${count} price book items found`);

  const sample = await db.priceBookItem.findMany({
    take: 5,
    orderBy: { createdAt: "asc" },
    select: { name: true, price: true },
  });
  console.log("\nSample (before):");
  for (const r of sample) {
    console.log(`  ${r.name}: $${r.price} → $${Math.round(r.price * MARKUP * 100) / 100}`);
  }

  if (!apply) {
    console.log(`\nDry run — re-run with --apply to multiply all ${count} prices by ${MARKUP}.`);
    return;
  }

  await (db as any).$executeRaw`UPDATE "PriceBookItem" SET price = CEIL(price * ${MARKUP}::numeric)`;
  console.log(`\nUpdated all ${count} prices × ${MARKUP}.`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => pool.end());
