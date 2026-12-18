import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { randomBytes } from "crypto";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const links = await db.mktTrackingLink.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true, token: true, destinationUrl: true, label: true,
      utmSource: true, utmMedium: true, utmCampaign: true,
      totalClicks: true, uniqueClicks: true, createdAt: true,
    },
  });
  return NextResponse.json({ links });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  if (!body.destinationUrl) return NextResponse.json({ error: "destinationUrl required" }, { status: 400 });

  const token = randomBytes(16).toString("hex");
  const link = await db.mktTrackingLink.create({
    data: {
      token,
      destinationUrl: body.destinationUrl,
      label: body.label,
      utmSource: body.utmSource,
      utmMedium: body.utmMedium,
      utmCampaign: body.utmCampaign,
    },
  });
  return NextResponse.json({ link }, { status: 201 });
}
