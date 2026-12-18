import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const companies = await db.pMCompany.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true, companyName: true, accountNumber: true,
      email: true, phone: true, city: true, state: true, createdAt: true,
      _count: { select: { properties: true } },
      mktProspect: {
        select: {
          id: true, status: true, leadScore: true, totalRevenue: true,
          createdAt: true,
          _count: { select: { enrollments: true, clickEvents: true } },
        },
      },
    },
  });

  const agencies = companies.map(c => ({
    id: c.id,
    companyName: c.companyName,
    accountNumber: c.accountNumber,
    email: c.email ?? undefined,
    phone: c.phone ?? undefined,
    city: c.city ?? undefined,
    state: c.state ?? undefined,
    createdAt: c.createdAt.toISOString(),
    propertyCount: c._count.properties,
    mktProspect: c.mktProspect
      ? {
          id: c.mktProspect.id,
          status: c.mktProspect.status,
          leadScore: c.mktProspect.leadScore,
          totalRevenue: c.mktProspect.totalRevenue,
          sequenceCount: c.mktProspect._count.enrollments,
          clickCount: c.mktProspect._count.clickEvents,
          firstEmailSent: c.mktProspect.createdAt?.toISOString(),
        }
      : null,
  }));

  return NextResponse.json({ agencies });
}
