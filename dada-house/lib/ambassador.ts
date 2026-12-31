import { db } from "@/lib/db";

export const VALIDATION_DAYS = 14; // commissions auto-approve after 14 days

/** Generate a unique referral code from a name. */
export async function generateReferralCode(firstName: string, lastName?: string): Promise<string> {
  const base = `${firstName}${lastName ? lastName[0] : ""}`.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const year = new Date().getFullYear();
  let code = `${base}${year}`;
  let attempt = 0;
  while (await db.referralLink.findUnique({ where: { code } })) {
    attempt++;
    code = `${base}${year}${attempt}`;
  }
  return code;
}

/** Compute the effective commission rate for an ambassador (campaign rate overrides individual). */
export function effectiveRate(ambassadorRate: number, campaignRate?: number | null): number {
  return campaignRate ?? ambassadorRate;
}

/**
 * Calculate the eligible payment amount for commission.
 * Promotional credits used do NOT generate commission.
 * Financial wallet credits from real prior payments DO generate commission
 * (they were already paid once — but we don't double-count: the commission was
 * earned on the original payment, not when the credit is applied).
 * So eligible = actualCash + card/ACH — no promo credit deduction needed here
 * because promoCredit comes from DADA HOUSE's own marketing budget, not from
 * a customer payment.
 */
export function calculateEligibleAmount(params: {
  invoiceAmount: number;
  promoCreditsApplied: number;  // from ReferralCampaign / PointsCampaign
  walletCreditsApplied: number; // from prior real payments — no double commission
  loyaltyPointsApplied: number; // cash value of redeemed points
  actualPayment: number;        // what the customer actually paid in cash/card
}): number {
  // Commission only on cash/card actually received in this transaction.
  // Promo credits = $0. Loyalty points earned from past real payments = treated
  // as a discount from the company's perspective, not a "real" new payment.
  return Math.max(0, params.actualPayment);
}

/**
 * Record a commission for a confirmed payment.
 * Idempotent: safe to call multiple times with the same key.
 */
export async function recordCommission(params: {
  ambassadorId: string;
  customerId?: string;
  paymentType: "invoice" | "estimate" | "job_payment";
  paymentId: string;
  eligibleAmount: number;
  commissionRate: number;
}): Promise<void> {
  const { ambassadorId, customerId, paymentType, paymentId, eligibleAmount, commissionRate } = params;
  if (eligibleAmount <= 0) return;

  const idempotencyKey = `${paymentType}:${paymentId}:${ambassadorId}`;
  const commissionAmount = parseFloat(((eligibleAmount * commissionRate) / 100).toFixed(2));
  if (commissionAmount <= 0) return;

  const validationDeadline = new Date(Date.now() + VALIDATION_DAYS * 24 * 60 * 60 * 1000);

  // Upsert-safe: skip if already exists
  const existing = await db.ambassadorCommission.findUnique({ where: { idempotencyKey } });
  if (existing) return;

  await db.$transaction(async (tx) => {
    const commission = await tx.ambassadorCommission.create({
      data: {
        ambassadorId, customerId, paymentType, paymentId,
        eligibleAmount, commissionRate, commissionAmount,
        status: "PENDING",
        idempotencyKey,
        validationDeadline,
      },
    });

    // Update ambassador pending balance
    await tx.ambassador.update({
      where: { id: ambassadorId },
      data: {
        pendingBalance: { increment: commissionAmount },
        totalEarned: { increment: commissionAmount },
      },
    });

    // Append to ledger
    const ambassador = await tx.ambassador.findUnique({
      where: { id: ambassadorId },
      select: { pendingBalance: true },
    });
    await tx.ambassadorLedger.create({
      data: {
        ambassadorId,
        type: "COMMISSION_EARNED",
        amount: commissionAmount,
        reference: `Commission on ${paymentType} ${paymentId}`,
        commissionId: commission.id,
        balance: ambassador?.pendingBalance ?? commissionAmount,
      },
    });

    // Notify ambassador
    await tx.ambassadorNotification.create({
      data: {
        ambassadorId,
        type: "commission_earned",
        title: "New commission earned!",
        body: `A referred customer completed a $${eligibleAmount.toFixed(2)} payment. You earned $${commissionAmount.toFixed(2)} at ${commissionRate}%.`,
      },
    });
  });

  // Send SMS + email notification (non-fatal)
  try {
    const ambassador = await db.ambassador.findUnique({ where: { id: ambassadorId }, select: { phone: true, email: true, firstName: true, pendingBalance: true } });
    if (ambassador) {
      if (ambassador.phone) {
        const { sendSMS } = await import("@/lib/twilio");
        await sendSMS(ambassador.phone,
          `🎉 DADA HOUSE: Hi ${ambassador.firstName}! A referred customer paid $${eligibleAmount.toFixed(2)}. You earned $${commissionAmount.toFixed(2)} commission. Check your Ambassador Portal.`
        ).catch(() => {});
      }
      if (ambassador.email) {
        const { resend, FROM_EMAIL } = await import("@/lib/resend");
        const { commissionEarnedHtml, getPortalUrl } = await import("@/lib/ambassador-emails");
        await resend.emails.send({
          from: FROM_EMAIL,
          to: ambassador.email,
          subject: `🎉 You earned $${commissionAmount.toFixed(2)} — DADA HOUSE Commission`,
          html: commissionEarnedHtml({
            firstName: ambassador.firstName,
            commissionAmount,
            eligibleAmount,
            commissionRate,
            paymentType,
            pendingBalance: ambassador.pendingBalance,
            validationDays: VALIDATION_DAYS,
            portalUrl: getPortalUrl(),
          }),
        }).catch(() => {});
      }
    }
  } catch { /* non-fatal */ }
}

