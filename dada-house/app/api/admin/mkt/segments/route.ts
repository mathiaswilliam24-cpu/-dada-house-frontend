import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";

export const dynamic = "force-dynamic";

type SegmentDef = {
  name: string;
  description: string;
  filter: string;
  where: Prisma.MktCompanyWhereInput;
};

const SEGMENT_DEFS: SegmentDef[] = [
  { name: "🔥 Hot Leads", description: "Lead score ≥ 40 — ready to register", filter: "leadScore >= 40", where: { leadScore: { gte: 40 }, status: { notIn: ["REGISTERED", "ACTIVE_CUSTOMER"] } } },
  { name: "🌡 Warm Leads", description: "Lead score 20–39 — engaged but not converted", filter: "leadScore >= 20 && < 40", where: { leadScore: { gte: 20, lt: 40 }, status: { notIn: ["REGISTERED", "ACTIVE_CUSTOMER"] } } },
  { name: "📧 Clicked a Link", description: "Clicked at least one tracking link", filter: "clickEvents.count >= 1", where: { clickEvents: { some: {} } } },
  { name: "✅ Already Registered", description: "Successfully converted to PM agency", filter: "status = REGISTERED", where: { status: "REGISTERED" } },
  { name: "🧊 Cold / Never Clicked", description: "Score < 20, no click activity", filter: "leadScore < 20 && clicks = 0", where: { leadScore: { lt: 20 }, clickEvents: { none: {} } } },
  { name: "🚫 Suppressed / Bounced", description: "Bounced or unsubscribed — do not contact", filter: "status IN [BOUNCED, UNSUBSCRIBED, SUPPRESSED]", where: { status: { in: ["BOUNCED", "UNSUBSCRIBED", "SUPPRESSED"] } } },
  { name: "📬 In Active Sequence", description: "Currently enrolled in a drip sequence", filter: "enrollments.status = ACTIVE", where: { enrollments: { some: { status: "ACTIVE" } } } },
  { name: "🏙 Houston Area", description: "City contains Houston", filter: "city contains Houston", where: { city: { contains: "Houston", mode: "insensitive" } } },
];

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const segments = await Promise.all(
    SEGMENT_DEFS.map(async seg => {
      const [prospects, count] = await Promise.all([
        db.mktCompany.findMany({
          where: seg.where,
          select: { id: true, name: true, city: true, leadScore: true, status: true },
          take: 10,
          orderBy: { leadScore: "desc" },
        }),
        db.mktCompany.count({ where: seg.where }),
      ]);
      return { name: seg.name, description: seg.description, filter: seg.filter, count, prospects };
    })
  );

  return NextResponse.json({ segments });
}
