import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const [laborProfile, billableConfig, expenses, settings] = await Promise.all([
    db.laborProfile.findFirst({ where: { isActive: true }, orderBy: { createdAt: "asc" } }),
    db.billableHoursConfig.findFirst({ where: { isActive: true } }),
    db.businessExpense.findMany({ where: { isActive: true } }),
    db.pricingSettings.findFirst(),
  ]);

  const annualOverhead = expenses.reduce((s, e) => {
    const mult = e.frequency === "WEEKLY" ? 52 : e.frequency === "MONTHLY" ? 12 :
      e.frequency === "QUARTERLY" ? 4 : e.frequency === "SEMI_ANNUAL" ? 2 : 1;
    return s + e.amount * mult;
  }, 0);

  const availablePerTech = billableConfig
    ? (billableConfig.workDaysPerWeek * billableConfig.workHoursPerDay * billableConfig.workWeeksPerYear)
      - (billableConfig.vacationDays * billableConfig.workHoursPerDay)
      - (billableConfig.holidayDays * billableConfig.workHoursPerDay)
      - billableConfig.trainingHours
    : 2000;
  const totalBillable = availablePerTech * (billableConfig?.numTechnicians ?? 1) * (billableConfig?.billableUtilizationRate ?? 0.6);
  const overheadPerHour = totalBillable > 0 ? annualOverhead / totalBillable : 0;

  return NextResponse.json({
    laborRate: laborProfile?.fullyLoadedRate ?? settings?.standardLaborRate ?? 0,
    laborProfileName: laborProfile?.name ?? "Labor",
    overheadPerHour,
    margin: settings?.defaultProfitMargin ?? 0.25,
    commission: settings?.defaultCommissionRate ?? 0,
    paymentFee: settings?.paymentProcessingFee ?? 0.029,
    fixedFee: settings?.fixedTransactionFee ?? 0.30,
  });
}
