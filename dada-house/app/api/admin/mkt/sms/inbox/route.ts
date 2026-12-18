import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { sendSMS, TWILIO_FROM } from "@/lib/twilio";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const unreadOnly = searchParams.get("unread") === "true";

  const messages = await db.smsInboxMessage.findMany({
    where: unreadOnly ? { isRead: false } : undefined,
    include: { company: { select: { id: true, name: true, city: true } } },
    orderBy: { receivedAt: "desc" },
    take: 100,
  });

  const unreadCount = await db.smsInboxMessage.count({ where: { isRead: false } });

  return NextResponse.json({ messages, unreadCount });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { action, id, replyBody } = await req.json();

  if (action === "reply") {
    if (!id || !replyBody) return NextResponse.json({ error: "id and replyBody required" }, { status: 400 });

    const msg = await db.smsInboxMessage.findUnique({ where: { id } });
    if (!msg) return NextResponse.json({ error: "Message not found" }, { status: 404 });

    const result = await sendSMS(msg.from, replyBody);
    await db.smsInboxMessage.update({
      where: { id },
      data: {
        replyBody,
        repliedAt: new Date(),
        replyTwilioSid: result?.sid ?? null,
        isRead: true,
        readAt: new Date(),
      },
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "mark_read") {
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await db.smsInboxMessage.update({ where: { id }, data: { isRead: true, readAt: new Date() } });
    return NextResponse.json({ ok: true });
  }

  if (action === "mark_all_read") {
    await db.smsInboxMessage.updateMany({ where: { isRead: false }, data: { isRead: true, readAt: new Date() } });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { ids, action } = await req.json();
  if (action === "read" && Array.isArray(ids) && ids.length > 0) {
    await db.smsInboxMessage.updateMany({
      where: { id: { in: ids } },
      data: { isRead: true, readAt: new Date() },
    });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
