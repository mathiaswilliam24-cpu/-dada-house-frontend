/**
 * POST /api/pay/[token]/loyalty
 *
 * Public endpoint — the payment token is itself the proof of identity.
 * Applies loyalty points to the invoice without requiring the customer
 * to sign in or enter their email.
 *
 * Body: { points: number }
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { redeemPointsOnBill, pointsToDollars, getOrCreateAccount } from "@/lib/loyalty";
import { loadBill } from "@/lib/bill-amounts";

export const dynamic = "force-dynamic";

const last10 = (p: string | null | undefined) => (p ?? "").replace(/\D/g, "").slice(-10);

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

const bodySchema = z.object({ points: z.number().int().positive() });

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

  try {
    const result = await redeemPointsOnBill(customerId, { kind: bill.kind, id: bill.id }, bill.due, parsed.data.points);
    // Return remaining balance so the page can update the perks display
    const account = await getOrCreateAccount(customerId);
    return NextResponse.json({ ok: true, ...result, remainingPoints: account.balance, remainingDollarValue: pointsToDollars(account.balance) });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not apply points" }, { status: 400 });
  }
}
