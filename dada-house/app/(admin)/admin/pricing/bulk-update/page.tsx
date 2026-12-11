export const dynamic = "force-dynamic";

import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { BulkUpdateClient } from "./BulkUpdateClient";


export default async function BulkUpdatePage() {
  const session = await auth();
  if (!session?.user || !["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(session.user.role as string)) {
    redirect("/auth/login");
  }

  const [items, laborProfile, billableConfig, expenses, settings] = await Promise.all([
    db.priceBookItem.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] }),
    db.laborProfile.findFirst({ where: { isActive: true }, orderBy: { createdAt: "desc" } }),
    db.billableHoursConfig.findFirst({ where: { isActive: true }, orderBy: { createdAt: "desc" } }),
    db.businessExpense.findMany({ where: { isActive: true, isDirect: false } }),
    db.pricingSettings.findFirst({ orderBy: { createdAt: "desc" } }),
  ]);

  const freqMultiplier: Record<string, number> = {
    WEEKLY: 52, MONTHLY: 12, QUARTERLY: 4, SEMI_ANNUAL: 2, ANNUAL: 1, ONE_TIME: 1,
  };
  const annualOverhead = expenses.reduce(
    (sum, e) => sum + e.amount * (freqMultiplier[e.frequency] ?? 1),
    0
  );

  const cfg = billableConfig as any;
  let overheadPerHour = 0;
  if (cfg && annualOverhead > 0) {
    const totalWorkDays =
      cfg.workDaysPerWeek * cfg.workWeeksPerYear -
      cfg.vacationDaysPerYear -
      cfg.holidayDaysPerYear;
    const availableHrs =
      totalWorkDays * cfg.workHoursPerDay -
      cfg.trainingHoursPerYear -
      cfg.adminHoursPerWeek * cfg.workWeeksPerYear -
      cfg.nonBillableTravelHrsPerWeek * cfg.workWeeksPerYear;
    const billableHrs =
      availableHrs * cfg.billableUtilizationRate * cfg.numTechnicians;
    overheadPerHour = billableHrs > 0 ? annualOverhead / billableHrs : 0;
  }

  const fullyLoadedRate = laborProfile?.fullyLoadedRate ?? 0;
  const defaultMargin = settings?.defaultProfitMargin ?? 0.25;
  const defaultCommission = settings?.technicianCommissionRate ?? 0;
  const defaultPaymentFee = settings?.paymentProcessingFee ?? 0.029;

  return (
    <BulkUpdateClient
      items={items.map((i) => ({
        id: i.id,
        name: i.name,
        category: i.category,
        price: i.price,
        cost: i.cost ?? 0,
      }))}
      fullyLoadedRate={fullyLoadedRate}
      overheadPerHour={overheadPerHour}
      defaultMargin={defaultMargin}
      defaultCommission={defaultCommission}
      defaultPaymentFee={defaultPaymentFee}
    />
  );
}
