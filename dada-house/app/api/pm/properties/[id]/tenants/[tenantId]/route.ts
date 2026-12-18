import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { z } from "zod";

export const dynamic = "force-dynamic";

async function getCompanyId(userId: string) {
  const member = await db.pMCompanyMember.findFirst({ where: { userId } });
  return member?.companyId ?? null;
}

const updateSchema = z.object({
  firstName:   z.string().min(1).optional(),
  lastName:    z.string().min(1).optional(),
  phone:       z.string().min(7).optional(),
  email:       z.string().email().optional().or(z.literal("")),
  leaseStart:  z.string().optional(),
  leaseEnd:    z.string().optional(),
  monthlyRent: z.number().nonnegative().optional(),
  depositPaid: z.number().nonnegative().optional(),
  notes:       z.string().optional(),
  isActive:    z.boolean().optional(),
}).partial();

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; tenantId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id, tenantId } = await params;
  const companyId = await getCompanyId(session.user.id);
  if (!companyId) return NextResponse.json({ error: "No company" }, { status: 404 });

  const property = await db.pMProperty.findFirst({ where: { id, companyId } });
  if (!property) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const data = updateSchema.parse(body);
  const tenant = await db.pMTenant.update({
    where: { id: tenantId, propertyId: id },
    data: {
      ...data,
      leaseStart: data.leaseStart ? new Date(data.leaseStart) : undefined,
      leaseEnd:   data.leaseEnd   ? new Date(data.leaseEnd)   : undefined,
      email: data.email === "" ? null : data.email,
    },
  });
  return NextResponse.json({ tenant });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; tenantId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id, tenantId } = await params;
  const companyId = await getCompanyId(session.user.id);
  if (!companyId) return NextResponse.json({ error: "No company" }, { status: 404 });

  const property = await db.pMProperty.findFirst({ where: { id, companyId } });
  if (!property) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.pMTenant.update({ where: { id: tenantId, propertyId: id }, data: { isActive: false } });
  return NextResponse.json({ success: true });
}
