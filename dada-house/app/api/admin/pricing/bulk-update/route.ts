import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(session.user.role as string)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, price, cost } = await req.json();
  if (!id || typeof price !== "number") {
    return NextResponse.json({ error: "Missing id or price" }, { status: 400 });
  }

  const item = await db.priceBookItem.update({
    where: { id },
    data: {
      price: Math.round(price * 100) / 100,
      ...(typeof cost === "number" ? { cost: Math.round(cost * 100) / 100 } : {}),
    },
  });

  await db.pricingHistory.create({
    data: {
      priceBookItemId: id,
      serviceName: item.name,
      newPrice: price,
      newCost: typeof cost === "number" ? cost : undefined,
      changedById: session.user.id as string,
      changedByName: session.user.name ?? "Admin",
      changeReason: "Bulk pricebook editor update",
    },
  });

  return NextResponse.json({ ok: true });
}
