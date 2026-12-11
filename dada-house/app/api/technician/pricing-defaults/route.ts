import { NextRequest, NextResponse } from "next/server";
import { requireTechnician } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireTechnician(req);
  if (auth instanceof NextResponse) return auth;

  const [laborProfile, pricingSettings] = await Promise.all([
    db.laborProfile.findFirst({ where: { isActive: true }, orderBy: { createdAt: "asc" } }),
    db.pricingSettings.findFirst(),
  ]);

  return NextResponse.json({
    laborRate: laborProfile?.fullyLoadedRate ?? pricingSettings?.standardLaborRate ?? 0,
    laborProfileName: laborProfile?.name ?? "Labor",
  });
}
