import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { z } from "zod";

export const dynamic = "force-dynamic";

async function getCompanyId(userId: string) {
  const member = await db.pMCompanyMember.findFirst({ where: { userId } });
  return member?.companyId ?? null;
}

async function getProperty(id: string, companyId: string) {
  return db.pMProperty.findFirst({ where: { id, companyId } });
}

const tenantSchema = z.object({
  firstName:   z.string().min(1),
  lastName:    z.string().min(1),
  phone:       z.string().min(7),
  email:       z.string().email().optional().or(z.literal("")),
  leaseStart:  z.string().optional(),
  leaseEnd:    z.string().optional(),
  monthlyRent: z.number().nonnegative().optional(),
  depositPaid: z.number().nonnegative().optional(),
  notes:       z.string().optional(),
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const companyId = await getCompanyId(session.user.id);
  if (!companyId) return NextResponse.json({ error: "No company" }, { status: 404 });
  const property = await getProperty(id, companyId);
  if (!property) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const tenants = await db.pMTenant.findMany({
    where: { propertyId: id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ tenants });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const companyId = await getCompanyId(session.user.id);
  if (!companyId) return NextResponse.json({ error: "No company" }, { status: 404 });
  const property = await getProperty(id, companyId);
  if (!property) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const body = await req.json();
    const data = tenantSchema.parse(body);
    const tenant = await db.pMTenant.create({
      data: {
        propertyId: id,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        email: data.email || null,
        leaseStart: data.leaseStart ? new Date(data.leaseStart) : null,
        leaseEnd: data.leaseEnd ? new Date(data.leaseEnd) : null,
        monthlyRent: data.monthlyRent ?? null,
        depositPaid: data.depositPaid ?? null,
        notes: data.notes || null,
      },
    });
    return NextResponse.json({ tenant }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: "Invalid data", issues: err.issues }, { status: 400 });
    return NextResponse.json({ error: "Failed to create tenant" }, { status: 500 });
  }
}
