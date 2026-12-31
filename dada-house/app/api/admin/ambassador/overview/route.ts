import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const [
    totalAmbassadors,
    activeAmbassadors,
    totalLinks,
    totalClicks,
    uniqueClicks,
    totalAttributions,
    totalPayingCustomers,
    commissionStats,
    pendingPayouts,
    topAmbassadors,
  ] = await Promise.all([
    db.ambassador.count(),
    db.ambassador.count({ where: { status: "ACTIVE" } }),
    db.referralLink.count(),
    db.referralClick.count(),
    db.referralClick.count({ where: { isUnique: true } }),
    db.referralAttribution.count(),
    db.referralAttribution.count({ where: { rewardGranted: true } }),
    db.ambassadorCommission.aggregate({
      _sum: { commissionAmount: true, eligibleAmount: true },
      where: { status: { not: "CANCELLED" } },
    }),
    db.ambassadorCommission.aggregate({
      _sum: { commissionAmount: true },
      where: { status: "PENDING" },
    }),
    db.ambassador.findMany({
      where: { status: "ACTIVE" },
      orderBy: { totalEarned: "desc" },
      take: 5,
      select: {
        id: true, firstName: true, lastName: true, commissionRate: true,
        totalEarned: true, pendingBalance: true, approvedBalance: true,
        _count: { select: { attributions: true, commissions: true } },
        referralLinks: { take: 1, select: { totalClicks: true, totalRegistrations: true } },
      },
    }),
  ]);

  const totalRevenue = commissionStats._sum.eligibleAmount ?? 0;
  const totalCommissions = commissionStats._sum.commissionAmount ?? 0;
  const pendingCommissions = pendingPayouts._sum.commissionAmount ?? 0;

  const conversionRate = totalClicks > 0 ? ((totalAttributions / totalClicks) * 100).toFixed(1) : "0.0";

  return NextResponse.json({
    totalAmbassadors,
    activeAmbassadors,
    totalLinks,
    totalClicks,
    uniqueClicks,
    totalRegistrations: totalAttributions,
    totalPayingCustomers,
    conversionRate,
    totalRevenue,
    totalCommissions,
    pendingCommissions,
    topAmbassadors,
  });
}
