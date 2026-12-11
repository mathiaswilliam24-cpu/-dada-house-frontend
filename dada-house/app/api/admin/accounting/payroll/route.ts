import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { z } from "zod";

export const dynamic = "force-dynamic";

// ── Helpers ────────────────────────────────────────────────────────────────────

function periodsPerYear(freq: string): number {
  if (freq === "WEEKLY") return 52;
  if (freq === "BIWEEKLY") return 26;
  if (freq === "SEMIMONTHLY") return 24;
  return 12; // MONTHLY
}

/** Returns the next payday after `from` for a given frequency and anchor date. */
function nextPayday(freq: string, anchor: Date, from: Date = new Date()): Date {
  const ms = from.getTime();
  const a = anchor.getTime();
  const daysInPeriod = freq === "WEEKLY" ? 7 : freq === "BIWEEKLY" ? 14 : 15;

  if (freq === "MONTHLY") {
    // Always pay on the same day-of-month as anchor
    const d = new Date(from);
    if (d.getDate() >= anchor.getDate()) d.setMonth(d.getMonth() + 1);
    d.setDate(anchor.getDate());
    d.setHours(0, 0, 0, 0);
    return d;
  }

  if (freq === "SEMIMONTHLY") {
    const d = new Date(from);
    d.setHours(0, 0, 0, 0);
    // Pay on the 1st and 15th (or closest configured days)
    if (d.getDate() < 15) {
      d.setDate(15);
    } else {
      d.setMonth(d.getMonth() + 1, 1);
    }
    return d;
  }

  // WEEKLY / BIWEEKLY — iterate forward in period increments from anchor
  if (a >= ms) return new Date(a);
  const elapsed = ms - a;
  const msPerPeriod = daysInPeriod * 24 * 60 * 60 * 1000;
  const periodsElapsed = Math.floor(elapsed / msPerPeriod);
  const next = new Date(a + (periodsElapsed + 1) * msPerPeriod);
  next.setHours(0, 0, 0, 0);
  return next;
}

// ── GET — list all payroll configs with upcoming record ────────────────────────

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const configs = await db.financialPayrollConfig.findMany({
    where: { isActive: true },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
      records: {
        where: { status: "PENDING" },
        orderBy: { payDate: "asc" },
        take: 3,
      },
    },
    orderBy: { displayName: "asc" },
  });

  // Also fetch employees without a payroll config (potential to add)
  const configuredUserIds = configs.map((c) => c.userId);
  const eligibleRoles = ["ADMIN", "SUPER_ADMIN", "TECHNICIAN", "MANAGER", "DISPATCHER", "CUSTOMER_SERVICE_REP"];
  const unconfigured = await db.user.findMany({
    where: { role: { in: eligibleRoles as never[] }, id: { notIn: configuredUserIds } },
    select: { id: true, name: true, email: true, role: true },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ configs, unconfigured });
}

// ── POST — create or update a payroll config ───────────────────────────────────

const CreateSchema = z.object({
  userId: z.string(),
  displayName: z.string().min(1),
  payFrequency: z.enum(["WEEKLY", "BIWEEKLY", "SEMIMONTHLY", "MONTHLY"]),
  grossPerPeriod: z.number().positive(),
  taxRate: z.number().min(0).max(1).optional().default(0.0765),
  nextPayday: z.string().optional(),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { userId, displayName, payFrequency, grossPerPeriod, taxRate, nextPayday: nextPd, notes } = parsed.data;

  const config = await db.financialPayrollConfig.upsert({
    where: { userId },
    create: { userId, displayName, payFrequency, grossPerPeriod, taxRate: taxRate ?? 0.0765, notes, nextPayday: nextPd ? new Date(nextPd) : null },
    update: { displayName, payFrequency, grossPerPeriod, taxRate: taxRate ?? 0.0765, notes, nextPayday: nextPd ? new Date(nextPd) : null },
  });

  return NextResponse.json(config);
}
