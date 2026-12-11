import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { computeFinancialTargets } from "@/lib/accounting/targets";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const monthParam = req.nextUrl.searchParams.get("month"); // YYYY-MM
  const yearParam = req.nextUrl.searchParams.get("year");   // YYYY for YTD

  const now = new Date();
  let from: Date;
  let to: Date;
  let label: string;
  let isYTD = false;

  if (yearParam) {
    const y = parseInt(yearParam);
    from = new Date(y, 0, 1, 0, 0, 0, 0);
    to = y === now.getFullYear() ? new Date(now) : new Date(y, 11, 31, 23, 59, 59, 999);
    label = `Year to Date — ${y}`;
    isYTD = true;
  } else {
    const [y, m] = monthParam
      ? monthParam.split("-").map(Number)
      : [now.getFullYear(), now.getMonth() + 1];
    from = new Date(y, m - 1, 1, 0, 0, 0, 0);
    to = new Date(y, m, 0, 23, 59, 59, 999);
    label = from.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }

  const targets = await computeFinancialTargets();
  const calDays = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
  const workDays = isYTD
    ? Math.round((calDays / 365) * targets.workingDaysPerYear)
    : Math.round(calDays * 5 / 7);

  const [estimates, jobPayments, jobParts, jobs, payrollRecords] = await Promise.all([
    db.estimate.findMany({
      where: { isInvoice: true, paidAt: { gte: from, lte: to } },
      select: { total: true, loyaltyDiscount: true, paymentMethod: true },
    }),
    db.jobPayment.findMany({
      where: { createdAt: { gte: from, lte: to } },
      select: { amount: true, method: true },
    }),
    db.jobPart.findMany({
      where: { createdAt: { gte: from, lte: to } },
      select: { totalCost: true },
    }),
    db.appointment.count({
      where: { status: "COMPLETED", updatedAt: { gte: from, lte: to } },
    }),
    db.payrollRecord.findMany({
      where: { payDate: { gte: from, lte: to }, status: "PAID" },
      select: { grossAmount: true, taxAmount: true, netAmount: true },
    }),
  ]);

  // ── Revenue ───────────────────────────────────────────────────────────────
  const invoiceRevenue = estimates.reduce((s, e) => s + e.total - (e.loyaltyDiscount ?? 0), 0);
  const fieldRevenue = jobPayments.reduce((s, p) => s + p.amount, 0);
  const totalRevenue = Math.max(invoiceRevenue, fieldRevenue);

  // Revenue by method
  const byMethod: Record<string, number> = {};
  for (const e of estimates) {
    const m = e.paymentMethod ?? "UNKNOWN";
    byMethod[m] = (byMethod[m] ?? 0) + e.total - (e.loyaltyDiscount ?? 0);
  }

  // ── Cost of Goods Sold ────────────────────────────────────────────────────
  const materialCosts = jobParts.reduce((s, p) => s + p.totalCost, 0);
  const grossProfit = totalRevenue - materialCosts;
  const grossMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

  // ── Operating Expenses ────────────────────────────────────────────────────
  // Payroll: use actual paid records if available, else allocate from targets
  const actualPayroll = payrollRecords.reduce((s, r) => s + r.grossAmount, 0);
  const allocatedPayroll = targets.dailyPayrollAllocation * workDays;
  const payrollExpense = actualPayroll > 0 ? actualPayroll : allocatedPayroll;

  // Fixed overhead: allocate from annual target
  const overheadExpense = targets.dailyOverheadAllocation * workDays;

  // Processing fees: estimated from revenue
  const processingFees = totalRevenue * targets.paymentFee;

  const totalOperatingExpenses = payrollExpense + overheadExpense + processingFees;

  // ── Profit ────────────────────────────────────────────────────────────────
  const operatingProfit = grossProfit - totalOperatingExpenses;
  const operatingMargin = totalRevenue > 0 ? (operatingProfit / totalRevenue) * 100 : 0;

  // ── Targets ───────────────────────────────────────────────────────────────
  const periodTarget = isYTD
    ? targets.dailyRevTarget * workDays
    : targets.monthlyRevTarget;
  const periodBreakEven = isYTD
    ? targets.dailyBreakEven * workDays
    : targets.monthlyBreakEven;

  return NextResponse.json({
    label,
    from: from.toISOString(),
    to: to.toISOString(),
    workDays,
    jobs,

    // Revenue section
    revenue: {
      invoices: Math.round(invoiceRevenue),
      fieldPayments: Math.round(fieldRevenue),
      total: Math.round(totalRevenue),
      byMethod: Object.fromEntries(Object.entries(byMethod).map(([k, v]) => [k, Math.round(v)])),
      invoiceCount: estimates.length,
    },

    // COGS
    cogs: {
      materials: Math.round(materialCosts),
      total: Math.round(materialCosts),
    },

    grossProfit: Math.round(grossProfit),
    grossMarginPct: Math.round(grossMargin * 10) / 10,

    // Operating expenses
    opex: {
      payroll: Math.round(payrollExpense),
      payrollSource: actualPayroll > 0 ? "actual" : "allocated",
      overhead: Math.round(overheadExpense),
      processingFees: Math.round(processingFees),
      total: Math.round(totalOperatingExpenses),
    },

    operatingProfit: Math.round(operatingProfit),
    operatingMarginPct: Math.round(operatingMargin * 10) / 10,

    // vs targets
    targets: {
      revenue: Math.round(periodTarget),
      breakEven: Math.round(periodBreakEven),
      targetMargin: targets.targetMargin,
      pctOfTarget: periodTarget > 0 ? Math.round((totalRevenue / periodTarget) * 100) : 0,
      achievedBreakEven: totalRevenue >= periodBreakEven,
    },

    generatedAt: now.toISOString(),
  });
}
