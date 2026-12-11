import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(session.user.role))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { serviceName, recommendedPrice, totalJobCost, priceBookItemId } = await req.json();

  if (priceBookItemId) {
    const item = await db.priceBookItem.findUnique({ where: { id: priceBookItemId } });
    await db.priceBookItem.update({ where: { id: priceBookItemId }, data: { price: recommendedPrice } });
    await db.pricingHistory.create({
      data: {
        priceBookItemId,
        serviceName: item?.name ?? serviceName,
        previousPrice: item?.price,
        newPrice: recommendedPrice,
        previousCost: totalJobCost,
        newCost: totalJobCost,
        changeReason: "Smart Calculator recommendation",
        changedById: session.user.id,
        changedByName: session.user.name ?? session.user.email,
      },
    });
  } else {
    await db.pricingHistory.create({
      data: {
        serviceName,
        newPrice: recommendedPrice,
        newCost: totalJobCost,
        changeReason: "Smart Calculator recommendation",
        changedById: session.user.id,
        changedByName: session.user.name ?? session.user.email,
      },
    });
  }

  return NextResponse.json({ ok: true });
}
