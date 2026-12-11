import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { z } from "zod";

export const dynamic = "force-dynamic";

const ExpenseSchema = z.object({
  date: z.string(),
  amount: z.number().positive(),
  category: z.string(),
  vendor: z.string().optional(),
  description: z.string().min(1),
  receiptUrl: z.string().url().optional().or(z.literal("")),
  paymentMethod: z.string().optional(),
  notes: z.string().optional(),
});

// GET — list expenses with optional filters
export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const sp = req.nextUrl.searchParams;
  const category = sp.get("category") ?? undefined;
  const from = sp.get("from") ? new Date(sp.get("from")!) : undefined;
  const to = sp.get("to") ? new Date(sp.get("to")!) : undefined;
  const limit = parseInt(sp.get("limit") ?? "100");

  const records = await db.expenseRecord.findMany({
    where: {
      ...(category && { category }),
      ...(from || to ? { date: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
    },
    orderBy: { date: "desc" },
    take: limit,
  });

  // Also compute category totals for the same period
  const groups = await db.expenseRecord.groupBy({
    by: ["category"],
    where: {
      ...(from || to ? { date: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
    },
    _sum: { amount: true },
    _count: true,
    orderBy: { _sum: { amount: "desc" } },
  });

  return NextResponse.json({
    records,
    totals: groups.map((g) => ({ category: g.category, total: g._sum.amount ?? 0, count: g._count })),
    grandTotal: groups.reduce((s, g) => s + (g._sum.amount ?? 0), 0),
  });
}

// POST — create a new expense record
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json().catch(() => ({}));
  const parsed = ExpenseSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { date, receiptUrl, ...rest } = parsed.data;
  const record = await db.expenseRecord.create({
    data: {
      ...rest,
      date: new Date(date),
      receiptUrl: receiptUrl || null,
    },
  });

  return NextResponse.json(record, { status: 201 });
}
