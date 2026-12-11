import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { computeFinancialTargets } from "@/lib/accounting/targets";

export const dynamic = "force-dynamic";

type AlertInput = {
  type: string;
  severity: "INFO" | "WARNING" | "CRITICAL";
  title: string;
  message: string;
  expiresAt?: Date;
  metadata?: Record<string, unknown>;
};

async function upsertAlert(input: AlertInput) {
  const existing = await db.financialAlert.findFirst({
    where: { type: input.type, acknowledged: false },
    orderBy: { createdAt: "desc" },
  });

  if (existing) {
    await db.financialAlert.update({
      where: { id: existing.id },
      data: { severity: input.severity, title: input.title, message: input.message, expiresAt: input.expiresAt ?? null, metadata: input.metadata as object | undefined },
    });
    return existing.id;
  }

  const created = await db.financialAlert.create({ data: { ...input, metadata: input.metadata as object | undefined } });
  return created.id;
}

// GET — compute + return live alerts (also persist unacknowledged ones)
export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const now = new Date();
  const targets = await computeFinancialTargets();

  const alerts: AlertInput[] = [];

  // ── 1. Revenue deficit this week ─────────────────────────────────────────
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay() + 1); // Monday
  weekStart.setHours(0, 0, 0, 0);
  const [weekEstimates, weekPayments] = await Promise.all([
    db.estimate.findMany({
      where: { isInvoice: true, paidAt: { gte: weekStart, lte: now } },
      select: { total: true, loyaltyDiscount: true },
    }),
    db.jobPayment.findMany({
      where: { createdAt: { gte: weekStart, lte: now } },
      select: { amount: true },
    }),
  ]);
  const weekRev = Math.max(
    weekEstimates.reduce((s, e) => s + e.total - (e.loyaltyDiscount ?? 0), 0),
    weekPayments.reduce((s, p) => s + p.amount, 0),
  );
  const weekPct = targets.weeklyRevTarget > 0 ? (weekRev / targets.weeklyRevTarget) * 100 : 100;
  const weekDaysPassed = now.getDay() === 0 ? 7 : now.getDay(); // Mon=1..Sun=0→7
  const weekExpected = (targets.weeklyRevTarget / 5) * Math.min(weekDaysPassed, 5);

  if (weekRev < weekExpected * 0.6 && weekDaysPassed >= 2) {
    alerts.push({
      type: "REVENUE_DEFICIT",
      severity: weekPct < 40 ? "CRITICAL" : "WARNING",
      title: "Weekly revenue below pace",
      message: `Collected $${Math.round(weekRev).toLocaleString()} of $${Math.round(weekExpected).toLocaleString()} expected by this point in the week (${Math.round((weekRev / weekExpected) * 100)}%).`,
      expiresAt: new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000),
      metadata: { weekRev, weekTarget: targets.weeklyRevTarget, weekExpected, pct: weekPct },
    });
  }

  // ── 2. Break-even missed today ────────────────────────────────────────────
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);

  const [todayEst, todayPay] = await Promise.all([
    db.estimate.aggregate({ _sum: { total: true }, where: { isInvoice: true, paidAt: { gte: todayStart, lte: todayEnd } } }),
    db.jobPayment.aggregate({ _sum: { amount: true }, where: { createdAt: { gte: todayStart, lte: todayEnd } } }),
  ]);
  const todayRev = Math.max(todayEst._sum.total ?? 0, todayPay._sum.amount ?? 0);

  if (now.getHours() >= 17 && todayRev < targets.dailyBreakEven) {
    alerts.push({
      type: "BREAK_EVEN_MISSED",
      severity: "WARNING",
      title: "Break-even not reached today",
      message: `Today's revenue ($${Math.round(todayRev).toLocaleString()}) is below the break-even of $${Math.round(targets.dailyBreakEven).toLocaleString()}. Need $${Math.round(targets.dailyBreakEven - todayRev).toLocaleString()} more.`,
      expiresAt: todayEnd,
      metadata: { todayRev, breakEven: targets.dailyBreakEven },
    });
  }

  // ── 3. Upcoming payroll within 5 days ─────────────────────────────────────
  const in5Days = new Date(now);
  in5Days.setDate(in5Days.getDate() + 5);
  const urgentPayrolls = await db.financialPayrollConfig.findMany({
    where: { isActive: true, nextPayday: { gte: now, lte: in5Days } },
    select: { displayName: true, grossPerPeriod: true, nextPayday: true },
  });
  if (urgentPayrolls.length > 0) {
    const total = urgentPayrolls.reduce((s, p) => s + p.grossPerPeriod, 0);
    const names = urgentPayrolls.map((p) => p.displayName).join(", ");
    const daysUntil = Math.ceil(
      (new Date(urgentPayrolls[0].nextPayday!).getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );
    alerts.push({
      type: "PAYROLL_DUE",
      severity: daysUntil <= 2 ? "CRITICAL" : "WARNING",
      title: `Payroll due in ${daysUntil} day${daysUntil === 1 ? "" : "s"}`,
      message: `${names} — total $${Math.round(total).toLocaleString()} gross due ${urgentPayrolls[0].nextPayday ? new Date(urgentPayrolls[0].nextPayday).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "soon"}.`,
      expiresAt: urgentPayrolls[0].nextPayday ? new Date(urgentPayrolls[0].nextPayday) : undefined,
      metadata: { count: urgentPayrolls.length, total },
    });
  }

  // ── 4. Underfunded reserves (<40%) ────────────────────────────────────────
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const lowReserves = await db.financialReserve.findMany({
    where: {
      periodType: "MONTHLY",
      periodDate: monthStart,
      targetAmount: { gt: 0 },
    },
    select: { label: true, fundedAmount: true, targetAmount: true, category: true },
  });
  const critical = lowReserves.filter(
    (r) => r.targetAmount > 0 && r.fundedAmount / r.targetAmount < 0.4,
  );
  if (critical.length > 0) {
    const names = critical.map((r) => r.label).join(", ");
    alerts.push({
      type: "LOW_RESERVES",
      severity: "WARNING",
      title: `${critical.length} reserve${critical.length > 1 ? "s" : ""} underfunded`,
      message: `${names} — each funded below 40% of monthly target. Allocate revenue to these envelopes.`,
      metadata: { categories: critical.map((r) => r.category) },
    });
  }

  // ── 5. Carryover deficit accumulation ────────────────────────────────────
  const last7Days = new Date(now);
  last7Days.setDate(last7Days.getDate() - 7);
  const snapshots = await db.financialDailySnapshot.findMany({
    where: { date: { gte: last7Days }, surplus: { lt: 0 } },
    select: { surplus: true, date: true },
  });
  const totalDeficit = snapshots.reduce((s, snap) => s + Math.abs(snap.surplus), 0);
  if (totalDeficit > targets.dailyRevTarget * 2) {
    alerts.push({
      type: "FORECAST_WARNING",
      severity: "CRITICAL",
      title: "Significant 7-day revenue deficit",
      message: `Accumulated deficit of $${Math.round(totalDeficit).toLocaleString()} over the past 7 days. That's ${Math.round(totalDeficit / targets.dailyRevTarget)} days of lost revenue. Review your pricing or booking pace.`,
      metadata: { totalDeficit, days: snapshots.length },
    });
  }

  // Persist all computed alerts
  for (const alert of alerts) {
    try { await upsertAlert(alert); } catch { /* ignore write errors */ }
  }

  // Also fetch stored unacknowledged alerts (may include manual/past ones)
  const stored = await db.financialAlert.findMany({
    where: { acknowledged: false, OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] },
    orderBy: [{ severity: "asc" }, { createdAt: "desc" }],
    take: 20,
  });

  return NextResponse.json({ alerts: stored, generatedAt: now.toISOString() });
}

// PATCH — acknowledge an alert
export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const alert = await db.financialAlert.update({
    where: { id },
    data: { acknowledged: true, acknowledgedAt: new Date() },
  });
  return NextResponse.json(alert);
}
