import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "50");
  const q = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "";
  const city = searchParams.get("city") ?? "";
  const minScore = searchParams.get("minScore") ? parseInt(searchParams.get("minScore")!) : undefined;

  const where: Record<string, unknown> = {};
  if (q) where.OR = [
    { name: { contains: q, mode: "insensitive" } },
    { city: { contains: q, mode: "insensitive" } },
    { contacts: { some: { email: { contains: q, mode: "insensitive" } } } },
  ];
  if (status) where.status = status;
  if (city) where.city = { contains: city, mode: "insensitive" };
  if (minScore !== undefined) where.leadScore = { gte: minScore };

  const [companies, total] = await Promise.all([
    db.mktCompany.findMany({
      where,
      orderBy: [{ leadScore: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      include: {
        contacts: { where: { isPrimary: true }, take: 1 },
        _count: { select: { conversions: true, clickEvents: true } },
      },
    }),
    db.mktCompany.count({ where }),
  ]);

  return NextResponse.json({ companies, total, page, limit });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const company = await db.mktCompany.create({
    data: {
      name: body.name,
      city: body.city,
      state: body.state,
      website: body.website,
      source: "MANUAL",
      notes: body.notes,
    },
  });

  if (body.email || body.phone) {
    await db.mktContact.create({
      data: {
        companyId: company.id,
        firstName: body.firstName,
        lastName: body.lastName,
        email: body.email ? body.email.toLowerCase().trim() : null,
        phone: body.phone ? body.phone.trim() : null,
        isPrimary: true,
        emailStatus: body.email ? "VALID" : "UNKNOWN",
      },
    });
  }

  return NextResponse.json({ company }, { status: 201 });
}
