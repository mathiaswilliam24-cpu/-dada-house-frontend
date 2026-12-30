/**
 * GET /api/pay/[token]/perks
 *
 * Public endpoint — the payment token is itself the proof of identity.
 * Returns the loyalty points balance and wallet credit available for the
 * customer linked to this invoice, so the payment page can show them
 * automatically without asking the customer to enter anything.
 */
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { pointsToDollars } from "@/lib/loyalty";

export const dynamic = "force-dynamic";

const last10 = (p: string | null | undefined) => (p ?? "").replace(/\D/g, "").slice(-10);

async function findCustomerForToken(token: string): Promise<string | null> {
  // Try technician / office estimate first
  const estimate = await db.estimate.findUnique({
    where: { paymentToken: token },
    select: { isInvoice: true, clientEmail: true, clientPhone: true, appointmentId: true },
  });

  if (estimate?.isInvoice) {
    // 1. Via linked appointment
    if (estimate.appointmentId) {
      const appt = await db.appointment.findUnique({
        where: { id: estimate.appointmentId },
        select: { customerId: true },
      });
      if (appt?.customerId) return appt.customerId;
    }
    // 2. By email
    if (estimate.clientEmail) {
      const c = await db.customer.findFirst({
        where: { email: { equals: estimate.clientEmail, mode: "insensitive" } },
        select: { id: true },
      });
      if (c) return c.id;
    }
    // 3. By phone
    const ph = last10(estimate.clientPhone);
    if (ph.length === 10) {
      const c = await db.customer.findFirst({ where: { phone: { endsWith: ph } }, select: { id: true } });
      if (c) return c.id;
    }
    return null;
  }

  // Try admin-created invoice
  const invoice = await db.invoice.findUnique({
    where: { paymentToken: token },
    include: { appointment: { select: { customerId: true, email: true, phone: true } } },
  });

  if (invoice) {
    if (invoice.appointment.customerId) return invoice.appointment.customerId;
    if (invoice.appointment.email) {
      const c = await db.customer.findFirst({
        where: { email: { equals: invoice.appointment.email, mode: "insensitive" } },
        select: { id: true },
      });
      if (c) return c.id;
    }
    const ph = last10(invoice.appointment.phone);
    if (ph.length === 10) {
      const c = await db.customer.findFirst({ where: { phone: { endsWith: ph } }, select: { id: true } });
      if (c) return c.id;
    }
  }

  return null;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const customerId = await findCustomerForToken(token);

  if (!customerId) {
    return NextResponse.json({ loyaltyPoints: 0, loyaltyDollarValue: 0, walletCredit: 0 });
  }

  const [account, wallet] = await Promise.all([
    db.loyaltyAccount.findUnique({ where: { customerId }, select: { balance: true } }),
    db.customerWallet.findUnique({ where: { customerId }, select: { availableCredit: true } }),
  ]);

  return NextResponse.json({
    loyaltyPoints: account?.balance ?? 0,
    loyaltyDollarValue: pointsToDollars(account?.balance ?? 0),
    walletCredit: wallet?.availableCredit ?? 0,
  });
}
