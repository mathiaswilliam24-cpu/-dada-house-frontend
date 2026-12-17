import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendPMPaymentConfirmed } from "@/lib/pm-emails";

export const dynamic = "force-dynamic";

function getStripe() {
  const Stripe = require("stripe");
  return new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-04-10" });
}

export async function POST(req: NextRequest) {
  const sig = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_PM_WEBHOOK_SECRET;
  if (!sig || !webhookSecret) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  const body = await req.text();
  const stripe = getStripe();

  let event: { type: string; data: { object: Record<string, unknown> } };
  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const checkoutSession = event.data.object as {
      metadata?: { invoiceId?: string; companyId?: string; bookingId?: string };
      payment_intent?: string;
      amount_total?: number;
    };
    const { invoiceId, companyId, bookingId } = checkoutSession.metadata ?? {};
    if (!invoiceId) return NextResponse.json({ received: true });

    const amountPaid = (checkoutSession.amount_total ?? 0) / 100;

    let paidInvoiceNumber = "";

    await db.$transaction(async tx => {
      const invoice = await tx.pMInvoice.update({
        where: { id: invoiceId },
        data: { status: "PAID", amountPaid, balanceDue: 0, paidAt: new Date() },
      });
      paidInvoiceNumber = invoice.invoiceNumber;

      await tx.pMPayment.create({
        data: {
          companyId: companyId!,
          bookingId: bookingId ?? undefined,
          invoiceId,
          amount: amountPaid,
          currency: "usd",
          status: "PAID",
          stripePaymentIntentId: checkoutSession.payment_intent as string,
          method: "CARD",
        },
      });

      if (bookingId) {
        await tx.pMBooking.update({ where: { id: bookingId }, data: { status: "COMPLETED" } });
        await tx.pMBookingStatusHistory.create({
          data: {
            bookingId,
            status: "COMPLETED",
            note: `Payment received — Invoice ${invoice.invoiceNumber}`,
            changedBy: "stripe-webhook",
            changedAt: new Date(),
          },
        });
      }

      if (companyId) {
        await tx.pMNotification.create({
          data: {
            companyId,
            bookingId: bookingId ?? undefined,
            type: "PAYMENT_RECEIVED",
            subject: "Payment Confirmed",
            body: `Your payment of $${amountPaid.toFixed(2)} has been received. Invoice ${invoice.invoiceNumber} is now paid.`,
            channel: "IN_APP",
            sentAt: new Date(),
          },
        });
      }
    });

    // Send email + SMS after transaction (non-blocking)
    if (companyId) {
      db.pMCompany.findUnique({
        where: { id: companyId },
        select: { email: true, companyName: true, phone: true },
      }).then(company => {
        if (company) {
          sendPMPaymentConfirmed({
            to: company.email,
            companyName: company.companyName,
            phone: company.phone ?? undefined,
            invoiceNumber: paidInvoiceNumber,
            amount: amountPaid,
          }).catch(console.error);
        }
      }).catch(console.error);
    }
  }

  return NextResponse.json({ received: true });
}
