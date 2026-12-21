import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const logs = await db.mktAuditLog.findMany({
    where: { action: { in: ["AI_EMAIL_REPLY_SENT", "AI_SMS_REPLY_SENT"] } },
    orderBy: { occurredAt: "desc" },
    take: 200,
    include: {
      company: { select: { id: true, name: true, city: true, leadScore: true } },
    },
  });

  const conversations = logs.map(l => ({
    id: l.id,
    occurredAt: l.occurredAt,
    action: l.action,
    company: l.company,
    details: l.details as { from?: string; subject?: string; replyLength?: number } | null,
  }));

  return NextResponse.json({ conversations });
}
