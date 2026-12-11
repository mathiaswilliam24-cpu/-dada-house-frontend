import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// GET — list payroll records with optional filter
export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const status = req.nextUrl.searchParams.get("status");
  const limit = Number(req.nextUrl.searchParams.get("limit") ?? "50");

  const records = await db.payrollRecord.findMany({
    where: status ? { status } : undefined,
    include: {
      config: {
        select: { displayName: true, payFrequency: true, user: { select: { name: true, email: true } } },
      },
    },
    orderBy: { payDate: "asc" },
    take: limit,
  });

  return NextResponse.json(records);
}

// PATCH — mark a payroll record as paid
export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id, status, notes } = await req.json();
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const record = await db.payrollRecord.update({
    where: { id },
    data: {
      status: status ?? "PAID",
      paidAt: status === "PAID" || !status ? new Date() : undefined,
      notes,
    },
  });

  return NextResponse.json(record);
}
