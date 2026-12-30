import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";
import { getLinkedCustomer } from "@/lib/portal-access";
import { loadBill } from "@/lib/bill-amounts";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const applySchema = z.object({
  kind: z.enum(["estimate", "invoice"]),
  id: z.string().min(1),
  amount: z.number().positive(),
});

const MIN_CARD_CHARGE = 0.5;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** GET — return the customer's current wallet balance */
export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth instanceof NextResponse) return auth;

  const customer = await getLinkedCustomer(auth.id);
  if (!customer) return NextResponse.json({ availableCredit: 0, pendingCredit: 0 });

  const wallet = await db.customerWallet.findUnique({
    where: { customerId: customer.id },
    select: { availableCredit: true, pendingCredit: true, reservedCredit: true, totalReceived: true },
  });

  return NextResponse.json({
    availableCredit: wallet?.availableCredit ?? 0,
    pendingCredit: wallet?.pendingCredit ?? 0,
    reservedCredit: wallet?.reservedCredit ?? 0,
    totalReceived: wallet?.totalReceived ?? 0,
  });
}

/** POST — apply wallet credit to an unpaid bill */
export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth instanceof NextResponse) return auth;

  const parsed = applySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const customer = await getLinkedCustomer(auth.id);
  if (!customer) {
    return NextResponse.json({ error: "Your account is not linked to your DADA HOUSE records yet. Call (844) 928-0875." }, { status: 400 });
  }

  const bill = await loadBill(parsed.data.kind, parsed.data.id);
  const last10 = (p: string | null | undefined) => (p ?? "").replace(/\D/g, "").slice(-10);
  const isMine = !!bill && (
    bill.customerId === customer.id ||
    (!!bill.clientPhone && last10(bill.clientPhone) === last10(customer.phone)) ||
    (!!auth.email && !!bill.clientEmail && bill.clientEmail.toLowerCase() === auth.email.toLowerCase())
  );
  if (!bill || !isMine) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  if (bill.paid || bill.due <= 0) return NextResponse.json({ error: "This invoice is already paid." }, { status: 400 });

  const { amount } = parsed.data;
  if (amount > bill.due + 0.001) {
    return NextResponse.json({ error: `Amount ($${amount}) exceeds remaining balance ($${bill.due})` }, { status: 400 });
  }

  // After applying wallet credit, the remaining must be $0 or at least $0.50 (Stripe minimum)
  const remaining = round2(bill.due - amount);
  if (remaining > 0 && remaining < MIN_CARD_CHARGE) {
    return NextResponse.json({
      error: `Applying $${amount} would leave $${remaining} unpaid — must be $0.00 (fully covered) or at least $0.50 for card payment.`,
    }, { status: 400 });
  }

  try {
    const result = await db.$transaction(async (tx) => {
      // Advisory lock to prevent double application
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`wallet:${customer.id}`}))`;

      const wallet = await tx.customerWallet.findUnique({ where: { customerId: customer.id } });
      if (!wallet || wallet.availableCredit < amount - 0.001) {
        throw new Error(`Insufficient wallet credit (available: $${wallet?.availableCredit.toFixed(2) ?? "0.00"})`);
      }

      const newBalance = round2(wallet.availableCredit - amount);
      await tx.customerWallet.update({
        where: { customerId: customer.id },
        data: {
          availableCredit: { decrement: amount },
          totalUsed: { increment: amount },
        },
      });

      const txRecord = await tx.customerCreditTransaction.create({
        data: {
          walletId: wallet.id,
          type: "CREDIT_APPLIED",
          amount,
          balanceBefore: wallet.availableCredit,
          balanceAfter: newBalance,
          description: `Applied to ${bill.kind === "estimate" ? "tech invoice" : "appointment invoice"} #${bill.number}`,
          reference: `${bill.kind}:${bill.id}`,
        },
      });

      await tx.creditApplication.create({
        data: {
          customerId: customer.id,
          walletId: wallet.id,
          invoiceRef: `${bill.kind}:${bill.id}`,
          amount,
          appliedByName: auth.email ?? "Customer (self-service)",
          notes: `Self-applied by customer via dashboard`,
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
          description: `Customer applied $${amount.toFixed(2)} wallet credit to invoice #${bill.number}`,
          userId: auth.id,
          userName: auth.email ?? undefined,
          metadata: {
            billKind: bill.kind, billId: bill.id, billNumber: bill.number,
            amount, remaining, newWalletBalance: newBalance,
          },
        },
      });

      return {
        discount: amount,
        remaining: Math.max(0, remaining),
        paidInFull: remaining <= 0,
        newWalletBalance: newBalance,
      };
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not apply credit" }, { status: 400 });
  }
}
