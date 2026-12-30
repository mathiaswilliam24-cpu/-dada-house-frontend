import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { redeemPointsOnBill, pointsToDollars, getOrCreateAccount } from "@/lib/loyalty";
import { loadBill } from "@/lib/bill-amounts";

export const dynamic = "force-dynamic";

const last10 = (p: string | null | undefined) => (p ?? "").replace(/\D/g, "").slice(-10);

/** Resolve the invoice behind a payment token and return its identity fields. */
async function resolveToken(token: string) {
  const estimate = await db.estimate.findUnique({
    where: { paymentToken: token },
    select: {
      id: true, estimateNumber: true, clientEmail: true, clientPhone: true,
      paidAt: true, isInvoice: true, appointmentId: true,
    },
  });
  if (estimate?.isInvoice) {
    return {
      kind: "estimate" as const,
      id: estimate.id,
      number: estimate.estimateNumber,
      email: estimate.clientEmail ?? "",
      phone: estimate.clientPhone ?? "",
      paid: !!estimate.paidAt,
      directCustomerId: null as string | null,
      appointmentId: estimate.appointmentId,
    };
  }

  const invoice = await db.invoice.findUnique({
    where: { paymentToken: token },
    include: { appointment: { select: { id: true, email: true, phone: true, appointmentNumber: true, customerId: true } } },
  });
  if (invoice) {
    return {
      kind: "invoice" as const,
      id: invoice.id,
      number: invoice.appointment.appointmentNumber ?? `INV${invoice.id.slice(-6).toUpperCase()}`,
      email: invoice.appointment.email ?? "",
      phone: invoice.appointment.phone ?? "",
      paid: !!invoice.paidAt,
      directCustomerId: invoice.appointment.customerId,
      appointmentId: invoice.appointment.id,
    };
  }
  return null;
}

/** Find the DADA HOUSE Customer record whose identity matches this invoice. */
async function resolveCustomer(inv: NonNullable<Awaited<ReturnType<typeof resolveToken>>>, submittedEmail: string) {
  if (inv.email.toLowerCase() !== submittedEmail.toLowerCase()) return null;

  // Fastest: invoice already carries a customerId
  if (inv.directCustomerId) {
    const c = await db.customer.findUnique({ where: { id: inv.directCustomerId }, select: { id: true } });
    if (c) return c.id;
  }

  // For estimate: look up via its appointment
  if (inv.kind === "estimate" && inv.appointmentId) {
    const appt = await db.appointment.findUnique({ where: { id: inv.appointmentId }, select: { customerId: true } });
    if (appt?.customerId) return appt.customerId;
  }

  // Fallback: search Customer table by email
  const byEmail = await db.customer.findFirst({
    where: { email: { equals: submittedEmail, mode: "insensitive" } },
    select: { id: true },
  });
  if (byEmail) return byEmail.id;

  // Fallback: search by phone last 10 digits
  const phone10 = last10(inv.phone);
  if (phone10.length === 10) {
    const byPhone = await db.customer.findFirst({ where: { phone: { endsWith: phone10 } }, select: { id: true } });
    if (byPhone) return byPhone.id;
  }

  return null;
}

const checkSchema = z.object({ action: z.literal("check"), email: z.string().email() });
const redeemSchema = z.object({ action: z.literal("redeem"), email: z.string().email(), points: z.number().int().positive() });
const bodySchema = z.discriminatedUnion("action", [checkSchema, redeemSchema]);

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const inv = await resolveToken(token);
  if (!inv) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  if (inv.paid) return NextResponse.json({ error: "Invoice is already paid" }, { status: 400 });

  const { email } = parsed.data;
  const customerId = await resolveCustomer(inv, email);
  if (!customerId) {
    return NextResponse.json({ error: "Email doesn't match this invoice. Please enter the email address on file." }, { status: 403 });
  }

  // ── action: check ──────────────────────────────────────────────────────────
  if (parsed.data.action === "check") {
    const account = await getOrCreateAccount(customerId);
    return NextResponse.json({
      balance: account.balance,
      dollarValue: pointsToDollars(account.balance),
    });
  }

  // ── action: redeem ─────────────────────────────────────────────────────────
  const { points } = parsed.data;
  const bill = await loadBill(inv.kind, inv.id);
  if (!bill || bill.paid || bill.due <= 0) {
    return NextResponse.json({ error: "Nothing left to pay on this invoice." }, { status: 400 });
  }

  try {
    const result = await redeemPointsOnBill(customerId, { kind: bill.kind, id: bill.id }, bill.due, points);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not apply points" }, { status: 400 });
  }
}
