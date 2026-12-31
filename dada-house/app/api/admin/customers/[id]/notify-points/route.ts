import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { sendOutboundSms } from "@/lib/messaging";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;

  // id is a User.id — find the linked Customer record
  const user = await db.user.findUnique({
    where: { id },
    select: { name: true, email: true, phone: true },
  });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  // Find Customer by email or phone
  const customer = user.email
    ? await db.customer.findFirst({
        where: { email: { equals: user.email, mode: "insensitive" } },
        include: { loyaltyAccount: true },
      })
    : user.phone
    ? await db.customer.findFirst({
        where: { phone: { endsWith: user.phone.replace(/\D/g, "").slice(-10) } },
        include: { loyaltyAccount: true },
      })
    : null;

  if (!customer) return NextResponse.json({ error: "No loyalty profile found for this customer" }, { status: 404 });

  const account = customer.loyaltyAccount;
  if (!account || account.balance <= 0)
    return NextResponse.json({ error: "Customer has no points to notify about" }, { status: 400 });

  const phone = customer.phone ?? user.phone;
  if (!phone || phone.startsWith("+1_prospect_"))
    return NextResponse.json({ error: "No valid phone number for this customer" }, { status: 400 });

  const firstName = customer.firstName || user.name?.split(" ")[0] || "there";
  const pts = account.balance.toLocaleString();

  const message =
    `Hi ${firstName}! 🌟 You have ${pts} DADA HOUSE Reward Points in your account. ` +
    `Use them to lower your next service invoice — just let us know when you book! ` +
    `TX & NC · (844) 928-0875`;

  await sendOutboundSms(phone, message, { sentById: auth.id });

  return NextResponse.json({ success: true, pointsSent: account.balance });
}
