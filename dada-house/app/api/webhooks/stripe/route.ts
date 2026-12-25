import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import Stripe from "stripe";
import { alertOffice } from "@/lib/voice-agent";
import { syncMaintenanceVisits } from "@/lib/maintenance-visits";
import { getStripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { sendSMS } from "@/lib/twilio";
import { resend, FROM_EMAIL } from "@/lib/resend";
import { normalizePhone } from "@/lib/customers";
import { createShortLink } from "@/lib/short-links";
import { pointsForPaymentIntent, pointsForSubscriptionInvoice } from "@/lib/payment-points";
import { portalInviteUrl } from "@/lib/portal-access";
import { sendOutboundSms, sendTransactionalSms } from "@/lib/messaging";
import { dollarToPoints } from "@/lib/loyalty";

/**
 * After a plan payment: a warm text inviting the customer to create his account (personal link that links
 * it to his records). Only features that exist in the customer account are mentioned. Sent once, and only
 * when the customer has no account yet.
 */
async function sendAccountInviteSMS(contract: { customerId: string; phone: string | null; firstName: string | null; preferredLanguage: string | null }, amountPaid: number | null) {
  const customer = await db.customer.findUnique({ where: { id: contract.customerId }, select: { userId: true, phone: true } });
  if (!customer || customer.userId) return;
  const to = contract.phone ?? customer.phone;
  if (!to) return;
  const link = await createShortLink(portalInviteUrl(contract.customerId)).catch(() => portalInviteUrl(contract.customerId));
  const pts = amountPaid ? dollarToPoints(amountPaid) : 0;
  const name = contract.firstName ? ` ${contract.firstName}` : "";
  const lang = (contract.preferredLanguage ?? "en").slice(0, 2);
  const msg = lang === "fr"
    ? `Bienvenue dans la famille DADA HOUSE${name} ! 💙 Créez votre compte gratuit en 1 minute : ${link}
Vous pourrez y suivre chaque intervention et votre technicien, retrouver tous vos reçus et factures, programmer, déplacer ou annuler vos visites, et utiliser vos points fidélité : chaque $1 payé = 1 point, et 100 points = $1 de réduction sur un prochain service.${pts ? ` Votre paiement d'aujourd'hui vous rapporte ${pts} points !` : ""}`
    : lang === "es"
      ? `¡Bienvenido a la familia DADA HOUSE${name}! 💙 Cree su cuenta gratis en 1 minuto: ${link}
Allí podrá seguir cada trabajo y a su técnico, ver todos sus recibos y facturas, programar, cambiar o cancelar sus visitas y usar sus puntos de recompensa: cada $1 pagado = 1 punto, y 100 puntos = $1 de descuento en su próximo servicio.${pts ? ` ¡Su pago de hoy le da ${pts} puntos!` : ""}`
      : `Welcome to the DADA HOUSE family${name}! 💙 Create your free account in 1 minute: ${link}
In it you can follow every job and your technician, see all your receipts and invoices, schedule, move or cancel your visits, and use your Reward Points: every $1 you pay = 1 point, and 100 points = $1 off a future service.${pts ? ` Today's payment earns you ${pts} points!` : ""}`;
  await sendOutboundSms(to, msg).catch((err) => console.error("Account invite SMS error:", err));
}

const signUrl = (token: string) => `${(process.env.NEXT_PUBLIC_APP_URL || "https://dada-house.com").replace(/\/$/, "")}/contract/${token}`;

export const runtime = "nodejs";

type ConfirmContract = {
  id: string; token: string; membershipNumber: string | null;
  email: string | null; firstName: string | null; lastName: string | null;
  numberOfSystems: number; billingInterval: string | null;
  annualTotal: number | null; monthlyTotal: number | null;
  membershipStartDate: Date | null; renewalDate: Date | null;
  phone: string | null;
};

/** HVAC Maintenance Plan confirmation — still needs signing after payment. */
async function sendConfirmationEmail(contract: ConfirmContract) {
  if (!contract.email) return;
  const isAnnual = (contract.billingInterval ?? "").toLowerCase() === "annual";
  const amount = isAnnual ? contract.annualTotal : contract.monthlyTotal;

  await resend.emails.send({
    from: FROM_EMAIL,
    to: contract.email,
    subject: `Welcome to DADA HOUSE HVAC Maintenance Plan — #${contract.membershipNumber}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff">
        <div style="background:#0A1628;padding:32px 24px;text-align:center">
          <h1 style="color:#F7921A;margin:0;font-size:24px">DADA HOUSE</h1>
          <p style="color:#94a3b8;margin:8px 0 0;font-size:14px">HVAC Maintenance Plan</p>
        </div>
        <div style="padding:32px 24px">
          <h2 style="color:#0A1628;margin:0 0 8px">Welcome to the DADA HOUSE Comfort Family! 🎉</h2>
          <p style="color:#64748b;margin:0 0 24px">Hi ${contract.firstName}, your HVAC Maintenance Plan is now active.</p>
          <div style="background:#F8FAFC;border:1px solid #e2e8f0;border-radius:12px;padding:20px;margin-bottom:24px">
            <table style="width:100%;font-size:14px;color:#334155">
              <tr><td style="padding:4px 0;color:#64748b">Membership Number</td><td style="text-align:right;font-weight:bold;color:#F7921A">${contract.membershipNumber}</td></tr>
              <tr><td style="padding:4px 0;color:#64748b">Systems Covered</td><td style="text-align:right;font-weight:bold">${contract.numberOfSystems}</td></tr>
              <tr><td style="padding:4px 0;color:#64748b">Billing</td><td style="text-align:right;font-weight:bold">${isAnnual ? `$${amount?.toFixed(0)}/year` : `$${amount?.toFixed(2)}/month`}</td></tr>
              ${contract.membershipStartDate ? `<tr><td style="padding:4px 0;color:#64748b">Start Date</td><td style="text-align:right;font-weight:bold">${new Date(contract.membershipStartDate).toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})}</td></tr>` : ""}
            </table>
          </div>
          <div style="background:#FFF7ED;border:2px solid #F7921A;border-radius:12px;padding:18px;margin-bottom:24px;text-align:center">
            <p style="margin:0 0 6px;font-weight:bold;color:#0A1628;font-size:16px">Last step: sign your contract</p>
            <p style="margin:0 0 14px;color:#64748b;font-size:13px">Your contract is ready. You'll receive the signed copy and receipt by email.</p>
            <a href="${signUrl(contract.token)}" style="background:#F7921A;color:#fff;padding:12px 26px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px">Open &amp; sign my contract</a>
          </div>
          <p style="color:#334155;font-size:14px"><strong>What's next?</strong></p>
          <ul style="color:#64748b;font-size:14px;line-height:1.8">
            <li>Our scheduling team will contact you within 24 hours to confirm your first tune-up appointment.</li>
            <li>You'll receive appointment reminders 48 and 24 hours before your visit.</li>
            <li>As a member, call <strong>(844) 928-0875</strong> for priority service anytime.</li>
          </ul>
          <div style="text-align:center;margin-top:28px">
            <a href="https://dada-house.com/dashboard" style="background:#1B3FA8;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px">Access Your Dashboard →</a>
          </div>
        </div>
        <div style="background:#F8FAFC;padding:16px 24px;text-align:center;font-size:12px;color:#94a3b8">
          DADA HOUSE · (844) 928-0875 · Texas &amp; North Carolina<br>
          <a href="mailto:customerservice@dada-house.com" style="color:#94a3b8">customerservice@dada-house.com</a>
        </div>
      </div>
    `,
  }).catch(err => console.error("Confirmation email error:", err));
}

