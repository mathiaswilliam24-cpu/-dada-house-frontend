import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const SMS_COST_PER_MSG = 0.0079; // Twilio ~$0.0079/SMS segment

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const campaigns = await db.smsCampaign.findMany({
    orderBy: { createdAt: "desc" },
    include: { targetList: { select: { name: true } } },
  });

  // Aggregate overview
  const overview = campaigns.reduce(
    (acc, c) => ({
      sent: acc.sent + c.totalSent,
      delivered: acc.delivered + c.totalDelivered,
      failed: acc.failed + c.totalFailed,
      clicked: acc.clicked + c.totalClicked,
      replies: acc.replies + c.totalReplies,
      optOuts: acc.optOuts + c.totalOptOuts,
      conversions: acc.conversions + c.totalConversions,
      revenue: acc.revenue + c.totalRevenue,
    }),
    { sent: 0, delivered: 0, failed: 0, clicked: 0, replies: 0, optOuts: 0, conversions: 0, revenue: 0 }
  );

  const cost = overview.sent * SMS_COST_PER_MSG;
  const clickRate = overview.sent > 0 ? ((overview.clicked / overview.sent) * 100).toFixed(1) : "0.0";
  const optOutRate = overview.sent > 0 ? ((overview.optOuts / overview.sent) * 100).toFixed(2) : "0.00";
  const costPerConversion = overview.conversions > 0 ? (cost / overview.conversions).toFixed(2) : null;

  // Inbox stats
  const [inboxTotal, unreadCount, optOutCount] = await Promise.all([
    db.smsInboxMessage.count(),
    db.smsInboxMessage.count({ where: { isRead: false } }),
    db.smsInboxMessage.count({ where: { isOptOut: true } }),
  ]);

  const consentStats = await db.smsConsent.groupBy({
    by: ["status"],
    _count: { status: true },
  });

  return NextResponse.json({
    overview: {
      ...overview,
      cost: parseFloat(cost.toFixed(2)),
      clickRate,
      optOutRate,
      costPerConversion,
    },
    inbox: { total: inboxTotal, unread: unreadCount, optOuts: optOutCount },
    consent: consentStats.map(s => ({ status: s.status, count: s._count.status })),
    campaigns: campaigns.map(c => ({
      id: c.id,
      name: c.name,
      status: c.status,
      listName: c.targetList?.name ?? null,
      sentAt: c.sentAt,
      totalSent: c.totalSent,
      totalDelivered: c.totalDelivered,
      totalFailed: c.totalFailed,
      totalClicked: c.totalClicked,
      totalReplies: c.totalReplies,
      totalOptOuts: c.totalOptOuts,
      totalConversions: c.totalConversions,
      totalRevenue: c.totalRevenue,
      cost: parseFloat((c.totalSent * SMS_COST_PER_MSG).toFixed(2)),
      clickRate: c.totalSent > 0 ? ((c.totalClicked / c.totalSent) * 100).toFixed(1) : "0.0",
    })),
  });
}
