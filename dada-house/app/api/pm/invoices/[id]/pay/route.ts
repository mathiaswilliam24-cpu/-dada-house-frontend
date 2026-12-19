import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function getStripe() {
  const Stripe = require("stripe");
  return new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-04-10" });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const member = await db.pMCompanyMember.findFirst({
    where: { userId: session.user.id },
    select: { companyId: true },
  });
  if (!member) return NextResponse.json({ error: "Not a PM member" }, { status: 403 });

  const invoice = await db.pMInvoice.findFirst({
    where: { id, companyId: member.companyId, status: { not: "PAID" } },
    include: { booking: true },
  });
  if (!invoice) return NextResponse.json({ error: "Invoice not found or already paid" }, { status: 404 });

  const stripe = getStripe();
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? "https://dada-house.com";

  const checkoutSession = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: { name: `Invoice ${invoice.invoiceNumber}` },
          unit_amount: Math.round(invoice.balanceDue * 100),
        },
        quantity: 1,
      },
    ],
    metadata: { invoiceId: invoice.id, companyId: member.companyId, bookingId: invoice.bookingId },
    success_url: `${baseUrl}/pm-portal/invoices/${id}?paid=1`,
    cancel_url: `${baseUrl}/pm-portal/invoices/${id}`,
  });

  // Update invoice to PROCESSING + store intent
  await db.pMInvoice.update({
    where: { id },
    data: { status: "PROCESSING" },
  });

  return NextResponse.json({ url: checkoutSession.url });
}
