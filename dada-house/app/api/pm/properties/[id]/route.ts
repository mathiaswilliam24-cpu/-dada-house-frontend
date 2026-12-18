import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { z } from "zod";

async function getPMCompany(userId: string) {
  const member = await db.pMCompanyMember.findFirst({ where: { userId } });
  return member?.companyId ?? null;
}

const updateSchema = z.object({
  propertyName:   z.string().optional(),
  internalRef:    z.string().optional(),
  propertyType:   z.enum(["SINGLE_FAMILY","APARTMENT","TOWNHOUSE","CONDO","DUPLEX","MULTI_FAMILY","OTHER"]).optional(),
  address:        z.string().min(3).optional(),
  unit:           z.string().optional(),
  city:           z.string().min(2).optional(),
  state:          z.string().length(2).optional(),
  zipCode:        z.string().min(5).optional(),
  sqft:           z.number().int().positive().optional(),
  bedrooms:       z.number().int().min(0).optional(),
  bathrooms:      z.number().min(0).optional(),
  floors:         z.number().int().positive().optional(),
  hasGarage:      z.boolean().optional(),
  notes:          z.string().optional(),
  isActive:       z.boolean().optional(),
  billingName:    z.string().optional(),
  billingPhone:   z.string().optional(),
  billingEmail:   z.string().optional(),
  billingAddress: z.string().optional(),
}).partial();

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const companyId = await getPMCompany(session.user.id);
  if (!companyId) return NextResponse.json({ error: "No company" }, { status: 404 });

  const property = await db.pMProperty.findFirst({
    where: { id, companyId },
    include: {
      units: true,
      access: true,
      tenants: { where: { isActive: true }, orderBy: { createdAt: "desc" } },
      bookings: {
        orderBy: { createdAt: "desc" },
        include: { invoice: true },
      },
    },
  });
  if (!property) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ property });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const companyId = await getPMCompany(session.user.id);
  if (!companyId) return NextResponse.json({ error: "No company" }, { status: 404 });

  const existing = await db.pMProperty.findFirst({ where: { id, companyId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const body = await req.json();
    const data = updateSchema.parse(body);
    const property = await db.pMProperty.update({ where: { id }, data });
    return NextResponse.json({ property });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: "Invalid data" }, { status: 400 });
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const companyId = await getPMCompany(session.user.id);
  if (!companyId) return NextResponse.json({ error: "No company" }, { status: 404 });

  const existing = await db.pMProperty.findFirst({ where: { id, companyId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Soft-delete
  await db.pMProperty.update({ where: { id }, data: { isActive: false } });
  return NextResponse.json({ success: true });
}
