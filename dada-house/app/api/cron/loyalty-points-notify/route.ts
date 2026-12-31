import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendOutboundSms } from "@/lib/messaging";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}` && process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();

  // Find invoices whose notify window has passed and notification not yet sent
  const invoices = await db.invoice.findMany({
    where: {
      pointsNotifyAt: { lte: now },
      pointsNotificationSent: false,
      status: "PAID",
    },
    select: {
      id: true,
      appointment: {
        select: {
          userId: true,
          phone: true,
          name: true,
        },
      },
    },
    take: 50,
  });

  let sent = 0;
  let skipped = 0;

  for (const invoice of invoices) {
    try {
      const userId = invoice.appointment.userId;
      const apptPhone = invoice.appointment.phone;
      const apptName = invoice.appointment.name;

      // Find the Customer loyalty account
      let customer = null;
      if (userId) {
        const user = await db.user.findUnique({
          where: { id: userId },
          select: { name: true, email: true, phone: true },
        });
        if (user) {
          customer = user.email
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
        }
      }
      if (!customer && apptPhone) {
        customer = await db.customer.findFirst({
          where: { phone: { endsWith: apptPhone.replace(/\D/g, "").slice(-10) } },
          include: { loyaltyAccount: true },
        });
      }

      const account = customer?.loyaltyAccount;
      const phone = customer?.phone ?? apptPhone;

      if (!account || !phone || phone.startsWith("+1_prospect_")) {
        // No loyalty account or no phone — mark as sent to avoid retrying
        await db.invoice.update({
          where: { id: invoice.id },
          data: { pointsNotificationSent: true },
        });
        skipped++;
        continue;
      }

      const firstName =
        customer?.firstName ||
        apptName?.split(" ")[0] ||
        "there";
      const pts = account.balance.toLocaleString();

      const message =
        `Hi ${firstName}! Your payment was received. 🎉 ` +
        `You now have ${pts} DADA HOUSE Reward Points. ` +
        `Use them to lower your next invoice — just ask when you book! ` +
        `(844) 928-0875`;

      await sendOutboundSms(phone, message);

      await db.invoice.update({
        where: { id: invoice.id },
        data: { pointsNotificationSent: true },
      });

      sent++;
    } catch {
      // Log and continue — don't block the whole batch
      skipped++;
    }
  }

  return NextResponse.json({ processed: invoices.length, sent, skipped });
}
