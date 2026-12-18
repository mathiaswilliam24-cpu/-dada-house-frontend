import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  // Build 8-week buckets
  const now = new Date();
  const weekly: { period: string; emailsSent: number; delivered: number; opened: number; clicked: number; conversions: number; revenue: number }[] = [];

  for (let i = 7; i >= 0; i--) {
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - i * 7 - 7);
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);

    const [sent, delivered, opened, clicked, conversions, revenueAgg] = await Promise.all([
      db.mktEmailDelivery.count({ where: { sentAt: { gte: weekStart, lt: weekEnd } } }),
      db.mktEmailDelivery.count({ where: { sentAt: { gte: weekStart, lt: weekEnd }, status: { in: ["DELIVERED", "OPENED", "CLICKED"] } } }),
      db.mktEmailDelivery.count({ where: { sentAt: { gte: weekStart, lt: weekEnd }, openedAt: { not: null } } }),
      db.mktEmailDelivery.count({ where: { sentAt: { gte: weekStart, lt: weekEnd }, clickedAt: { not: null } } }),
      db.mktConversion.count({ where: { occurredAt: { gte: weekStart, lt: weekEnd } } }),
      db.mktRevenueAttribution.aggregate({ _sum: { netRevenue: true }, where: { attributedAt: { gte: weekStart, lt: weekEnd } } }),
    ]);

    const label = weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    weekly.push({ period: label, emailsSent: sent, delivered, opened, clicked, conversions, revenue: revenueAgg._sum.netRevenue ?? 0 });
  }

  // Overall stats
  const [totalSent, totalDelivered, totalOpened, totalClicked, totalConversions, totalRevAgg] = await Promise.all([
    db.mktEmailDelivery.count(),
    db.mktEmailDelivery.count({ where: { status: { in: ["DELIVERED", "OPENED", "CLICKED"] } } }),
    db.mktEmailDelivery.count({ where: { openedAt: { not: null } } }),
    db.mktEmailDelivery.count({ where: { clickedAt: { not: null } } }),
    db.mktConversion.count(),
    db.mktRevenueAttribution.aggregate({ _sum: { netRevenue: true } }),
  ]);

  const totalRevenue = totalRevAgg._sum.netRevenue ?? 0;

  // Top sequence by enrollment count, top campaign by conversion count
  const [topEnrollRaw, topCampRaw] = await Promise.all([
    db.mktEnrollment.groupBy({ by: ["sequenceId"], _count: { id: true }, orderBy: { _count: { id: "desc" } }, take: 1 }),
    db.mktConversion.groupBy({ by: ["campaignId"], _count: { id: true }, orderBy: { _count: { id: "desc" } }, take: 1, where: { campaignId: { not: null } } }),
  ]);

  let topSequence: string | undefined;
  let topCampaign: string | undefined;
  if (topEnrollRaw[0]?.sequenceId) {
    const seq = await db.mktSequence.findUnique({ where: { id: topEnrollRaw[0].sequenceId }, select: { name: true } });
    topSequence = seq?.name;
  }
  if (topCampRaw[0]?.campaignId) {
    const camp = await db.mktCampaign.findUnique({ where: { id: topCampRaw[0].campaignId! }, select: { name: true } });
    topCampaign = camp?.name;
  }

  const stats = {
    deliveryRate: totalSent > 0 ? (totalDelivered / totalSent) * 100 : 0,
    openRate: totalSent > 0 ? (totalOpened / totalSent) * 100 : 0,
    clickRate: totalSent > 0 ? (totalClicked / totalSent) * 100 : 0,
    conversionRate: totalSent > 0 ? (totalConversions / totalSent) * 100 : 0,
    revenuePerEmail: totalSent > 0 ? totalRevenue / totalSent : 0,
    topSequence,
    topCampaign,
  };

  return NextResponse.json({ weekly, stats });
}
