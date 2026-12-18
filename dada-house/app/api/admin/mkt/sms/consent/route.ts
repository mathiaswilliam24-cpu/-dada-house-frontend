import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = 50;
  const skip = (page - 1) * limit;
  const status = searchParams.get("status");

  const [records, total] = await Promise.all([
    db.smsConsent.findMany({
      where: status ? { status } : undefined,
      include: { company: { select: { id: true, name: true, city: true } } },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    db.smsConsent.count({ where: status ? { status } : undefined }),
  ]);

  return NextResponse.json({ records, total, page, pages: Math.ceil(total / limit) });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { phone, companyId, status, source, consentText, textVersion, proofUrl } = await req.json();
  if (!phone) return NextResponse.json({ error: "phone required" }, { status: 400 });

  const record = await db.smsConsent.upsert({
    where: { phone },
    update: {
      status: status ?? "GRANTED",
      source: source ?? "ADMIN",
      consentText: consentText ?? null,
      textVersion: textVersion ?? null,
      proofUrl: proofUrl ?? null,
      consentDate: new Date(),
      optOutDate: null,
      optOutKeyword: null,
      ...(companyId ? { companyId } : {}),
    },
    create: {
      phone,
      companyId: companyId ?? null,
      status: status ?? "GRANTED",
      source: source ?? "ADMIN",
      consentText: consentText ?? null,
      textVersion: textVersion ?? null,
      proofUrl: proofUrl ?? null,
      consentDate: new Date(),
    },
  });
  return NextResponse.json({ record }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id, status } = await req.json();
  if (!id || !status) return NextResponse.json({ error: "id and status required" }, { status: 400 });

  const record = await db.smsConsent.update({
    where: { id },
    data: {
      status,
      ...(status === "REVOKED" ? { optOutDate: new Date(), optOutKeyword: "ADMIN" } : {}),
      ...(status === "GRANTED" ? { consentDate: new Date(), optOutDate: null, optOutKeyword: null } : {}),
    },
  });
  return NextResponse.json({ record });
}
