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

  const [items, total] = await Promise.all([
    db.mktSuppression.findMany({
      orderBy: { suppressedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.mktSuppression.count(),
  ]);

  return NextResponse.json({ items, total });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { email, reason } = await req.json();
  if (!email) return NextResponse.json({ error: "Email required" }, { status: 400 });

  const item = await db.mktSuppression.upsert({
    where: { email: email.toLowerCase().trim() },
    update: { reason, suppressedAt: new Date() },
    create: { email: email.toLowerCase().trim(), reason: reason ?? "ADMIN", source: "ADMIN" },
  });

  // Also update contact status
  await db.mktContact.updateMany({
    where: { email: email.toLowerCase().trim() },
    data: { emailStatus: "UNSUBSCRIBED", suppressedAt: new Date(), suppressReason: reason ?? "ADMIN" },
  });

  return NextResponse.json({ item }, { status: 201 });
}
