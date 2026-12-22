import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { parseDateInput, parseDateDeadline } from "@/lib/dates";

export async function GET() {
  const session = await auth();
  if (!session?.user || !["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const expenses = await db.businessExpense.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] });
  return NextResponse.json(expenses);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const expense = await db.businessExpense.create({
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
      effectiveDate: parseDateInput(body.effectiveDate) ?? new Date(),
      endDate: parseDateDeadline(body.endDate),
      isActive: body.isActive ?? true,
      notes: body.notes || null,
    },
  });
  return NextResponse.json(expense, { status: 201 });
}
