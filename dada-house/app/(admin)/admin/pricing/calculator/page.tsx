import { db } from "@/lib/db";
import { SmartCalculatorClient } from "./SmartCalculatorClient";
export const dynamic = "force-dynamic";

export default async function SmartCalculatorPage() {
  const [laborProfiles, inventoryItems, billableConfig, expenses, settings] = await Promise.all([
    db.laborProfile.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    db.inventoryItem.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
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

  return (
    <SmartCalculatorClient
      laborProfiles={laborProfiles.map(p => ({ id: p.id, name: p.name, fullyLoadedRate: p.fullyLoadedRate, standardBillingRate: p.standardBillingRate }))}
      inventoryItems={inventoryItems.map(i => ({ id: i.id, name: i.name, unitCost: i.unitCost ?? 0, unit: i.unit ?? "each", standardMinutes: i.standardMinutes ?? null }))}
      overheadPerHour={overheadPerHour}
      defaultMargin={settings?.defaultProfitMargin ?? 0.25}
      defaultCommission={settings?.defaultCommissionRate ?? 0}
      defaultPaymentFee={settings?.paymentProcessingFee ?? 0.029}
      fixedFee={settings?.fixedTransactionFee ?? 0.30}
    />
  );
}
