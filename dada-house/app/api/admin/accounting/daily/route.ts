import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { computeFinancialTargets } from "@/lib/accounting/targets";

export const dynamic = "force-dynamic";

// GET /api/admin/accounting/daily?date=2026-12-11
// Returns or creates the snapshot for a given date (defaults to today)
export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const dateParam = req.nextUrl.searchParams.get("date");
  const baseDate = dateParam ? new Date(dateParam) : new Date();
  const date = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), 0, 0, 0, 0);

  // Fetch targets to populate a missing snapshot
  const targets = await computeFinancialTargets();

  // Find previous day surplus/deficit for carryover
  const prevDate = new Date(date);
  prevDate.setDate(prevDate.getDate() - 1);
  const prevSnap = await db.financialDailySnapshot.findUnique({
    where: { date: prevDate },
  });
  const carryover = prevSnap ? Math.min(prevSnap.surplus, 0) * -1 : 0; // only carry deficits

  const snap = await db.financialDailySnapshot.upsert({
    where: { date },
    create: {
      date,
      targetRevenue: targets.dailyRevTarget,
      breakEvenTarget: targets.dailyBreakEven,
      adjustedTarget: targets.dailyRevTarget + carryover,
      carryover,
    },
    update: {},
  });

  // Live revenue for this date
  const dayStart = date;
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);

  const [estimates, jobPayments, jobParts, jobs] = await Promise.all([
    db.estimate.findMany({
      where: { isInvoice: true, paidAt: { gte: dayStart, lte: dayEnd } },
      select: { total: true, loyaltyDiscount: true, estimateNumber: true, clientName: true, paidAt: true, paymentMethod: true },
    }),
    db.jobPayment.findMany({
      where: { createdAt: { gte: dayStart, lte: dayEnd } },
      select: { amount: true, method: true, reference: true, createdAt: true },
    }),
    db.jobPart.findMany({
      where: { createdAt: { gte: dayStart, lte: dayEnd } },
      select: { totalCost: true },
    }),
    db.appointment.findMany({
      where: { status: "COMPLETED", updatedAt: { gte: dayStart, lte: dayEnd } },
      select: { id: true, service: true, totalAmount: true },
    }),
  ]);

  const invoiceTotal = estimates.reduce((s, e) => s + e.total - (e.loyaltyDiscount ?? 0), 0);
  const jobPayTotal = jobPayments.reduce((s, p) => s + p.amount, 0);
  const actualRevenue = Math.max(invoiceTotal, jobPayTotal);
  const materialCosts = jobParts.reduce((s, p) => s + p.totalCost, 0);
  const processingFees = actualRevenue * targets.paymentFee;
  const dailyOpCost = targets.dailyPayrollAllocation + targets.dailyOverheadAllocation;
  const profitEstimate = actualRevenue - materialCosts - processingFees - dailyOpCost;
  const surplus = actualRevenue - snap.adjustedTarget;

  // Update the snapshot with live data
  const updated = await db.financialDailySnapshot.update({
    where: { date },
    data: {
      actualRevenue: Math.round(actualRevenue),
      collectedAmt: Math.round(jobPayTotal),
      materialCosts: Math.round(materialCosts),
      processingFees: Math.round(processingFees),
      profitEstimate: Math.round(profitEstimate),
      surplus: Math.round(surplus),
      jobsCompleted: jobs.length,
      invoicesPaid: estimates.length,
    },
  });

  return NextResponse.json({
    snapshot: updated,
    invoices: estimates.slice(0, 20),
    payments: jobPayments.slice(0, 20),
    jobs,
    dailyOpCost: Math.round(dailyOpCost),
    targets: {
      daily: targets.dailyRevTarget,
      breakEven: targets.dailyBreakEven,
      payrollAllocation: Math.round(targets.dailyPayrollAllocation),
      overheadAllocation: Math.round(targets.dailyOverheadAllocation),
    },
  });
}
