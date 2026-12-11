import { db } from "@/lib/db";

export type FinancialTargets = {
  // Annual
  annualRevTarget: number;
  annualFixedExpenses: number;
  annualPayroll: number;
  annualOperatingCost: number;
  annualTargetProfit: number;
  annualBreakEven: number;

  // Settings used in calculation
  targetMargin: number;
  paymentFee: number;
  fixedTransactionFee: number;

  // Calendar
  workingDaysPerYear: number;
  billableHoursPerDay: number;
  workingWeeksPerYear: number;
  numTechnicians: number;

  // Derived period targets
  quarterlyRevTarget: number;
  monthlyRevTarget: number;
  weeklyRevTarget: number;
  dailyRevTarget: number;
  hourlyRevTarget: number;

  // Break-even by period (no profit, just cover costs)
  dailyBreakEven: number;
  monthlyBreakEven: number;
  weeklyBreakEven: number;

  // Daily allocation (for reserve tracking)
  dailyPayrollAllocation: number;
  dailyOverheadAllocation: number;

  // Source labels for transparency
  laborProfileName: string;
};

export async function computeFinancialTargets(): Promise<FinancialTargets> {
  const [activeExpenses, laborProfile, billableConfig, settings, techProfiles] =
    await Promise.all([
      db.businessExpense.findMany({ where: { isActive: true } }),
      db.laborProfile.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: "asc" },
      }),
      db.billableHoursConfig.findFirst({ where: { isActive: true } }),
      db.pricingSettings.findFirst(),
      db.technicianProfile.findMany({ where: { isActive: true } }),
    ]);

  // ── 1. Annualized fixed expenses (exclude PAYROLL to avoid double-count) ──
  const freqMultiplier: Record<string, number> = {
    WEEKLY: 52,
    MONTHLY: 12,
    QUARTERLY: 4,
    SEMI_ANNUAL: 2,
    ANNUAL: 1,
    ONE_TIME: 1,
  };
  const annualFixedExpenses = activeExpenses
    .filter((e) => e.category !== "PAYROLL")
    .reduce((sum, e) => sum + e.amount * (freqMultiplier[e.frequency] ?? 1), 0);

  // ── 2. Annual payroll ──────────────────────────────────────────────────────
  const cfg = billableConfig;
  const workWeeks = cfg?.workWeeksPerYear ?? 52;
  const workDaysPerWeek = cfg?.workDaysPerWeek ?? 5;
  const workHoursPerDay = cfg?.workHoursPerDay ?? 8;
  const vacationDays = cfg?.vacationDays ?? 10;
  const holidayDays = cfg?.holidayDays ?? 8;
  const trainingHours = cfg?.trainingHours ?? 0;
  const numTech = cfg?.numTechnicians ?? (techProfiles.length || 1);
  const utilization = cfg?.billableUtilizationRate ?? 0.6;

  const workingDaysPerYear =
    workWeeks * workDaysPerWeek - (vacationDays + holidayDays);
  const availableHoursPerTech =
    workingDaysPerYear * workHoursPerDay - trainingHours;

  let annualPayroll = 0;
  if (laborProfile) {
    annualPayroll = laborProfile.fullyLoadedRate * availableHoursPerTech * numTech;
  } else {
    for (const tp of techProfiles) {
      if (tp.hourlyRate) {
        annualPayroll += tp.hourlyRate * 1.15 * availableHoursPerTech;
      }
    }
  }

  // ── 3. Operating cost & revenue target ────────────────────────────────────
  const annualOperatingCost = annualFixedExpenses + annualPayroll;
  const targetMargin = settings?.defaultProfitMargin ?? 0.25;
  const paymentFee = settings?.paymentProcessingFee ?? 0.029;
  const fixedTransactionFee = settings?.fixedTransactionFee ?? 0.3;

  // Revenue = OperatingCost / (1 - margin - paymentFee)
  const denom = 1 - targetMargin - paymentFee;
  const annualRevTarget =
    denom > 0.01
      ? Math.ceil(annualOperatingCost / denom)
      : Math.ceil(annualOperatingCost * 1.5);
  const annualTargetProfit = annualRevTarget * targetMargin;

  // Break-even: cover costs only (no profit margin)
  const beDenom = 1 - paymentFee;
  const annualBreakEven =
    beDenom > 0.01
      ? Math.ceil(annualOperatingCost / beDenom)
      : annualOperatingCost;

  // ── 4. Derived period targets ─────────────────────────────────────────────
  const workingWeeksPerYear = workWeeks;
  const billableHoursPerDay = workHoursPerDay * utilization * numTech;

  const quarterlyRevTarget = Math.ceil(annualRevTarget / 4);
  const monthlyRevTarget = Math.ceil(annualRevTarget / 12);
  const weeklyRevTarget = Math.ceil(annualRevTarget / workingWeeksPerYear);
  const dailyRevTarget =
    workingDaysPerYear > 0
      ? Math.ceil(annualRevTarget / workingDaysPerYear)
      : Math.ceil(annualRevTarget / 260);
  const hourlyRevTarget =
    billableHoursPerDay > 0
      ? Math.ceil(dailyRevTarget / billableHoursPerDay)
      : Math.ceil(dailyRevTarget / 8);

  const dailyBreakEven =
    workingDaysPerYear > 0
      ? Math.ceil(annualBreakEven / workingDaysPerYear)
      : Math.ceil(annualBreakEven / 260);
  const monthlyBreakEven = Math.ceil(annualBreakEven / 12);
  const weeklyBreakEven = Math.ceil(annualBreakEven / workingWeeksPerYear);

  // ── 5. Daily allocations (for reserve tracking) ───────────────────────────
  const dailyPayrollAllocation =
    workingDaysPerYear > 0
      ? annualPayroll / workingDaysPerYear
      : annualPayroll / 260;
  const dailyOverheadAllocation =
    workingDaysPerYear > 0
      ? annualFixedExpenses / workingDaysPerYear
      : annualFixedExpenses / 260;

  return {
    annualRevTarget,
    annualFixedExpenses,
    annualPayroll,
    annualOperatingCost,
    annualTargetProfit,
    annualBreakEven,
    targetMargin,
    paymentFee,
    fixedTransactionFee,
    workingDaysPerYear,
    billableHoursPerDay,
    workingWeeksPerYear,
    numTechnicians: numTech,
    quarterlyRevTarget,
    monthlyRevTarget,
    weeklyRevTarget,
    dailyRevTarget,
    hourlyRevTarget,
    dailyBreakEven,
    monthlyBreakEven,
    weeklyBreakEven,
    dailyPayrollAllocation,
    dailyOverheadAllocation,
    laborProfileName: laborProfile?.name ?? "Labor",
  };
}
