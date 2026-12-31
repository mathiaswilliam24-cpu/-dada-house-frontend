import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const attributions = await db.referralAttribution.findMany({
    orderBy: { registeredAt: "desc" },
    take: 500,
    include: {
      customer: { select: { firstName: true, lastName: true, email: true, phone: true } },
      ambassador: { select: { firstName: true, lastName: true } },
      campaign: { select: { name: true } },
    },
  });

  return NextResponse.json({ attributions });
}
