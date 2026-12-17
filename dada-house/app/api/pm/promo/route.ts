import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { code, orderAmount } = await req.json();
  if (!code) return NextResponse.json({ error: "Code required" }, { status: 400 });

  const promo = await db.pMPromoCode.findUnique({ where: { code: code.toUpperCase() } });
  if (!promo) return NextResponse.json({ valid: false, error: "Invalid promo code" });
  if (!promo.isActive) return NextResponse.json({ valid: false, error: "This code is no longer active" });
  if (promo.expiresAt && promo.expiresAt < new Date()) return NextResponse.json({ valid: false, error: "This code has expired" });
  if (promo.maxUses && promo.usedCount >= promo.maxUses) return NextResponse.json({ valid: false, error: "This code has reached its usage limit" });
  if (promo.minOrderAmount && orderAmount < promo.minOrderAmount) {
    return NextResponse.json({ valid: false, error: `Minimum order of $${promo.minOrderAmount.toFixed(2)} required` });
  }

  const discountAmount = promo.discountType === "PERCENT"
    ? (orderAmount * promo.discountValue) / 100
    : promo.discountValue;

  return NextResponse.json({
    valid: true,
    promoId: promo.id,
    discountType: promo.discountType,
    discountValue: promo.discountValue,
    discountAmount: Math.min(discountAmount, orderAmount),
    description: promo.description,
  });
}