/**
 * Look up the customer by phone/email, then trigger a commission if attributed.
 * Safe to call in `after()` — all errors are swallowed.
 */
export async function triggerAmbassadorCommission(params: {
  clientPhone?: string | null;
  clientEmail?: string | null;
  paymentType: "invoice" | "estimate";
  paymentId: string;
  actualAmount: number;
}): Promise<void> {
  if (!params.actualAmount || params.actualAmount <= 0) return;

  let customer: { id: string } | null = null;
  if (params.clientPhone) {
    customer = await db.customer.findFirst({ where: { phone: params.clientPhone }, select: { id: true } });
  }
  if (!customer && params.clientEmail) {
    customer = await db.customer.findFirst({ where: { email: params.clientEmail }, select: { id: true } });
  }
  if (!customer) return;

  const ambassador = await getCustomerAmbassador(customer.id);
  if (!ambassador) return;

  const rate = effectiveRate(ambassador.commissionRate, ambassador.campaignRate);
  await recordCommission({
    ambassadorId: ambassador.id,
    customerId: customer.id,
    paymentType: params.paymentType,
    paymentId: params.paymentId,
    eligibleAmount: params.actualAmount,
    commissionRate: rate,
  });
}

/** Find the ambassador attributed to a customer (if any). */
export async function getCustomerAmbassador(customerId: string): Promise<{ id: string; commissionRate: number; campaignRate?: number | null } | null> {
  const attribution = await db.referralAttribution.findUnique({
    where: { customerId },
    include: {
      ambassador: { select: { id: true, commissionRate: true, status: true } },
      campaign: { select: { defaultCommissionRate: true } },
    },
  });

  if (!attribution?.ambassador || attribution.ambassador.status !== "ACTIVE") return null;
  if (attribution.attributionExpiresAt && new Date() > attribution.attributionExpiresAt) return null;

  return {
    id: attribution.ambassador.id,
    commissionRate: attribution.ambassador.commissionRate,
    campaignRate: attribution.campaign?.defaultCommissionRate,
  };
}
