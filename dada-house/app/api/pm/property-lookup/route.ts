import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const address  = req.nextUrl.searchParams.get("address");
  const city     = req.nextUrl.searchParams.get("city");
  const state    = req.nextUrl.searchParams.get("state");
  const zipCode  = req.nextUrl.searchParams.get("zipCode");

  if (!address || !city || !state) {
    return NextResponse.json({ error: "address, city, state required" }, { status: 400 });
  }

  const apiKey = process.env.RENTCAST_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Rentcast API key not configured" }, { status: 503 });
  }

  const params = new URLSearchParams({ address, city, state });
  if (zipCode) params.set("zipCode", zipCode);

  const res = await fetch(`https://api.rentcast.io/v1/properties?${params}`, {
    headers: { "X-Api-Key": apiKey, Accept: "application/json" },
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  const data = await res.json();
  const prop = Array.isArray(data) ? data[0] : data;
  if (!prop) return NextResponse.json({ error: "Property not found" }, { status: 404 });

  return NextResponse.json({
    sqft:        prop.squareFootage   ?? null,
    bedrooms:    prop.bedrooms        ?? null,
    bathrooms:   prop.bathrooms       ?? null,
    yearBuilt:   prop.yearBuilt       ?? null,
    lotSize:     prop.lotSize         ?? null,
    propertyType: prop.propertyType   ?? null,
  });
}
