import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// Find or create a Customer record so it can be used in financial adjustments, wallets, etc.
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { firstName, lastName, email, phone } = await req.json();

  if (!phone && !email) {
    return NextResponse.json({ error: "phone or email required" }, { status: 400 });
  }

  // Try to find by phone first, then email
  let customer = null;

  if (phone) {
    const digits = phone.replace(/\D/g, "").slice(-10);
    customer = await db.customer.findFirst({
      where: { phone: { endsWith: digits } },
      select: { id: true, firstName: true, lastName: true, email: true, phone: true },
    });
  }

  if (!customer && email) {
    customer = await db.customer.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true, firstName: true, lastName: true, email: true, phone: true },
    });
  }

  if (customer) {
    return NextResponse.json({ customerId: customer.id });
  }

  // Create a new Customer record
  const e164 = phone
    ? phone.replace(/\D/g, "").replace(/^1?(\d{10})$/, "+1$1") || phone
    : `+1_prospect_${Date.now()}`;

  const created = await db.customer.create({
    data: {
      firstName: firstName || "Client",
      lastName: lastName || null,
      email: email || null,
      phone: e164,
    },
    select: { id: true },
  });

  return NextResponse.json({ customerId: created.id });
}
