import { NextRequest, NextResponse } from "next/server";
import { requireAmbassador } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** POST — request a payout */
export async function POST(req: NextRequest) {
  const auth = await requireAmbassador(req);
  if (auth instanceof NextResponse) return auth;

  const { amount, method, notes } = await req.json();

  if (!amount || amount <= 0) {
    return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
  }
  if (!method) {
    return NextResponse.json({ error: "Payment method required" }, { status: 400 });
  }

  const ambassador = await db.ambassador.findFirst({
    where: { userId: auth.id },
    select: { id: true, approvedBalance: true },
  });
  if (!ambassador) return NextResponse.json({ error: "Ambassador not found" }, { status: 404 });

  if (amount > ambassador.approvedBalance) {
    return NextResponse.json({ error: `Amount exceeds your available balance of $${ambassador.approvedBalance.toFixed(2)}` }, { status: 400 });
  }

  // Check no pending payout already exists
  const existingPending = await db.payoutRequest.findFirst({
    where: { ambassadorId: ambassador.id, status: "REQUESTED" },
  });
  if (existingPending) {
    return NextResponse.json({ error: "You already have a pending payout request" }, { status: 409 });
  }

  const payout = await db.payoutRequest.create({
    data: {
      ambassadorId: ambassador.id,
      amount,
      method,
      payoutDetails: notes ? { notes } : undefined,
      status: "REQUESTED",
    },
  });

  return NextResponse.json({ payout }, { status: 201 });
}
