import { Pool } from "pg"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../lib/generated/prisma/client"
import * as dotenv from "dotenv"

dotenv.config({ path: ".env" })

const pool = new Pool({ connectionString: process.env.DATABASE_URL! })
const adapter = new PrismaPg(pool)
const db = new PrismaClient({ adapter } as any)

const expenses = [
  // ── 1. PAYROLL & PERSONNEL ──────────────────────────────────────────
  { name: "Owner Salary", category: "PAYROLL", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Administrative Salaries", category: "PAYROLL", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Secretary Salary", category: "PAYROLL", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Dispatcher Salary", category: "PAYROLL", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Manager Salary", category: "PAYROLL", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Technician Salaries", category: "PAYROLL", frequency: "ANNUAL", isFixed: true, isDirect: false, notes: "Overhead portion only — do not double-count if already in labor cost" },
  { name: "Employer Payroll Taxes", category: "PAYROLL", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Workers' Compensation Insurance", category: "PAYROLL", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Employee Health Insurance", category: "PAYROLL", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Employee Benefits", category: "PAYROLL", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Paid Vacation", category: "PAYROLL", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Employee Training", category: "PAYROLL", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Uniforms", category: "PAYROLL", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Employee Bonuses", category: "PAYROLL", frequency: "ANNUAL", isFixed: false, isDirect: false },

  // ── 2. VEHICLES ─────────────────────────────────────────────────────
  { name: "Vehicle Insurance", category: "VEHICLES", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "Vehicle Lease", category: "VEHICLES", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "Vehicle Depreciation", category: "VEHICLES", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Vehicle Loan Interest", category: "VEHICLES", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Fuel", category: "VEHICLES", frequency: "MONTHLY", isFixed: false, isDirect: false },
  { name: "Oil Changes", category: "VEHICLES", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Vehicle Maintenance", category: "VEHICLES", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Vehicle Repairs", category: "VEHICLES", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Tire Replacement", category: "VEHICLES", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Vehicle Registration", category: "VEHICLES", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Vehicle Inspection", category: "VEHICLES", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Vehicle Property Tax", category: "VEHICLES", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Parking & Tolls", category: "VEHICLES", frequency: "MONTHLY", isFixed: false, isDirect: false },
  { name: "Vehicle Cleaning", category: "VEHICLES", frequency: "MONTHLY", isFixed: false, isDirect: false },
  { name: "GPS Tracking", category: "VEHICLES", frequency: "MONTHLY", isFixed: true, isDirect: false },

  // ── 3. INSURANCE, LICENSES & ADMIN ──────────────────────────────────
  { name: "General Liability Insurance", category: "INSURANCE_ADMIN", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Commercial Property Insurance", category: "INSURANCE_ADMIN", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Tools & Equipment Insurance", category: "INSURANCE_ADMIN", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Business License Fees", category: "INSURANCE_ADMIN", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Contractor License Renewal", category: "INSURANCE_ADMIN", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Professional Certifications", category: "INSURANCE_ADMIN", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "LLC Annual Report Fees", category: "INSURANCE_ADMIN", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Registered Agent Fees", category: "INSURANCE_ADMIN", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Accounting Fees", category: "INSURANCE_ADMIN", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Bookkeeping Fees", category: "INSURANCE_ADMIN", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "Legal Fees", category: "INSURANCE_ADMIN", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Tax Preparation Fees", category: "INSURANCE_ADMIN", frequency: "ANNUAL", isFixed: false, isDirect: false },

  // ── 4. MARKETING & ADVERTISING ──────────────────────────────────────
  { name: "Facebook Ads", category: "MARKETING", frequency: "MONTHLY", isFixed: false, isDirect: false },
  { name: "Google Ads", category: "MARKETING", frequency: "MONTHLY", isFixed: false, isDirect: false },
  { name: "Door Hangers", category: "MARKETING", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Flyers", category: "MARKETING", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Business Cards", category: "MARKETING", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Vehicle Wraps", category: "MARKETING", frequency: "ONE_TIME", isFixed: false, isDirect: false },
  { name: "Website Hosting", category: "MARKETING", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Domain Name", category: "MARKETING", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "SEO Services", category: "MARKETING", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "Lead Generation", category: "MARKETING", frequency: "MONTHLY", isFixed: false, isDirect: false },
  { name: "Promotional Materials", category: "MARKETING", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Video Advertising", category: "MARKETING", frequency: "MONTHLY", isFixed: false, isDirect: false },

  // ── 5. SOFTWARE & TECHNOLOGY ─────────────────────────────────────────
  { name: "CRM Software", category: "SOFTWARE", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "Accounting Software", category: "SOFTWARE", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "AI Receptionist", category: "SOFTWARE", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "AI Subscriptions", category: "SOFTWARE", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "Server Hosting", category: "SOFTWARE", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "Business Email", category: "SOFTWARE", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "SMS & Phone Services", category: "SOFTWARE", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "Database Hosting", category: "SOFTWARE", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "Scheduling Software", category: "SOFTWARE", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "Cloud Storage", category: "SOFTWARE", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "API Usage Fees", category: "SOFTWARE", frequency: "MONTHLY", isFixed: false, isDirect: false },

  // ── 6. TOOLS & EQUIPMENT ─────────────────────────────────────────────
  { name: "Tools Depreciation", category: "TOOLS_EQUIPMENT", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Tool Replacement", category: "TOOLS_EQUIPMENT", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Tool Repairs", category: "TOOLS_EQUIPMENT", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Equipment Maintenance", category: "TOOLS_EQUIPMENT", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Equipment Calibration", category: "TOOLS_EQUIPMENT", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Safety Equipment", category: "TOOLS_EQUIPMENT", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Ladders", category: "TOOLS_EQUIPMENT", frequency: "ONE_TIME", isFixed: false, isDirect: false },
  { name: "HVAC Tools", category: "TOOLS_EQUIPMENT", frequency: "ONE_TIME", isFixed: false, isDirect: false },
  { name: "Pressure Washing Equipment", category: "TOOLS_EQUIPMENT", frequency: "ONE_TIME", isFixed: false, isDirect: false },
  { name: "Painting Equipment", category: "TOOLS_EQUIPMENT", frequency: "ONE_TIME", isFixed: false, isDirect: false },
  { name: "Batteries & Accessories", category: "TOOLS_EQUIPMENT", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Personal Protective Equipment", category: "TOOLS_EQUIPMENT", frequency: "ANNUAL", isFixed: false, isDirect: false },

  // ── 7. TAXES & FINANCE ───────────────────────────────────────────────
  { name: "Business Property Taxes", category: "TAXES_FINANCE", frequency: "ANNUAL", isFixed: true, isDirect: false },
  { name: "Business Franchise Tax", category: "TAXES_FINANCE", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Bank Account Fees", category: "TAXES_FINANCE", frequency: "MONTHLY", isFixed: true, isDirect: false },
  { name: "Business Loan Interest", category: "TAXES_FINANCE", frequency: "ANNUAL", isFixed: false, isDirect: false },
  { name: "Credit Card Interest", category: "TAXES_FINANCE", frequency: "MONTHLY", isFixed: false, isDirect: false },
  { name: "Payment Processing Fees", category: "TAXES_FINANCE", frequency: "MONTHLY", isFixed: false, isDirect: false },
  { name: "Sales Commissions", category: "TAXES_FINANCE", frequency: "MONTHLY", isFixed: false, isDirect: false },
  { name: "Bad Debt Expense", category: "TAXES_FINANCE", frequency: "ANNUAL", isFixed: false, isDirect: false },

  // ── 8. DIRECT JOB COSTS ──────────────────────────────────────────────
  { name: "Material Cost", category: "DIRECT_COSTS", frequency: "ONE_TIME", isFixed: false, isDirect: true, notes: "Per job — capacitor, motor, paint, etc." },
  { name: "Direct Labor Cost", category: "DIRECT_COSTS", frequency: "ONE_TIME", isFixed: false, isDirect: true },
  { name: "Shipping Cost", category: "DIRECT_COSTS", frequency: "ONE_TIME", isFixed: false, isDirect: true },
  { name: "Equipment Rental", category: "DIRECT_COSTS", frequency: "ONE_TIME", isFixed: false, isDirect: true },
  { name: "Subcontractor Cost", category: "DIRECT_COSTS", frequency: "ONE_TIME", isFixed: false, isDirect: true },
  { name: "Disposal Fees", category: "DIRECT_COSTS", frequency: "ONE_TIME", isFixed: false, isDirect: true },
  { name: "Job Permit Fees", category: "DIRECT_COSTS", frequency: "ONE_TIME", isFixed: false, isDirect: true },
  { name: "Consumables", category: "DIRECT_COSTS", frequency: "ONE_TIME", isFixed: false, isDirect: true, notes: "Screws, cables, cleaning products" },
  { name: "Job Transportation", category: "DIRECT_COSTS", frequency: "ONE_TIME", isFixed: false, isDirect: true },
  { name: "Warranty Reserve", category: "DIRECT_COSTS", frequency: "ONE_TIME", isFixed: false, isDirect: true },
  { name: "Callback Reserve", category: "DIRECT_COSTS", frequency: "ONE_TIME", isFixed: false, isDirect: true },
]

async function main() {
  const existing = await db.businessExpense.findMany({ select: { name: true } })
  const existingNames = new Set(existing.map((e: any) => e.name))

  const toInsert = expenses.filter((e) => !existingNames.has(e.name))
  console.log(`Already in DB: ${existingNames.size} | To insert: ${toInsert.length}`)

  if (toInsert.length === 0) {
    console.log("Nothing to insert — all expenses already present.")
    return
  }

  await (db.businessExpense as any).createMany({
    data: toInsert.map((e) => ({
      name: e.name,
      category: e.category,
      frequency: e.frequency,
      amount: 0,
      isFixed: e.isFixed,
      isDirect: e.isDirect,
      isActive: true,
      notes: (e as any).notes ?? null,
    })),
    skipDuplicates: true,
  })

  console.log(`✅ Inserted ${toInsert.length} expenses successfully.`)
  console.log("Go to /admin/pricing/expenses to set the actual amounts.")
}

main()
  .catch(console.error)
  .finally(() => (db as any).$disconnect())
