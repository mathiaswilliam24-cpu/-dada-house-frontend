import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

async function getCompany(userId: string) {
  const member = await db.pMCompanyMember.findFirst({
    where: { userId },
    include: { company: true },
  });
  return member?.company ?? null;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const company = await getCompany(session.user.id);
  if (!company) return NextResponse.json({ error: "No company found" }, { status: 404 });

  return NextResponse.json({
    company: {
      companyName: company.companyName,
      phone: company.phone ?? "",
      email: company.email,
      website: company.website ?? "",
      address: company.address ?? "",
      city: company.city ?? "",
      state: company.state ?? "",
      zipCode: company.zipCode ?? "",
    },
  });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const company = await getCompany(session.user.id);
  if (!company) return NextResponse.json({ error: "No company found" }, { status: 404 });

  const member = await db.pMCompanyMember.findFirst({
    where: { userId: session.user.id },
  });
  if (!member || !["OWNER", "MANAGER"].includes(member.role)) {
    return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
  }

  const body = await req.json();
  const { companyName, phone, website, address, city, state, zipCode } = body;

  const updated = await db.pMCompany.update({
    where: { id: company.id },
    data: { companyName, phone, website, address, city, state, zipCode },
  });

  await db.pMAuditLog.create({
    data: {
      companyId: company.id,
      userId: session.user.id,
      action: "SETTINGS_UPDATED",
      resource: "COMPANY",
      resourceId: company.id,
    },
  });

  return NextResponse.json({ company: updated });
}
