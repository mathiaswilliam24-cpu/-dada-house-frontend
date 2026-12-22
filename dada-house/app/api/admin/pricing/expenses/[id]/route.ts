import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { parseDateInput, parseDateDeadline } from "@/lib/dates";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const body = await req.json();
  const expense = await db.businessExpense.update({
    where: { id },
    data: {
      name: body.name,
      category: body.category,
      subcategory: body.subcategory || null,
      amount: parseFloat(body.amount),
      frequency: body.frequency,
      isFixed: body.isFixed ?? true,
      isDirect: body.isDirect ?? false,
      department: body.department || null,
      location: body.location || null,
      effectiveDate: parseDateInput(body.effectiveDate) ?? undefined,
      endDate: parseDateDeadline(body.endDate),
      isActive: body.isActive ?? true,
      notes: body.notes || null,
    },
  });
  return NextResponse.json(expense);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  await db.businessExpense.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
