import { Pool } from "pg";
import { readFileSync } from "fs";

// Load .env manually
const env = readFileSync(".env", "utf8");
env.split("\n").forEach(line => {
  const [k, ...v] = line.split("=");
  if (k && v.length) process.env[k.trim()] = v.join("=").trim();
});

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const { rows: plans } = await pool.query(
    `SELECT id, name, "monthlyPrice", "annualPrice" FROM "MaintenancePlanType" ORDER BY "sortOrder"`
  );

  console.log("Current plans:");
  plans.forEach(p => console.log(`  [${p.id}] ${p.name} — $${p.monthlyPrice}/mo · $${p.annualPrice}/yr`));

  if (plans.length === 0) { console.log("No plans found."); return; }

  // Update all plans: match by name keyword or update the first one
  const target = plans.find(p => p.name.toLowerCase().includes("standard")) ?? plans[0];
  console.log(`\nUpdating "${target.name}" → $21/mo · $199/yr …`);

  await pool.query(
    `UPDATE "MaintenancePlanType" SET "monthlyPrice" = $1, "annualPrice" = $2 WHERE id = $3`,
    [21, 199, target.id]
  );
  console.log("Done.");
  await pool.end();
}

main().catch(e => { console.error(e.message); process.exit(1); });
