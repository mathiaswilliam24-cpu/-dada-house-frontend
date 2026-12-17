import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

async function getCompanyId(userId: string) {
  const member = await db.pMCompanyMember.findFirst({
    where: { userId },
    select: { companyId: true },
  });
  return member?.companyId ?? null;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session.user.id);
  if (!companyId) return NextResponse.json({ error: "No company" }, { status: 403 });

  const notifications = await db.pMNotification.findMany({
    where: { companyId, channel: "IN_APP" },
    orderBy: { sentAt: "desc" },
    take: 50,
  });

  const mapped = notifications.map((n) => ({
    id: n.id,
    title: n.subject ?? n.type,
    message: n.body ?? "",
    type: n.type,
    isRead: !!n.readAt,
    createdAt: n.sentAt,
  }));

  return NextResponse.json({ notifications: mapped });
}

export async function PATCH() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session.user.id);
  if (!companyId) return NextResponse.json({ error: "No company" }, { status: 403 });

  await db.pMNotification.updateMany({
    where: { companyId, channel: "IN_APP", readAt: null },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
