import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// GET /api/mkt/unsubscribe?email=x&token=y  → show confirmation page (redirect)
// POST /api/mkt/unsubscribe  { email, token } → process unsubscribe
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get("email") ?? "";
  const token = searchParams.get("token") ?? "";

  // Redirect to the unsubscribe confirmation page (public)
  const url = `/mkt/unsubscribe?email=${encodeURIComponent(email)}&token=${encodeURIComponent(token)}`;
  return NextResponse.redirect(new URL(url, req.url));
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email: string = (body.email ?? "").toLowerCase().trim();
  if (!email) return NextResponse.json({ error: "email required" }, { status: 400 });

  // 1. Add to suppression list (idempotent)
  await db.mktSuppression.upsert({
    where: { email },
    update: { reason: "UNSUBSCRIBED" },
    create: { email, reason: "UNSUBSCRIBED" },
  });

  // 2. Update all contacts with this email
  await db.mktContact.updateMany({
    where: { email },
    data: { emailStatus: "UNSUBSCRIBED" },
  });

  // 3. Cancel any pending queue items for this email
  await db.mktEmailQueue.updateMany({
    where: { recipientEmail: email, status: "PENDING" },
    data: { status: "CANCELLED" },
  });

  // 4. Update company status if primary contact email
  const contact = await db.mktContact.findFirst({
    where: { email, isPrimary: true },
    select: { companyId: true },
  });
  if (contact?.companyId) {
    await db.mktCompany.update({
      where: { id: contact.companyId },
      data: { status: "UNSUBSCRIBED" },
    });
  }

  return NextResponse.json({ ok: true, message: `${email} has been unsubscribed from all marketing emails.` });
}
