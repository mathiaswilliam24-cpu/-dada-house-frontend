import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function daysInPeriod(freq: string): number {
  if (freq === "WEEKLY") return 7;
  if (freq === "BIWEEKLY") return 14;
  if (freq === "SEMIMONTHLY") return 15;
  return 30;
}

function computeNextPayday(freq: string, from: Date): Date {
  const d = new Date(from);
  d.setHours(0, 0, 0, 0);
  if (freq === "MONTHLY") {
    d.setMonth(d.getMonth() + 1, 1);
  } else if (freq === "SEMIMONTHLY") {
    if (d.getDate() < 15) d.setDate(15);
    else d.setMonth(d.getMonth() + 1, 1);
  } else {
    d.setDate(d.getDate() + daysInPeriod(freq));
  }
  return d;
}

// POST — generate the next PayrollRecord for a given config
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { configId } = await req.json();
  if (!configId) return NextResponse.json({ error: "configId required" }, { status: 400 });

  const config = await db.financialPayrollConfig.findUnique({ where: { id: configId } });
  if (!config) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const payDate = config.nextPayday ?? computeNextPayday(config.payFrequency, today);
  const days = daysInPeriod(config.payFrequency);
  const periodEnd = new Date(payDate);
  periodEnd.setDate(periodEnd.getDate() - 1);
  const periodStart = new Date(periodEnd);
  periodStart.setDate(periodStart.getDate() - days + 1);

  const taxAmount = config.grossPerPeriod * config.taxRate;
  const netAmount = config.grossPerPeriod - taxAmount;

  const record = await db.payrollRecord.create({
    data: {
      configId,
      periodStart,
      periodEnd,
      payDate,
      grossAmount: config.grossPerPeriod,
      taxAmount,
      netAmount,
      status: "PENDING",
    },
  });

  // Update next payday on the config
  const nextPd = computeNextPayday(config.payFrequency, payDate);
  await db.financialPayrollConfig.update({
    where: { id: configId },
    data: { nextPayday: nextPd },
  });

  return NextResponse.json(record);
}
