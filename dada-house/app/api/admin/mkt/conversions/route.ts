import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const raw = await db.mktConversion.findMany({
    orderBy: { occurredAt: "desc" },
    include: {
      company: { select: { id: true, name: true, city: true } },
      campaign: { select: { id: true, name: true } },
    },
  });

  const conversions = raw.map(c => ({
    id: c.id,
    convertedAt: c.occurredAt.toISOString(),
    goal: c.conversionType,
    goalValue: c.amount ?? undefined,
    company: c.company
      ? { id: c.company.id, name: c.company.name, city: c.company.city ?? undefined }
      : { id: "", name: "Unknown" },
    sequence: null,
    campaign: c.campaign ?? null,
  }));

  return NextResponse.json({ conversions });
}
