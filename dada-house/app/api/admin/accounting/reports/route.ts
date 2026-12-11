import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { computeFinancialTargets } from "@/lib/accounting/targets";

export const dynamic = "force-dynamic";

type PeriodSummary = {
  label: string;
  from: string;
  to: string;
  revenue: number;
  invoiceRevenue: number;
  fieldPayments: number;
  materialCosts: number;
  processingFees: number;
  grossProfit: number;
  grossMargin: number;
  netProfit: number;
  netMargin: number;
  jobsCompleted: number;
  invoicesPaid: number;
  avgRevenuePerJob: number;
  target: number;
  breakEven: number;
  pctOfTarget: number;
  achievedBreakEven: boolean;
  dailyOpCost: number;
};

async function summarizePeriod(
  from: Date,
  to: Date,
  target: number,
  breakEven: number,
  dailyOpCost: number,
  numDays: number,
): Promise<Omit<PeriodSummary, "label" | "from" | "to">> {
  const [estimates, jobPayments, jobParts, jobsCompleted] = await Promise.all([
    db.estimate.findMany({
      where: { isInvoice: true, paidAt: { gte: from, lte: to } },
      select: { total: true, loyaltyDiscount: true },
    }),
    db.jobPayment.findMany({
      where: { createdAt: { gte: from, lte: to } },
      select: { amount: true },
    }),
    db.jobPart.findMany({
      where: { createdAt: { gte: from, lte: to } },
      select: { totalCost: true },
    }),
    db.appointment.count({
      where: { status: "COMPLETED", updatedAt: { gte: from, lte: to } },
    }),
  ]);

  const invoiceRevenue = estimates.reduce((s, e) => s + e.total - (e.loyaltyDiscount ?? 0), 0);
  const fieldPayments = jobPayments.reduce((s, p) => s + p.amount, 0);
  const revenue = Math.max(invoiceRevenue, fieldPayments);
  const materialCosts = jobParts.reduce((s, p) => s + p.totalCost, 0);
  const processingFees = revenue * 0.029;
  const periodOpCost = dailyOpCost * numDays;
  const grossProfit = revenue - materialCosts;
  const grossMargin = revenue > 0 ? grossProfit / revenue : 0;
  const netProfit = revenue - materialCosts - processingFees - periodOpCost;
  const netMargin = revenue > 0 ? netProfit / revenue : 0;
  const invoicesPaid = estimates.length;
  const avgRevenuePerJob = jobsCompleted > 0 ? revenue / jobsCompleted : 0;
  const pctOfTarget = target > 0 ? Math.round((revenue / target) * 100) : 0;

  return {
    revenue: Math.round(revenue),
    invoiceRevenue: Math.round(invoiceRevenue),
    fieldPayments: Math.round(fieldPayments),
    materialCosts: Math.round(materialCosts),
    processingFees: Math.round(processingFees),
    grossProfit: Math.round(grossProfit),
    grossMargin: Math.round(grossMargin * 1000) / 10,
    netProfit: Math.round(netProfit),
    netMargin: Math.round(netMargin * 1000) / 10,
    jobsCompleted,
    invoicesPaid,
    avgRevenuePerJob: Math.round(avgRevenuePerJob),
    target: Math.round(target),
    breakEven: Math.round(breakEven),
    pctOfTarget,
    achievedBreakEven: revenue >= breakEven,
    dailyOpCost: Math.round(dailyOpCost * numDays),
  };
}

function mondayOf(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function sundayOf(monday: Date): Date {
  const d = new Date(monday);
  d.setDate(d.getDate() + 6);
  d.setHours(23, 59, 59, 999);
  return d;
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const type = req.nextUrl.searchParams.get("type") ?? "weekly"; // weekly | monthly

  const targets = await computeFinancialTargets();
  const dailyOpCost = targets.dailyPayrollAllocation + targets.dailyOverheadAllocation;

  const now = new Date();
  const results: PeriodSummary[] = [];

  if (type === "weekly") {
    // Last 10 weeks
    for (let w = 0; w < 10; w++) {
      const ref = new Date(now);
      ref.setDate(ref.getDate() - w * 7);
      const monday = mondayOf(ref);
      const sunday = sundayOf(monday);
      const label = w === 0 ? "This Week"
        : w === 1 ? "Last Week"
        : monday.toLocaleDateString("en-US", { month: "short", day: "numeric" });

      const data = await summarizePeriod(monday, sunday, targets.weeklyRevTarget, targets.weeklyBreakEven, dailyOpCost, 5);
      results.push({ label, from: monday.toISOString(), to: sunday.toISOString(), ...data });
    }
  } else {
    // Last 12 months
    for (let m = 0; m < 12; m++) {
      const ref = new Date(now.getFullYear(), now.getMonth() - m, 1, 0, 0, 0, 0);
      const from = new Date(ref.getFullYear(), ref.getMonth(), 1, 0, 0, 0, 0);
      const to = new Date(ref.getFullYear(), ref.getMonth() + 1, 0, 23, 59, 59, 999);
      const label = m === 0 ? "This Month"
        : m === 1 ? "Last Month"
        : from.toLocaleDateString("en-US", { month: "short", year: "numeric" });

      // Working days in this month (approximate: 5/7 of calendar days)
      const calDays = to.getDate();
      const workDays = Math.round(calDays * 5 / 7);
      const data = await summarizePeriod(from, to, targets.monthlyRevTarget, targets.monthlyBreakEven, dailyOpCost, workDays);
      results.push({ label, from: from.toISOString(), to: to.toISOString(), ...data });
    }
  }

  return NextResponse.json({ type, results, generatedAt: now.toISOString() });
}
