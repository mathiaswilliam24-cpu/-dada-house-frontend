import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { computeFinancialTargets } from "@/lib/accounting/targets";

export const dynamic = "force-dynamic";

function startOf(date: Date, unit: "day" | "week" | "month" | "year"): Date {
  const d = new Date(date);
  if (unit === "day") {
    d.setHours(0, 0, 0, 0);
  } else if (unit === "week") {
    const day = d.getDay();
    d.setDate(d.getDate() - day);
    d.setHours(0, 0, 0, 0);
  } else if (unit === "month") {
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
  } else {
    d.setMonth(0, 1);
    d.setHours(0, 0, 0, 0);
  }
  return d;
}

function endOf(date: Date, unit: "day" | "week" | "month" | "year"): Date {
  const d = new Date(date);
  if (unit === "day") {
    d.setHours(23, 59, 59, 999);
  } else if (unit === "week") {
    const day = d.getDay();
    d.setDate(d.getDate() + (6 - day));
    d.setHours(23, 59, 59, 999);
  } else if (unit === "month") {
    d.setMonth(d.getMonth() + 1, 0);
    d.setHours(23, 59, 59, 999);
  } else {
    d.setMonth(11, 31);
    d.setHours(23, 59, 59, 999);
  }
  return d;
}

async function collectRevenue(from: Date, to: Date) {
  const [estimates, jobPayments] = await Promise.all([
    db.estimate.findMany({
      where: { isInvoice: true, paidAt: { gte: from, lte: to } },
      select: { total: true, loyaltyDiscount: true },
    }),
    db.jobPayment.findMany({
      where: { createdAt: { gte: from, lte: to } },
      select: { amount: true },
    }),
  ]);

  const invoiceTotal = estimates.reduce(
    (s, e) => s + e.total - (e.loyaltyDiscount ?? 0),
    0,
  );
  const jobTotal = jobPayments.reduce((s, p) => s + p.amount, 0);

  // Job payments may overlap with invoices (technician records a manual payment
  // that is also tracked via Estimate.paidAt). We take the larger of the two
  // to avoid double-counting when both are present for the same job.
  return Math.max(invoiceTotal, jobTotal, invoiceTotal + jobTotal - Math.min(invoiceTotal, jobTotal));
}

async function materialCosts(from: Date, to: Date) {
  const parts = await db.jobPart.findMany({
    where: { createdAt: { gte: from, lte: to } },
    select: { totalCost: true },
  });
  return parts.reduce((s, p) => s + p.totalCost, 0);
}

async function completedJobs(from: Date, to: Date) {
  return db.appointment.count({
    where: { status: "COMPLETED", updatedAt: { gte: from, lte: to } },
  });
}

// Build 12-month revenue history for the YTD chart
async function monthlyRevHistory(year: number) {
  const months: { month: number; revenue: number; target: number }[] = [];
  for (let m = 0; m < 12; m++) {
    const from = new Date(year, m, 1, 0, 0, 0, 0);
    const to = new Date(year, m + 1, 0, 23, 59, 59, 999);
    const rev = await collectRevenue(from, to);
    months.push({ month: m + 1, revenue: Math.round(rev), target: 0 });
  }
  return months;
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const now = new Date();
  const year = now.getFullYear();

  const [targets, todayRev, weekRev, monthRev, ytdRev, todayMat, weekMat, monthMat, todayJobs, monthJobs, ytdJobs, monthHistory] =
    await Promise.all([
      computeFinancialTargets(),
      collectRevenue(startOf(now, "day"), endOf(now, "day")),
      collectRevenue(startOf(now, "week"), endOf(now, "week")),
      collectRevenue(startOf(now, "month"), endOf(now, "month")),
      collectRevenue(new Date(year, 0, 1), endOf(now, "year")),
      materialCosts(startOf(now, "day"), endOf(now, "day")),
      materialCosts(startOf(now, "week"), endOf(now, "week")),
      materialCosts(startOf(now, "month"), endOf(now, "month")),
      completedJobs(startOf(now, "day"), endOf(now, "day")),
      completedJobs(startOf(now, "month"), endOf(now, "month")),
      completedJobs(new Date(year, 0, 1), endOf(now, "year")),
      monthlyRevHistory(year),
    ]);

  // Fill in monthly targets from computed target engine
  monthHistory.forEach((m) => {
    m.target = targets.monthlyRevTarget;
  });

  const daysElapsed = Math.ceil(
    (now.getTime() - new Date(year, 0, 1).getTime()) / (1000 * 60 * 60 * 24),
  );
  const workingDaysElapsed = Math.round(
    (daysElapsed / 365) * targets.workingDaysPerYear,
  );
  const ytdTarget = targets.dailyRevTarget * workingDaysElapsed;

  return NextResponse.json({
    targets,
    actuals: {
      today: {
        revenue: Math.round(todayRev),
        materialCosts: Math.round(todayMat),
        jobsCompleted: todayJobs,
        pctOfTarget: targets.dailyRevTarget > 0 ? Math.round((todayRev / targets.dailyRevTarget) * 100) : 0,
      },
      week: {
        revenue: Math.round(weekRev),
        materialCosts: Math.round(weekMat),
        pctOfTarget: targets.weeklyRevTarget > 0 ? Math.round((weekRev / targets.weeklyRevTarget) * 100) : 0,
      },
      month: {
        revenue: Math.round(monthRev),
        materialCosts: Math.round(monthMat),
        jobsCompleted: monthJobs,
        pctOfTarget: targets.monthlyRevTarget > 0 ? Math.round((monthRev / targets.monthlyRevTarget) * 100) : 0,
      },
      ytd: {
        revenue: Math.round(ytdRev),
        target: Math.round(ytdTarget),
        jobsCompleted: ytdJobs,
        pctOfTarget: ytdTarget > 0 ? Math.round((ytdRev / ytdTarget) * 100) : 0,
      },
    },
    monthHistory,
    generatedAt: now.toISOString(),
  });
}
