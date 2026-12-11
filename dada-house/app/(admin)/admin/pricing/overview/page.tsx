import { db } from "@/lib/db";
import { DollarSign, TrendingUp, AlertTriangle, CheckCircle, Clock, BarChart3, Wrench, Calculator } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

function toAnnual(amount: number, frequency: string) {
  switch (frequency) {
    case "WEEKLY":      return amount * 52;
    case "MONTHLY":     return amount * 12;
    case "QUARTERLY":   return amount * 4;
    case "SEMI_ANNUAL": return amount * 2;
    case "ANNUAL":      return amount;
    case "ONE_TIME":    return amount;
    default:            return amount;
  }
}

export default async function PricingOverviewPage() {
  const [expenses, billableConfig, pricingConfigs, priceBookItems, settings] = await Promise.all([
    db.businessExpense.findMany({ where: { isActive: true } }),
    db.billableHoursConfig.findFirst({ where: { isActive: true } }),
    db.servicePricingConfig.findMany(),
    db.priceBookItem.count(),
    db.pricingSettings.findFirst(),
  ]);

  const totalAnnualExpenses = expenses.reduce((sum, e) => sum + toAnnual(e.amount, e.frequency), 0);
  const totalMonthlyExpenses = totalAnnualExpenses / 12;

  // Billable hours
  const availableHoursPerTech = billableConfig
    ? (billableConfig.workDaysPerWeek * billableConfig.workHoursPerDay * billableConfig.workWeeksPerYear)
      - (billableConfig.vacationDays * billableConfig.workHoursPerDay)
      - (billableConfig.holidayDays * billableConfig.workHoursPerDay)
      - billableConfig.trainingHours
    : 0;
  const totalAvailable = availableHoursPerTech * (billableConfig?.numTechnicians ?? 1);
  const totalBillable = totalAvailable * (billableConfig?.billableUtilizationRate ?? 0.6);
  const overheadPerHour = totalBillable > 0 ? totalAnnualExpenses / totalBillable : 0;

  // Pricebook profitability
  const profitable = pricingConfigs.filter(c => c.currentMargin >= (settings?.defaultProfitMargin ?? 0.25)).length;
  const unprofitable = pricingConfigs.filter(c => c.totalJobCost > 0 && c.currentProfit < 0).length;
  const belowTarget = pricingConfigs.filter(c => c.totalJobCost > 0 && c.currentMargin >= 0 && c.currentMargin < (settings?.defaultProfitMargin ?? 0.25)).length;
  const missingData = pricingConfigs.filter(c => c.totalJobCost === 0).length;

  const stats = [
    { label: "Annual Expenses", value: `$${totalAnnualExpenses.toLocaleString("en-US", { maximumFractionDigits: 0 })}`, sub: `$${(totalMonthlyExpenses).toLocaleString("en-US", { maximumFractionDigits: 0 })}/mo`, icon: DollarSign, color: "text-blue-600 bg-blue-50" },
    { label: "Billable Hours/Year", value: totalBillable > 0 ? totalBillable.toLocaleString("en-US", { maximumFractionDigits: 0 }) : "—", sub: billableConfig ? `${(billableConfig.billableUtilizationRate * 100).toFixed(0)}% utilization` : "Not configured", icon: Clock, color: "text-purple-600 bg-purple-50" },
    { label: "Overhead / Tech-Hour", value: overheadPerHour > 0 ? `$${overheadPerHour.toFixed(2)}` : "—", sub: "Cost to cover per billable hour", icon: Calculator, color: "text-orange-600 bg-orange-50" },
    { label: "Break-Even / Month", value: totalMonthlyExpenses > 0 ? `$${totalMonthlyExpenses.toLocaleString("en-US", { maximumFractionDigits: 0 })}` : "—", sub: "Min revenue to cover overhead", icon: TrendingUp, color: "text-green-600 bg-green-50" },
  ];

  const pricebookStats = [
    { label: "Total Services", value: priceBookItems, icon: Wrench, color: "text-gray-600" },
    { label: "At Target Margin", value: profitable, icon: CheckCircle, color: "text-green-600" },
    { label: "Below Target", value: belowTarget, icon: AlertTriangle, color: "text-amber-600" },
    { label: "Unprofitable", value: unprofitable, icon: AlertTriangle, color: "text-red-600" },
    { label: "Missing Cost Data", value: missingData + (priceBookItems - pricingConfigs.length), icon: BarChart3, color: "text-gray-400" },
  ];

  const quickLinks = [
    { href: "/admin/pricing/expenses", label: "Business Expenses", desc: "Manage overhead & operating costs" },
    { href: "/admin/pricing/labor-rates", label: "Labor Rates", desc: "Technician cost & billing rates" },
    { href: "/admin/pricing/billable-hours", label: "Billable Hours", desc: "Utilization & overhead allocation" },
    { href: "/admin/pricing/calculator", label: "Smart Calculator", desc: "Price a service from scratch" },
    { href: "/admin/pricing/pricebook", label: "Service Pricebook", desc: "Review profitability of all services" },
    { href: "/admin/pricing/bulk-update", label: "Bulk Price Update", desc: "Recalculate all prices at once" },
    { href: "/admin/pricing/simulator", label: "Profitability Simulator", desc: "Model business scenarios" },
    { href: "/admin/pricing/settings", label: "Pricing Settings", desc: "Default margins, rounding rules" },
  ];

  const alerts: { level: "red" | "amber" | "blue"; msg: string }[] = [];
  if (expenses.length === 0) alerts.push({ level: "amber", msg: "No business expenses configured — overhead calculations will be incorrect." });
  if (!billableConfig) alerts.push({ level: "amber", msg: "Billable hours not configured — overhead per hour cannot be calculated." });
  if (unprofitable > 0) alerts.push({ level: "red", msg: `${unprofitable} service${unprofitable > 1 ? "s are" : " is"} currently selling below cost.` });
  if (belowTarget > 0) alerts.push({ level: "amber", msg: `${belowTarget} service${belowTarget > 1 ? "s are" : " is"} below the target profit margin.` });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Pricing Overview</h1>
        <p className="text-gray-500 text-sm mt-0.5">Smart Pricing & Profitability Engine</p>
      </div>

      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((a, i) => (
            <div key={i} className={`flex items-start gap-2.5 px-4 py-3 rounded-lg text-sm ${a.level === "red" ? "bg-red-50 border border-red-200 text-red-800" : a.level === "amber" ? "bg-amber-50 border border-amber-200 text-amber-800" : "bg-blue-50 border border-blue-200 text-blue-800"}`}>
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              {a.msg}
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${s.color}`}>
              <s.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
            {s.sub && <p className="text-xs text-gray-400 mt-0.5">{s.sub}</p>}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-900 mb-4">Pricebook Status</h2>
        <div className="flex flex-wrap gap-6">
          {pricebookStats.map(s => (
            <div key={s.label} className="flex items-center gap-2">
              <s.icon size={16} className={s.color} />
              <span className="text-sm text-gray-600">{s.label}:</span>
              <span className="text-sm font-bold text-gray-900">{s.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="font-semibold text-gray-900 mb-3">Quick Access</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickLinks.map(l => (
            <Link key={l.href} href={l.href} className="bg-white rounded-xl border border-gray-200 p-4 hover:border-[#1B3FA8] hover:shadow-sm transition-all group">
              <p className="text-sm font-semibold text-gray-900 group-hover:text-[#1B3FA8]">{l.label}</p>
              <p className="text-xs text-gray-400 mt-0.5">{l.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
