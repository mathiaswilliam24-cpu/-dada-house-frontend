import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const [
    totalProspects,
    registered,
    hotLeads,
    totalSent,
    totalClicked,
    totalRevenue,
    recentConversions,
    recentCampaigns,
    statusCounts,
  ] = await Promise.all([
    db.mktCompany.count(),
    db.mktCompany.count({ where: { status: "REGISTERED" } }),
    db.mktCompany.count({ where: { leadScore: { gte: 40 }, status: { notIn: ["REGISTERED", "ACTIVE_CUSTOMER"] } } }),
    db.mktEmailDelivery.count({ where: { status: { in: ["SENT", "DELIVERED", "OPENED", "CLICKED"] } } }),
    db.mktClickEvent.count({ where: { isBot: false } }),
    db.mktRevenueAttribution.aggregate({ _sum: { netRevenue: true } }),
    db.mktConversion.findMany({
      take: 5,
      orderBy: { occurredAt: "desc" },
      include: { company: { select: { name: true, city: true } }, campaign: { select: { name: true } } },
    }),
    db.mktCampaign.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, status: true, totalSent: true, totalClicked: true, totalConversions: true, totalRevenue: true, sentAt: true },
    }),
    db.mktCompany.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  return NextResponse.json({
    stats: {
      totalProspects,
      registered,
      hotLeads,
      totalSent,
      totalClicked,
      totalRevenue: totalRevenue._sum.netRevenue ?? 0,
    },
    statusCounts: statusCounts.map(s => ({ status: s.status, count: s._count._all })),
    recentConversions,
    recentCampaigns,
  });
}
