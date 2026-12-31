import { NextRequest, NextResponse } from "next/server";
import { requireAmbassador } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAmbassador(req);
  if (auth instanceof NextResponse) return auth;

  const section = req.nextUrl.searchParams.get("section") ?? "overview";

  const ambassador = await db.ambassador.findFirst({
    where: { userId: auth.id },
    select: {
      id: true, firstName: true, lastName: true, email: true, phone: true,
      ambassadorType: true, status: true, commissionRate: true, commissionDuration: true,
      pendingBalance: true, approvedBalance: true, paidBalance: true, totalEarned: true,
      createdAt: true,
    },
  });

  if (!ambassador) {
    return NextResponse.json({ error: "Ambassador profile not found" }, { status: 404 });
  }

  if (section === "overview") {
    const [links, recentCommissions, notifications] = await Promise.all([
      db.referralLink.findMany({
        where: { ambassadorId: ambassador.id, status: "ACTIVE" },
        select: { id: true, code: true, totalClicks: true, totalRegistrations: true },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      db.ambassadorCommission.findMany({
        where: { ambassadorId: ambassador.id },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      db.ambassadorNotification.findMany({
        where: { ambassadorId: ambassador.id, read: false },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);
    return NextResponse.json({ ambassador, links, recentCommissions, notifications });
  }

  if (section === "commissions") {
    const status = req.nextUrl.searchParams.get("status") ?? undefined;
    const commissions = await db.ambassadorCommission.findMany({
      where: { ambassadorId: ambassador.id, ...(status ? { status } : {}) },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ commissions });
  }

  if (section === "links") {
    const links = await db.referralLink.findMany({
      where: { ambassadorId: ambassador.id },
      select: { id: true, code: true, label: true, status: true, totalClicks: true, totalRegistrations: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ links });
  }

  if (section === "payout") {
    const payouts = await db.payoutRequest.findMany({
      where: { ambassadorId: ambassador.id },
      orderBy: { requestedAt: "desc" },
      take: 20,
    });
    return NextResponse.json({
      pendingBalance: ambassador.pendingBalance,
      approvedBalance: ambassador.approvedBalance,
      paidBalance: ambassador.paidBalance,
      totalEarned: ambassador.totalEarned,
      payouts,
    });
  }

  return NextResponse.json({ error: "Unknown section" }, { status: 400 });
}

/** Mark all unread notifications as read */
export async function PATCH(req: NextRequest) {
  const auth = await requireAmbassador(req);
  if (auth instanceof NextResponse) return auth;

  const ambassador = await db.ambassador.findFirst({ where: { userId: auth.id }, select: { id: true } });
  if (!ambassador) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.ambassadorNotification.updateMany({
    where: { ambassadorId: ambassador.id, read: false },
    data: { read: true },
  });
  return NextResponse.json({ success: true });
}
