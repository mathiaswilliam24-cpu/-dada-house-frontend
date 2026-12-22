import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { normalizePhone, findOrCreateCustomerByPhone } from "@/lib/customers";
import { calcOneTimeTier } from "@/lib/home-plan-pricing";
import { nextCallNumber } from "@/lib/dispatch";
import crypto from "crypto";

export const dynamic = "force-dynamic";

const schema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(10),
  address: z.string().min(3),
  city: z.string().min(1),
  state: z.string().min(2).max(2),
  zipCode: z.string().min(5),
  privacyAccepted: z.literal(true),
  floors: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  sqft: z.number().positive(),
  drivewayCars: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  signatureUrl: z.string().min(10).max(500_000),
  signatureType: z.enum(["draw", "type"]).default("draw"),
  signedName: z.string().min(1).max(200),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = schema.parse(body);

    const ipAddress = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      ?? req.headers.get("x-real-ip")
      ?? undefined;
    const userAgent = req.headers.get("user-agent") ?? undefined;

    // Server-side tier calculation — cannot be manipulated by client
    const tier = calcOneTimeTier({ floors: data.floors, sqft: data.sqft, drivewayCars: data.drivewayCars });
    if (!tier) {
      return NextResponse.json(
        { error: "Your home requires a custom quote. Please call (844) 928-0875 or visit dada-house.com/booking." },
        { status: 400 }
      );
    }

    const stripe = getStripe();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://www.mydadahouse.com";
    const phone = normalizePhone(data.phone);

    const customer = await findOrCreateCustomerByPhone(phone, {
      firstName: data.firstName,
      email: data.email,
    });

    const appointmentNumber = await nextCallNumber();
    const confirmationToken = crypto.randomBytes(32).toString("hex");
    const now = new Date();

    // Create appointment (PENDING until webhook confirms payment)
    const appointment = await db.appointment.create({
      data: {
        appointmentNumber,
        confirmationToken,
        source: "exterior_clean_online",
        service: "One-Time Exterior Clean",
        subservice: `${tier.label} — ${tier.description}`,
        name: `${data.firstName} ${data.lastName}`,
        phone,
        email: data.email,
        address: data.address,
        city: data.city,
        zipCode: data.zipCode,
        status: "PENDING",
        signatureUrl: data.signatureUrl,
        totalAmount: tier.price,
        customerId: customer.id,
        jobType: "HOME_MAINTENANCE",
        jobCategory: `One-Time Exterior Clean — ${tier.label}`,
        customerType: "RESIDENTIAL",
        adminNotes: `Self-booked online. Tier: ${tier.label} ($${tier.price}). Signed at ${now.toISOString()}.`,
      },
    });

    // Dispute evidence record
    await db.customerSignature.create({
      data: {
        kind: "AGREEMENT_ACCEPTANCE",
        customerId: customer.id,
        appointmentId: appointment.id,
        signerName: data.signedName,
        signatureUrl: data.signatureUrl,
        statement: `I agree to the DADA HOUSE One-Time Exterior Cleaning Service Agreement (${tier.label} tier, $${tier.price} flat). I authorize DADA HOUSE to charge $${tier.price} to my payment method. Appointment #${appointmentNumber}. Signed ${now.toISOString()}.`,
        amount: tier.price,
        ipAddress,
        userAgent,
      },
    });

    // Stripe one-time checkout
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{
        price_data: {
          currency: "usd",
          product_data: {
            name: `DADA HOUSE One-Time Exterior Cleaning — ${tier.label}`,
            description: `${tier.description} · 1 visit: exterior house washing, AC condenser cleaning, gutter cleaning, driveway cleaning, exterior inspection.`,
          },
          unit_amount: tier.price * 100,
        },
        quantity: 1,
      }],
      customer_email: data.email,
      metadata: { appointmentId: appointment.id, planType: "exterior_clean_one_time" },
      success_url: `${appUrl}/exterior-cleaning-plan/confirmation?appt=${appointment.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/exterior-cleaning-plan/enroll?cancelled=1`,
      allow_promotion_codes: true,
    });

    return NextResponse.json({ checkoutUrl: session.url });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message ?? "Invalid data" }, { status: 400 });
    }
    console.error("[exterior-clean/checkout]", err);
    return NextResponse.json({ error: "Something went wrong. Please try again or call (844) 928-0875." }, { status: 500 });
  }
}
