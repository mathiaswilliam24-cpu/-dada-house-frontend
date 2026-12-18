import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const companies = await db.mktCompany.findMany({
    orderBy: { leadScore: "desc" },
    select: {
      id: true, name: true, city: true, status: true, leadScore: true,
      registeredAt: true, createdAt: true,
      _count: { select: { clickEvents: true } },
    },
  });

  const prospects = companies.map(c => ({
    id: c.id,
    name: c.name,
    city: c.city ?? undefined,
    status: c.status,
    leadScore: c.leadScore,
    clicks: c._count.clickEvents,
    emailsOpened: 0,
    registeredAt: c.registeredAt?.toISOString(),
    createdAt: c.createdAt.toISOString(),
  }));

  return NextResponse.json({ prospects });
}
