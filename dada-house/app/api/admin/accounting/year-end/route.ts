import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { computeFinancialTargets } from "@/lib/accounting/targets";

export const dynamic = "force-dynamic";

// GET  — list all year-end reports
export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const reports = await db.yearEndReport.findMany({
    orderBy: { year: "desc" },
    select: {
      id: true, year: true, status: true,
      totalRevenue: true, netIncome: true, netMarginPct: true,
      totalJobs: true, pctOfTarget: true,
      taxEmail: true, sentAt: true, closedAt: true, createdAt: true,
    },
  });
  return NextResponse.json(reports);
}

// POST — generate (or regenerate) the year-end report for a given year
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json().catch(() => ({}));
  const year = parseInt(body.year ?? new Date().getFullYear());
  if (isNaN(year)) return NextResponse.json({ error: "Invalid year" }, { status: 400 });

  // Refuse to regenerate a closed/sent report
  const existing = await db.yearEndReport.findUnique({ where: { year } });
  if (existing?.status === "CLOSED" || existing?.status === "SENT") {
    return NextResponse.json({ error: "Report is already closed. Cannot regenerate." }, { status: 409 });
  }

  const from = new Date(year, 0, 1, 0, 0, 0, 0);
  const to = new Date(year, 11, 31, 23, 59, 59, 999);
  const targets = await computeFinancialTargets();

  // ── Fetch all raw data in parallel ──────────────────────────────────────────
  const [estimates, jobPayments, jobParts, jobs, payrollRecords, expenses] = await Promise.all([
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
      include: { config: { include: { user: { select: { name: true, email: true } } } } },
    }),
    db.businessExpense.findMany({
      where: { NOT: { category: "PAYROLL" } },
      select: { category: true, amount: true, frequency: true },
    }),
  ]);

  // ── Revenue ──────────────────────────────────────────────────────────────────
  const invoiceRevenue = estimates.reduce((s, e) => s + e.total - (e.loyaltyDiscount ?? 0), 0);
  const fieldRevenue = jobPayments.reduce((s, p) => s + p.amount, 0);
  const totalRevenue = Math.max(invoiceRevenue, fieldRevenue);

  const revenueByMethod: Record<string, number> = {};
  for (const e of estimates) {
    const m = e.paymentMethod ?? "UNKNOWN";
    revenueByMethod[m] = (revenueByMethod[m] ?? 0) + e.total - (e.loyaltyDiscount ?? 0);
  }

  // ── COGS ─────────────────────────────────────────────────────────────────────
  const materialCosts = jobParts.reduce((s, p) => s + p.totalCost, 0);
  const grossProfit = totalRevenue - materialCosts;
  const grossMarginPct = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

  // ── Payroll ───────────────────────────────────────────────────────────────────
  const totalPayroll = payrollRecords.reduce((s, r) => s + r.grossAmount, 0);
  const payrollByEmployee: Array<{ name: string; gross: number; tax: number; net: number }> = [];
  const empMap = new Map<string, { name: string; gross: number; tax: number; net: number }>();
  for (const r of payrollRecords) {
    const name = r.config?.user?.name ?? r.config?.user?.email ?? "Unknown";
    const emp = empMap.get(name) ?? { name, gross: 0, tax: 0, net: 0 };
    emp.gross += r.grossAmount;
    emp.tax += r.taxAmount;
    emp.net += r.netAmount;
    empMap.set(name, emp);
  }
  payrollByEmployee.push(...empMap.values());

  // ── Fixed expenses ────────────────────────────────────────────────────────────
  const freqMultiplier: Record<string, number> = {
    MONTHLY: 12, QUARTERLY: 4, ANNUALLY: 1, ONE_TIME: 1,
  };
  const catMap = new Map<string, number>();
  for (const e of expenses) {
    const annual = e.amount * (freqMultiplier[e.frequency] ?? 12);
    catMap.set(e.category, (catMap.get(e.category) ?? 0) + annual);
  }
  const expensesByCategory = Array.from(catMap.entries()).map(([category, amount]) => ({ category, amount }));
  const totalOverhead = Array.from(catMap.values()).reduce((s, v) => s + v, 0);

  // ── Processing fees ───────────────────────────────────────────────────────────
  const processingFees = totalRevenue * targets.paymentFee;

  // ── Totals ────────────────────────────────────────────────────────────────────
  const totalOpex = totalPayroll + totalOverhead + processingFees;
  const netIncome = grossProfit - totalOpex;
  const netMarginPct = totalRevenue > 0 ? (netIncome / totalRevenue) * 100 : 0;
  const avgRevenuePerJob = jobs > 0 ? totalRevenue / jobs : 0;
  const pctOfTarget = targets.annualRevTarget > 0
    ? Math.round((totalRevenue / targets.annualRevTarget) * 100)
    : 0;

  // ── Monthly breakdown ─────────────────────────────────────────────────────────
  const monthlyBreakdown = await Promise.all(
    Array.from({ length: 12 }, async (_, i) => {
      const mFrom = new Date(year, i, 1, 0, 0, 0, 0);
      const mTo = new Date(year, i + 1, 0, 23, 59, 59, 999);
      const [mEst, mPay, mParts, mJobs] = await Promise.all([
        db.estimate.findMany({
          where: { isInvoice: true, paidAt: { gte: mFrom, lte: mTo } },
          select: { total: true, loyaltyDiscount: true },
        }),
        db.jobPayment.findMany({
          where: { createdAt: { gte: mFrom, lte: mTo } },
          select: { amount: true },
        }),
        db.jobPart.findMany({
          where: { createdAt: { gte: mFrom, lte: mTo } },
          select: { totalCost: true },
        }),
        db.appointment.count({
          where: { status: "COMPLETED", updatedAt: { gte: mFrom, lte: mTo } },
        }),
      ]);
      const mInvoice = mEst.reduce((s, e) => s + e.total - (e.loyaltyDiscount ?? 0), 0);
      const mField = mPay.reduce((s, p) => s + p.amount, 0);
      const mRev = Math.max(mInvoice, mField);
      const mMat = mParts.reduce((s, p) => s + p.totalCost, 0);
      const mGross = mRev - mMat;
      const mOpex = (totalOpex / 12);
      const mNet = mGross - mOpex;
      return {
        month: i + 1,
        monthLabel: mFrom.toLocaleDateString("en-US", { month: "long" }),
        revenue: Math.round(mRev),
        materialCosts: Math.round(mMat),
        grossProfit: Math.round(mGross),
        netProfit: Math.round(mNet),
        jobs: mJobs,
      };
    })
  );

  // ── Upsert ────────────────────────────────────────────────────────────────────
  const data = {
    year,
    totalRevenue: Math.round(totalRevenue),
    invoiceRevenue: Math.round(invoiceRevenue),
    fieldRevenue: Math.round(fieldRevenue),
    revenueByMethod: Object.fromEntries(Object.entries(revenueByMethod).map(([k, v]) => [k, Math.round(v)])),
    materialCosts: Math.round(materialCosts),
    grossProfit: Math.round(grossProfit),
    grossMarginPct: Math.round(grossMarginPct * 10) / 10,
    totalPayroll: Math.round(totalPayroll),
    totalOverhead: Math.round(totalOverhead),
    processingFees: Math.round(processingFees),
    totalOpex: Math.round(totalOpex),
    netIncome: Math.round(netIncome),
    netMarginPct: Math.round(netMarginPct * 10) / 10,
    totalJobs: jobs,
    totalInvoices: estimates.length,
    avgRevenuePerJob: Math.round(avgRevenuePerJob),
    annualTarget: Math.round(targets.annualRevTarget),
    pctOfTarget,
    monthlyBreakdown: monthlyBreakdown as object,
    expensesByCategory: expensesByCategory as object,
    payrollByEmployee: payrollByEmployee as object,
  };

  const report = await db.yearEndReport.upsert({
    where: { year },
    create: data,
    update: data,
  });

  return NextResponse.json(report);
}
