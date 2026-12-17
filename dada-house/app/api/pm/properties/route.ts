import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { z } from "zod";

export const dynamic = "force-dynamic";

async function getPMCompany(userId: string) {
  const member = await db.pMCompanyMember.findFirst({ where: { userId }, include: { company: true } });
  return member?.company ?? null;
}

const createSchema = z.object({
  propertyName:  z.string().optional(),
  internalRef:   z.string().optional(),
  propertyType:  z.enum(["SINGLE_FAMILY","APARTMENT","TOWNHOUSE","CONDO","DUPLEX","MULTI_FAMILY","OTHER"]).default("SINGLE_FAMILY"),
  address:       z.string().min(3),
  unit:          z.string().optional(),
  city:          z.string().min(2),
  state:         z.string().length(2).default("NC"),
  zipCode:       z.string().min(5),
  sqft:          z.number().int().positive().optional(),
  bedrooms:      z.number().int().min(0).optional(),
  bathrooms:     z.number().min(0).optional(),
  floors:        z.number().int().positive().optional(),
  hasGarage:     z.boolean().default(false),
  notes:         z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const company = await getPMCompany(session.user.id);
  if (!company) return NextResponse.json({ error: "No company found" }, { status: 404 });

  const search = req.nextUrl.searchParams.get("q") ?? "";
  const type   = req.nextUrl.searchParams.get("type") ?? "";

  const properties = await db.pMProperty.findMany({
    where: {
      companyId: company.id,
      isActive: true,
      ...(type ? { propertyType: type as never } : {}),
      ...(search ? {
        OR: [
          { address: { contains: search, mode: "insensitive" } },
          { city: { contains: search, mode: "insensitive" } },
          { propertyName: { contains: search, mode: "insensitive" } },
          { internalRef: { contains: search, mode: "insensitive" } },
        ],
      } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { bookings: true, units: true } },
    },
  });

  return NextResponse.json({ properties });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const company = await getPMCompany(session.user.id);
  if (!company) return NextResponse.json({ error: "No company found" }, { status: 404 });

  try {
    const body = await req.json();
    const data = createSchema.parse(body);

    const property = await db.pMProperty.create({
      data: { ...data, companyId: company.id },
    });

    await db.pMAuditLog.create({
      data: {
        companyId: company.id,
        userId: session.user.id,
        action: "PROPERTY_CREATED",
        resource: "PMProperty",
        resourceId: property.id,
      },
    });

    return NextResponse.json({ property }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: "Invalid data", details: err.issues }, { status: 400 });
    console.error("[PM Properties POST]", err);
    return NextResponse.json({ error: "Failed to create property" }, { status: 500 });
  }
}
