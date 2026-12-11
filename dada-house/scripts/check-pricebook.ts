import { Pool } from "pg"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../lib/generated/prisma/client"
import * as dotenv from "dotenv"

dotenv.config({ path: ".env" })

const pool = new Pool({ connectionString: process.env.DATABASE_URL! })
const adapter = new PrismaPg(pool)
const db = new PrismaClient({ adapter } as any)

async function main() {
  const inv = await (db as any).inventoryItem.findMany({
    select: { name: true, unitCost: true, unit: true },
    orderBy: { name: "asc" },
  })
  console.log("INVENTORY:" + JSON.stringify(inv))

  const pb = await (db as any).priceBookItem.findMany({
    select: { name: true, cost: true, price: true, category: true },
    orderBy: { name: "asc" },
  })
  console.log("PRICEBOOK:" + JSON.stringify(pb))
}

main()
  .catch(console.error)
  .finally(() => (db as any).$disconnect())
