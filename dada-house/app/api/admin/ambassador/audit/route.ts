import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const logs = await db.ambassadorAuditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
    include: { ambassador: { select: { firstName: true, lastName: true } } },
  });

  return NextResponse.json({ logs });
}