async function sendConfirmationSMS(contract: Pick<ConfirmContract, "token" | "phone" | "membershipNumber" | "firstName" | "numberOfSystems">) {
  if (!contract.phone) return;
  const phone = normalizePhone(contract.phone);
  const link = await createShortLink(signUrl(contract.token)).catch(() => signUrl(contract.token));
  const msg = `Hi ${contract.firstName}! 🏠 Your DADA HOUSE HVAC Maintenance Plan is active (Membership #${contract.membershipNumber}). ${contract.numberOfSystems} system${contract.numberOfSystems !== 1 ? "s" : ""} covered. Last step - sign your contract: ${link} . Call (844) 928-0875 for priority service. Reply STOP to opt out.`;
  await sendTransactionalSms(phone, msg).catch(err => console.error("Confirmation SMS error:", err));
}

/** Home Maintenance Plan (exterior services) — agreement already signed in the wizard. */
async function sendHomePlanConfirmationEmail(contract: ConfirmContract) {
  if (!contract.email) return;
  const amount = contract.annualTotal ?? 0;
  const startDate = contract.membershipStartDate
    ? new Date(contract.membershipStartDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
    : "today";
  const renewDate = contract.renewalDate
    ? new Date(contract.renewalDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
    : "one year from today";

  await resend.emails.send({
    from: FROM_EMAIL,
    to: contract.email,
    subject: `Welcome to DADA HOUSE Home Maintenance Plan — #${contract.membershipNumber}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff">
        <div style="background:#0A1628;padding:32px 24px;text-align:center">
          <h1 style="color:#F7921A;margin:0;font-size:24px">DADA HOUSE</h1>
          <p style="color:#94a3b8;margin:8px 0 0;font-size:14px">Premium Home Maintenance Plan</p>
        </div>
        <div style="padding:32px 24px">
          <h2 style="color:#0A1628;margin:0 0 8px">Welcome to the DADA HOUSE Family, ${contract.firstName}! 🎉</h2>
          <p style="color:#64748b;margin:0 0 24px">Your Annual Home Maintenance Plan is now <strong style="color:#059669">active</strong>. Here's your membership summary.</p>

          <div style="background:#F8FAFC;border:1px solid #e2e8f0;border-radius:12px;padding:20px;margin-bottom:24px">
            <table style="width:100%;font-size:14px;color:#334155">
              <tr><td style="padding:4px 0;color:#64748b">Membership Number</td><td style="text-align:right;font-weight:bold;color:#F7921A">#${contract.membershipNumber}</td></tr>
              <tr><td style="padding:4px 0;color:#64748b">Annual Price</td><td style="text-align:right;font-weight:bold">$${amount.toFixed(0)}/year</td></tr>
              <tr><td style="padding:4px 0;color:#64748b">Start Date</td><td style="text-align:right;font-weight:bold">${startDate}</td></tr>
              <tr><td style="padding:4px 0;color:#64748b">Renewal Date</td><td style="text-align:right;font-weight:bold">${renewDate}</td></tr>
              <tr><td style="padding:4px 0;color:#64748b">Visits Included</td><td style="text-align:right;font-weight:bold">2 per year</td></tr>
            </table>
          </div>

          <div style="background:#F0FDF4;border:1px solid #bbf7d0;border-radius:12px;padding:16px;margin-bottom:24px">
            <p style="margin:0 0 8px;font-weight:bold;color:#166534;font-size:14px">✅ Agreement signed electronically</p>
            <p style="margin:0;color:#15803d;font-size:13px">Your Annual Home Maintenance Plan Agreement has been signed and recorded. A copy will be provided upon request.</p>
          </div>

          <p style="color:#334155;font-size:14px"><strong>Each visit includes:</strong></p>
          <ul style="color:#64748b;font-size:14px;line-height:1.8;margin-bottom:24px">
            <li>Exterior house washing (siding &amp; façade)</li>
            <li>AC condenser coil cleaning (outdoor unit)</li>
            <li>Gutter cleaning (full clear-out)</li>
            <li>Driveway pressure washing</li>
            <li>Preventive exterior inspection with written report</li>
          </ul>

          <p style="color:#334155;font-size:14px"><strong>What's next?</strong></p>
          <ul style="color:#64748b;font-size:14px;line-height:1.8">
            <li>Our team will contact you within 24–48 hours to schedule your first exterior service visit.</li>
            <li>You'll receive a reminder 48 and 24 hours before your appointment.</li>
            <li>As a member, call <strong>(844) 928-0875</strong> for priority support anytime.</li>
          </ul>

          <div style="text-align:center;margin-top:28px">
            <a href="https://dada-house.com/dashboard" style="background:#1B3FA8;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px">Access Your Dashboard →</a>
          </div>
        </div>
        <div style="background:#F8FAFC;padding:16px 24px;text-align:center;font-size:12px;color:#94a3b8">
          DADA HOUSE · (844) 928-0875 · Texas &amp; North Carolina<br>
          <a href="mailto:customerservice@dada-house.com" style="color:#94a3b8">customerservice@dada-house.com</a>
        </div>
      </div>
    `,
  }).catch(err => console.error("Home plan confirmation email error:", err));
}

async function sendHomePlanConfirmationSMS(contract: Pick<ConfirmContract, "phone" | "membershipNumber" | "firstName">) {
  if (!contract.phone) return;
  const phone = normalizePhone(contract.phone);
  const msg = `Hi ${contract.firstName}! 🏠 Your DADA HOUSE Home Maintenance Plan is active (Membership #${contract.membershipNumber}). 2 exterior service visits/year included. Our team will contact you within 24-48h to schedule your first visit. Priority line: (844) 928-0875. Reply STOP to opt out.`;
  await sendTransactionalSms(phone, msg).catch(err => console.error("Home plan confirmation SMS error:", err));
}

function buildExteriorCleanConfirmEmail({ name, appointmentNumber, address, subservice, price }: {
  name: string; appointmentNumber: string; address: string; subservice: string; price: string;
}) {
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f4f6fb;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:32px 16px;">
  <tr><td align="center">
    <table width="100%" style="max-width:560px;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.08);">
      <tr><td style="background:#1B3FA8;padding:24px 32px;text-align:center;">
        <p style="margin:0;color:#F7921A;font-size:22px;font-weight:900;">DADA HOUSE</p>
        <p style="margin:4px 0 0;color:#fff;font-size:13px;opacity:.8;">Exterior Cleaning Service</p>
      </td></tr>
      <tr><td style="padding:28px 32px;">
        <p style="margin:0 0 4px;font-size:18px;font-weight:700;color:#16a34a;">✅ Booking Confirmed!</p>
        <p style="margin:0 0 20px;color:#666;font-size:13px;">Hi ${name}, your one-time exterior cleaning visit is confirmed.</p>
        <table width="100%" style="background:#f8faff;border-radius:12px;padding:16px;margin-bottom:16px;">
          <tr><td style="padding:4px 0;color:#555;font-size:13px;"><strong style="color:#1B3FA8;">Booking #:</strong> ${appointmentNumber}</td></tr>
          <tr><td style="padding:4px 0;color:#555;font-size:13px;"><strong style="color:#1B3FA8;">Service:</strong> ${subservice || "One-Time Exterior Clean"}</td></tr>
          <tr><td style="padding:4px 0;color:#555;font-size:13px;"><strong style="color:#1B3FA8;">Address:</strong> ${address}</td></tr>
          ${price ? `<tr><td style="padding:4px 0;color:#555;font-size:13px;"><strong style="color:#1B3FA8;">Amount Paid:</strong> ${price}</td></tr>` : ""}
        </table>
        <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#0A1628;">Services included in your visit:</p>
        <ul style="margin:0 0 20px;padding-left:20px;color:#555;font-size:13px;line-height:1.8;">
          <li>Exterior House Washing (siding &amp; façade)</li>
          <li>AC Condenser Coil Cleaning</li>
          <li>Gutter Cleaning</li>
          <li>Driveway Pressure Washing</li>
          <li>Preventive Exterior Inspection + Report</li>
        </ul>
        <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:16px;margin-bottom:16px;">
          <p style="margin:0;color:#166534;font-size:13px;font-weight:600;">📅 Next Step</p>
          <p style="margin:4px 0 0;color:#15803d;font-size:13px;">Our team will contact you within 24–48 hours to schedule your visit date and time.</p>
        </div>
        <p style="margin:0;color:#999;font-size:12px;text-align:center;">Questions? Call (844) 928-0875 · customerservice@dada-house.com</p>
      </td></tr>
      <tr><td style="background:#f4f6fb;padding:16px 32px;text-align:center;">
        <p style="margin:0;color:#999;font-size:12px;">DADA HOUSE LLC · TX · NC · (844) 928-0875</p>
      </td></tr>
    </table>
  </td></tr>
</table></body></html>`;
}

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.warn("STRIPE_WEBHOOK_SECRET not set — skipping signature verification");
  }

  const body = await req.text();
  const headersList = await headers();
  const sig = headersList.get("stripe-signature") ?? "";

  let event: Stripe.Event;
  try {
    if (webhookSecret) {
      event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
    } else {
      event = JSON.parse(body) as Stripe.Event;
    }
  } catch (err: unknown) {
    console.error("Stripe webhook signature error:", err);
    return NextResponse.json({ error: "Webhook signature invalid" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode !== "subscription") break;

        const contractId = session.metadata?.contractId;
        if (!contractId) break;

        const contract = await db.maintenanceContract.findUnique({ where: { id: contractId }, select: { id: true, status: true, stripeSubscriptionId: true, billingInterval: true, signedAt: true, firstName: true, lastName: true, email: true, phone: true, membershipNumber: true, numberOfSystems: true, annualTotal: true, monthlyTotal: true, membershipStartDate: true, renewalDate: true, token: true, customerId: true, preferredLanguage: true } });
        if (!contract) break;
        // Stripe can deliver the same event more than once — activate and notify only once.
        if (contract.status === "ACTIVE" && contract.stripeSubscriptionId === session.subscription) break;

        const now = new Date();
        const renewalDate = new Date(now);
        const intervalLower = (contract.billingInterval ?? "").toLowerCase();
        if (intervalLower === "annual") {
          renewalDate.setFullYear(renewalDate.getFullYear() + 1);
        } else {
          renewalDate.setMonth(renewalDate.getMonth() + 1);
        }

        const isHomePlan = session.metadata?.planType === "home_maintenance";

        const updated = await db.maintenanceContract.update({
          where: { id: contractId },
          data: {
            status: "ACTIVE",
            stripeSubscriptionId: session.subscription as string,
            stripeCustomerId: session.customer as string,
            paidAt: now,
            membershipStartDate: now,
            renewalDate,
            // Preserve pre-payment signedAt for home plan (signed in wizard before Stripe)
            ...(contract.signedAt ? {} : { signedAt: now }),
          },
        });

        // Send confirmations — different messages for HVAC vs Home Maintenance Plan
        if (isHomePlan) {
          await Promise.all([
            sendHomePlanConfirmationEmail(updated),
            sendHomePlanConfirmationSMS(updated),
          ]);
        } else {
          await Promise.all([
            sendConfirmationEmail(updated),
            sendConfirmationSMS(updated),
          ]);
        }
        // Then the invitation to create the customer account (links it to these records).
        await sendAccountInviteSMS(updated, session.amount_total != null ? session.amount_total / 100 : null);

        // This year's two covered visits (cooling + heating) exist right away.
        await syncMaintenanceVisits().catch(console.error);
        // Office: admin + dispatcher alert (no payment details beyond the verified amount).
        const paidAmount = session.amount_total != null ? `$${(session.amount_total / 100).toFixed(2)}` : "see Stripe";
        await alertOffice({
          title: "NEW DADA HOUSE MAINTENANCE SUBSCRIPTION",
          url: "/dispatcher/maintenance",
          tag: `sub-${contractId}`,
          text: [
            `Customer: ${[updated.firstName, updated.lastName].filter(Boolean).join(" ") || "-"}`,
            `Phone: ${updated.phone ?? "-"}`,
            `Systems: ${updated.numberOfSystems}`,
            `Plan: ${isHomePlan ? "Home Maintenance Plan" : "HVAC Maintenance Plan"} (${updated.billingInterval ?? ""})${updated.membershipNumber ? ` #${updated.membershipNumber}` : ""}`,
            `Payment: CONFIRMED - ${paidAmount}`,
            session.metadata?.promoCode ? `Promotion: ${session.metadata.promoCode}` : null,
            session.metadata?.source === "voice_agent" ? "Source: AI receptionist (phone)" : "Source: website",
            "Plan status: ACTIVE",
            "Next action: review maintenance scheduling",
          ].filter(Boolean).join("\n"),
        }).catch(console.error);

        // Update Stripe customer metadata
        if (session.customer && typeof session.customer === "string") {
          await stripe.customers.update(session.customer, {
            metadata: { contractId, membershipNumber: updated.membershipNumber ?? "" },
          }).catch(() => {});
        }
        break;
      }

      default: break;
    }

    // ── ONE-TIME EXTERIOR CLEAN (mode: "payment") ──────────────────────────
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode === "payment" && session.metadata?.planType === "exterior_clean_one_time") {
        const appointmentId = session.metadata?.appointmentId;
        if (appointmentId) {
          const appt = await db.appointment.findUnique({ where: { id: appointmentId } });
          if (appt && appt.status !== "CONFIRMED") {
            const paymentIntentId = typeof session.payment_intent === "string"
              ? session.payment_intent : null;

            await db.appointment.update({
              where: { id: appointmentId },
              data: { status: "CONFIRMED", stripePaymentIntentId: paymentIntentId },
            });

            const firstName = appt.name.split(" ")[0] ?? appt.name;
            const price = appt.totalAmount ? `$${appt.totalAmount}` : "";

            if (appt.phone) {
              await sendOutboundSms(appt.phone,
                `Hi ${firstName}! ✅ Your DADA HOUSE Exterior Cleaning visit is confirmed${price ? ` (${price})` : ""}. We'll contact you within 24-48h to schedule your date. Questions? Call (844) 928-0875. Ref #${appt.appointmentNumber}.`
              ).catch(console.error);
            }

            // Confirmation email to customer
            if (appt.email) {
              await resend.emails.send({
                from: FROM_EMAIL,
                to: appt.email,
                subject: `✅ Booking Confirmed — Exterior Cleaning #${appt.appointmentNumber} | DADA HOUSE`,
                html: buildExteriorCleanConfirmEmail({
                  name: appt.name,
                  appointmentNumber: appt.appointmentNumber,
                  address: `${appt.address}, ${appt.city}`,
                  subservice: appt.subservice ?? "",
                  price,
                }),
              }).catch(console.error);
            }

            // Office alert
            await alertOffice({
              title: "NEW ONE-TIME EXTERIOR CLEAN BOOKING",
              url: "/admin/appointments",
              tag: `ec-${appointmentId}`,
              text: [
                `Customer: ${appt.name}`,
                `Phone: ${appt.phone}`,
                `Email: ${appt.email}`,
                `Service: ${appt.subservice ?? "One-Time Exterior Clean"}`,
                `Address: ${appt.address}, ${appt.city}`,
                `Payment: CONFIRMED${price ? ` - ${price}` : ""}`,
                `Appointment #${appt.appointmentNumber}`,
                "Action: schedule the visit within 24-48h",
              ].join("\n"),
            }).catch(console.error);
          }
        }
      }
    }

    // Resume original switch for remaining event types
    switch (event.type) {
      case "payment_intent.succeeded": {
        // (Same bookkeeping as /api/payments/webhook, so one Stripe endpoint covers every payment.)
        const intent = event.data.object as Stripe.PaymentIntent;
        await db.payment.updateMany({ where: { stripePaymentIntentId: intent.id }, data: { status: "succeeded" } });
        if (intent.metadata?.appointmentId) {
          await db.invoice.updateMany({
            where: { appointmentId: intent.metadata.appointmentId, paidAt: null },
            data: { status: "PAID", paidAt: new Date(), stripePaymentIntentId: intent.id },
          });
        }
        if (intent.metadata?.orderId) {
          await db.order.updateMany({ where: { id: intent.metadata.orderId }, data: { status: "PROCESSING", paidAt: new Date(), stripePaymentIntentId: intent.id } });
        }
        if (intent.metadata?.maintenanceContractId) {
          await db.maintenanceContract.updateMany({
            where: { id: intent.metadata.maintenanceContractId },
            data: { status: "PAID", paidAt: new Date(), stripePaymentIntentId: intent.id },
          });
        }
        // Reward points: 1 per $1 paid (card fee excluded), once per payment.
        await pointsForPaymentIntent(intent).catch((e) => console.error("points (payment intent)", e));
        break;
      }

      case "invoice.paid": {
        // Maintenance plan payments: first payment, every monthly payment and yearly renewals earn points.
        await pointsForSubscriptionInvoice(event.data.object as Stripe.Invoice).catch((e) => console.error("points (plan invoice)", e));
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await db.maintenanceContract.updateMany({
          where: { stripeSubscriptionId: sub.id },
          data: { status: "CANCELLED" },
        });
        break;
      }

      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        if (sub.status === "past_due") {
          await db.maintenanceContract.updateMany({
            where: { stripeSubscriptionId: sub.id },
            data: { status: "PAST_DUE" },
          });
        } else if (sub.status === "active") {
          await db.maintenanceContract.updateMany({
            where: { stripeSubscriptionId: sub.id },
            data: { status: "ACTIVE" },
          });
        }
        break;
      }

      case "invoice.payment_failed": {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const invoice = event.data.object as any;
        const subId = typeof invoice.subscription === "string" ? invoice.subscription : (invoice.subscription?.id ?? invoice.parent?.subscription_details?.subscription ?? null);
        if (subId) {
          const contract = await db.maintenanceContract.findFirst({ where: { stripeSubscriptionId: subId } });
          if (contract?.email) {
            await resend.emails.send({
              from: FROM_EMAIL,
              to: contract.email,
              subject: "Action Required: DADA HOUSE Maintenance Plan Payment Failed",
              html: `<p>Hi ${contract.firstName}, your HVAC Maintenance Plan payment could not be processed. Please update your payment method to keep your membership active. Call us at (844) 928-0875 or visit your customer dashboard.</p>`,
            }).catch(() => {});
          }
        }
        break;
      }
    }
  } catch (err: unknown) {
    console.error("Stripe webhook handler error:", err);
    return NextResponse.json({ error: "Handler error" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
