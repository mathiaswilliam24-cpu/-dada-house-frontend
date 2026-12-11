import { db } from "@/lib/db";
import { BillableHoursClient } from "./BillableHoursClient";
export const dynamic = "force-dynamic";

export default async function BillableHoursPage() {
  const config = await db.billableHoursConfig.findFirst({ where: { isActive: true } });
  const expenses = await db.businessExpense.findMany({ where: { isActive: true } });
  const annualOverhead = expenses.reduce((s, e) => {
    const mult = e.frequency === "WEEKLY" ? 52 : e.frequency === "MONTHLY" ? 12 :
      e.frequency === "QUARTERLY" ? 4 : e.frequency === "SEMI_ANNUAL" ? 2 : 1;
    return s + e.amount * mult;
  }, 0);
  return <BillableHoursClient config={config} annualOverhead={annualOverhead} />;
}
