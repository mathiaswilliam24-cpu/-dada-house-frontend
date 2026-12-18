import { NextRequest, NextResponse } from "next/server";
import { requireAdminOrDispatcher } from "@/lib/api-auth";
import { geocodeAddress } from "@/lib/dispatch";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdminOrDispatcher(req);
  if (auth instanceof NextResponse) return auth;

  const address = new URL(req.url).searchParams.get("address") ?? "";
  if (!address.trim()) return NextResponse.json({ error: "address required" }, { status: 400 });

  const geo = await geocodeAddress(address);
  if (!geo) return NextResponse.json({ error: "Could not geocode address" }, { status: 422 });

  return NextResponse.json({ lat: geo.lat, lng: geo.lng, formatted: geo.formatted });
}
