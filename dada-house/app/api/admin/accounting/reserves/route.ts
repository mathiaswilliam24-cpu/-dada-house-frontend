import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { computeFinancialTargets } from "@/lib/accounting/targets";
import { z } from "zod";

export const dynamic = "force-dynamic";

// Reserve categories with display metadata
const RESERVE_CATEGORIES = [
  { key: "PAYROLL",        label: "Payroll Reserve",     color: "#3b82f6", desc: "Employee wages & taxes due this period" },
  { key: "FIXED_EXPENSES", label: "Fixed Overhead",      color: "#8b5cf6", desc: "Rent, insurance, tools, subscriptions" },
  { key: "TAXES",          label: "Tax Reserve",         color: "#f59e0b", desc: "Income tax & self-employment savings" },
  { key: "PARTS",          label: "Parts & Materials",   color: "#10b981", desc: "HVAC/plumbing parts inventory buffer" },
  { key: "PROFIT",         label: "Profit Distribution", color: "#f97316", desc: "Owner distribution & reinvestment" },
  { key: "EMERGENCY",      label: "Emergency Fund",      color: "#ef4444", desc: "Unexpected repairs & contingencies" },
  { key: "FEES",           label: "Processing Fees",     color: "#6b7280", desc: "Credit card & payment gateway fees" },
] as const;

type ReserveCategory = typeof RESERVE_CATEGORIES[number]["key"];

// Compute target allocations for each category based on monthly revenue target
function computeAllocations(targets: Awaited<ReturnType<typeof computeFinancialTargets>>) {
  const monthly = targets.monthlyRevTarget;
  const paymentFee = targets.paymentFee;

  return {
    PAYROLL: targets.annualPayroll / 12,
    FIXED_EXPENSES: targets.annualFixedExpenses / 12,
    TAXES: (targets.annualTargetProfit + targets.annualPayroll * 0.08) * (1 / 12), // ~25% effective tax on profit + FICA
    PARTS: monthly * 0.08, // ~8% of revenue for parts buffer
    PROFIT: targets.annualTargetProfit / 12,
    EMERGENCY: monthly * 0.03, // 3% emergency buffer
    FEES: monthly * paymentFee,
  };
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  d.setHours(0, 0, 0, 0);
  return d;
}

// GET — fetch reserves for current month + week, upsert missing ones
export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const now = new Date();
  const monthStart = startOfMonth(now);
  const weekStart = startOfWeek(now);

  const targets = await computeFinancialTargets();
  const allocations = computeAllocations(targets);

  // Upsert monthly reserves
  for (const cat of RESERVE_CATEGORIES) {
    await db.financialReserve.upsert({
      where: { category_periodType_periodDate: { category: cat.key, periodType: "MONTHLY", periodDate: monthStart } },
      create: {
        category: cat.key,
        label: cat.label,
        targetAmount: Math.round(allocations[cat.key as ReserveCategory]),
        fundedAmount: 0,
        paidAmount: 0,
        periodType: "MONTHLY",
        periodDate: monthStart,
      },
      update: {
        label: cat.label,
        targetAmount: Math.round(allocations[cat.key as ReserveCategory]),
      },
    });
  }

  const [monthlyReserves, weeklyReserves] = await Promise.all([
    db.financialReserve.findMany({
      where: { periodType: "MONTHLY", periodDate: monthStart },
      orderBy: { category: "asc" },
    }),
    db.financialReserve.findMany({
      where: { periodType: "WEEKLY", periodDate: weekStart },
      orderBy: { category: "asc" },
    }),
  ]);

  // Enrich with category metadata
  const enrich = (reserves: typeof monthlyReserves) =>
    reserves.map((r) => {
      const meta = RESERVE_CATEGORIES.find((c) => c.key === r.category);
      return { ...r, color: meta?.color ?? "#6b7280", desc: meta?.desc ?? "" };
    });

  return NextResponse.json({
    monthly: enrich(monthlyReserves),
    weekly: enrich(weeklyReserves),
    categories: RESERVE_CATEGORIES,
    allocations,
    targets: {
      monthly: targets.monthlyRevTarget,
      daily: targets.dailyRevTarget,
      targetMargin: targets.targetMargin,
    },
    generatedAt: now.toISOString(),
  });
}

// PATCH — update funded/paid amount on a reserve
const UpdateSchema = z.object({
  id: z.string(),
  fundedAmount: z.number().min(0).optional(),
  paidAmount: z.number().min(0).optional(),
  notes: z.string().optional(),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { id, ...data } = parsed.data;
  const reserve = await db.financialReserve.update({ where: { id }, data });
  return NextResponse.json(reserve);
}
