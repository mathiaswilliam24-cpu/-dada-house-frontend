import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const raw = await db.mktRevenueAttribution.findMany({
    orderBy: { attributedAt: "desc" },
    include: {
      company: { select: { id: true, name: true, city: true } },
      campaign: { select: { id: true, name: true } },
    },
  });

  // Build top-campaigns aggregation
  const campaignMap: Record<string, { name: string; revenue: number; count: number }> = {};
  for (const a of raw) {
    if (a.campaign) {
      if (!campaignMap[a.campaign.id]) campaignMap[a.campaign.id] = { name: a.campaign.name, revenue: 0, count: 0 };
      campaignMap[a.campaign.id].revenue += a.netRevenue;
      campaignMap[a.campaign.id].count += 1;
    }
  }
  const topCampaigns = Object.values(campaignMap).sort((x, y) => y.revenue - x.revenue).slice(0, 5);

  const agg = await db.mktRevenueAttribution.aggregate({ _sum: { netRevenue: true } });

  const stats = {
    attributedRevenue: agg._sum.netRevenue ?? 0,
    conversions: await db.mktConversion.count(),
    topCampaigns,
  };

  // Map to shape the page expects
  const attributions = raw.map(a => ({
    id: a.id,
    amount: a.netRevenue,
    attributedAt: a.attributedAt.toISOString(),
    company: a.company ? { id: a.company.id, name: a.company.name, city: a.company.city ?? undefined } : { id: "", name: "Unknown", city: undefined },
    campaign: a.campaign ?? null,
    sequence: null,
  }));

  return NextResponse.json({ attributions, stats });
}
