/**
 * POST /api/pay/[token]/wallet
 *
 * Public endpoint — the payment token is itself the proof of identity.
 * Applies wallet credit to the invoice without requiring the customer
 * to sign in or enter their email.
 *
 * Body: { amount: number }
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { loadBill } from "@/lib/bill-amounts";

export const dynamic = "force-dynamic";

const last10 = (p: string | null | undefined) => (p ?? "").replace(/\D/g, "").slice(-10);
const round2 = (n: number) => Math.round(n * 100) / 100;
const MIN_CARD_CHARGE = 0.5;

async function resolveToken(token: string) {
  const estimate = await db.estimate.findUnique({
    where: { paymentToken: token },
    select: { id: true, estimateNumber: true, clientEmail: true, clientPhone: true, paidAt: true, isInvoice: true, appointmentId: true },
  });
  if (estimate?.isInvoice) {
    return { kind: "estimate" as const, id: estimate.id, number: estimate.estimateNumber, paid: !!estimate.paidAt, email: estimate.clientEmail ?? "", phone: estimate.clientPhone ?? "", directCustomerId: null as string | null, appointmentId: estimate.appointmentId };
  }
  const invoice = await db.invoice.findUnique({
    where: { paymentToken: token },
    include: { appointment: { select: { id: true, email: true, phone: true, appointmentNumber: true, customerId: true } } },
  });
  if (invoice) {
    return { kind: "invoice" as const, id: invoice.id, number: invoice.appointment.appointmentNumber ?? `INV${invoice.id.slice(-6).toUpperCase()}`, paid: !!invoice.paidAt, email: invoice.appointment.email ?? "", phone: invoice.appointment.phone ?? "", directCustomerId: invoice.appointment.customerId, appointmentId: invoice.appointment.id };
  }
  return null;
}

async function findCustomer(inv: NonNullable<Awaited<ReturnType<typeof resolveToken>>>) {
  if (inv.directCustomerId) {
    const c = await db.customer.findUnique({ where: { id: inv.directCustomerId }, select: { id: true } });
    if (c) return c.id;
  }
  if (inv.kind === "estimate" && inv.appointmentId) {
    const appt = await db.appointment.findUnique({ where: { id: inv.appointmentId }, select: { customerId: true } });
    if (appt?.customerId) return appt.customerId;
  }
  if (inv.email) {
    const c = await db.customer.findFirst({ where: { email: { equals: inv.email, mode: "insensitive" } }, select: { id: true } });
    if (c) return c.id;
  }
  const ph = last10(inv.phone);
  if (ph.length === 10) {
    const c = await db.customer.findFirst({ where: { phone: { endsWith: ph } }, select: { id: true } });
    if (c) return c.id;
  }
  return null;
}

const bodySchema = z.object({ amount: z.number().positive() });

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const inv = await resolveToken(token);
  if (!inv) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  if (inv.paid) return NextResponse.json({ error: "Invoice is already paid" }, { status: 400 });

  const customerId = await findCustomer(inv);
  if (!customerId) return NextResponse.json({ error: "No DADA HOUSE account found for this invoice." }, { status: 404 });

  const bill = await loadBill(inv.kind, inv.id);
  if (!bill || bill.paid || bill.due <= 0) {
    return NextResponse.json({ error: "Nothing left to pay on this invoice." }, { status: 400 });
  }

  const { amount } = parsed.data;
  if (amount > bill.due + 0.001) {
    return NextResponse.json({ error: `Amount ($${amount.toFixed(2)}) exceeds remaining balance ($${bill.due.toFixed(2)})` }, { status: 400 });
  }

  const remaining = round2(bill.due - amount);
  if (remaining > 0 && remaining < MIN_CARD_CHARGE) {
    return NextResponse.json({
      error: `Applying $${amount.toFixed(2)} would leave $${remaining.toFixed(2)} — must be $0.00 or at least $0.50 for card payment.`,
    }, { status: 400 });
  }

  try {
    const result = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`wallet:${customerId}`}))`;

      const wallet = await tx.customerWallet.findUnique({ where: { customerId } });
      if (!wallet || wallet.availableCredit < amount - 0.001) {
        throw new Error(`Insufficient wallet credit (available: $${wallet?.availableCredit.toFixed(2) ?? "0.00"})`);
      }

      const newBalance = round2(wallet.availableCredit - amount);

      await tx.customerWallet.update({
        where: { customerId },
        data: { availableCredit: { decrement: amount }, totalUsed: { increment: amount } },
      });

      const txRecord = await tx.customerCreditTransaction.create({
        data: {
          walletId: wallet.id,
          type: "CREDIT_APPLIED",
          amount,
          balanceBefore: wallet.availableCredit,
          balanceAfter: newBalance,
          description: `Applied to invoice #${bill.number} via payment page`,
          reference: `${bill.kind}:${bill.id}`,
        },
      });

      await tx.creditApplication.create({
        data: {
          customerId,
          walletId: wallet.id,
          invoiceRef: `${bill.kind}:${bill.id}`,
          amount,
          notes: "Self-applied on payment page",
        },
      });

      if (bill.kind === "estimate") {
        await tx.estimate.update({ where: { id: bill.id }, data: { walletCredit: { increment: amount } } });
      } else {
        await tx.invoice.update({ where: { id: bill.id }, data: { walletCredit: { increment: amount } } });
      }

      await tx.financialAuditLog.create({
        data: {
          entity: "CREDIT_APPLICATION",
          entityId: txRecord.id,
          action: "CREDIT_APPLIED_TO_INVOICE",
          description: `Customer applied $${amount.toFixed(2)} wallet credit to invoice #${bill.number} via payment page`,
          metadata: { billKind: bill.kind, billId: bill.id, billNumber: bill.number, amount, remaining, newWalletBalance: newBalance },
        },
      });

      return { discount: amount, remaining: Math.max(0, remaining), paidInFull: remaining <= 0, newWalletBalance: newBalance };
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not apply credit" }, { status: 400 });
  }
}
