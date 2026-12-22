import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { normalizePhone, findOrCreateCustomerByPhone } from "@/lib/customers";
import { generateMembershipNumber } from "@/lib/enrollment-pricing";
import { calcHomePlanTier } from "@/lib/home-plan-pricing";
import crypto from "crypto";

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

    // Server-side price calculation — cannot be manipulated by the client
    const tier = calcHomePlanTier({ floors: data.floors, sqft: data.sqft, drivewayCars: data.drivewayCars });
    if (!tier) {
      return NextResponse.json(
        { error: "Your home requires a custom quote. Please call (346) 649-9353 or visit dada-house.com/booking." },
        { status: 400 }
      );
    }

    const HOME_PLAN_NAME = `DADA HOUSE Premium Home Maintenance Plan — ${tier.label}`;
    const HOME_PLAN_DESC = `${tier.description} · 2 exterior service visits per year: house washing, AC condenser coil cleaning, gutter cleaning, driveway cleaning, preventive exterior inspection.`;

    // Find the plan type matching this tier (by name or price) for the contract FK
    const tierPlanName = `Home Maintenance Plan — ${tier.label}`;
    const planType = await db.maintenancePlanType.findFirst({
      where: {
        isActive: true,
        OR: [
          { name: tierPlanName },
          { annualPrice: tier.price },
        ],
      },
      orderBy: { sortOrder: "asc" },
    });

    if (!planType) {
      return NextResponse.json(
        { error: "Home Maintenance Plan not available. Please call (346) 649-9353." },
        { status: 400 }
      );
    }

    const stripe = getStripe();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://dada-house.com";

    const annualAmount = tier.price * 100;

    // Find or create customer
    const phone = normalizePhone(data.phone);
    const customer = await findOrCreateCustomerByPhone(phone, {
      firstName: data.firstName,
      email: data.email,
    });

    const token = crypto.randomBytes(16).toString("hex");
    const membershipNumber = generateMembershipNumber();

    const now = new Date();

    // Create the contract (SIGNED = agreement signed, payment pending)
    const contract = await db.maintenanceContract.create({
      data: {
        token,
        status: "SIGNED",
        membershipNumber,
        billingInterval: "ANNUAL",
        selfEnrolled: true,
        customerId: customer.id,
        planTypeId: planType.id,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone,
        annualTotal: tier.price,
        billingAddress: {
          address: data.address,
          city: data.city,
          state: data.state,
          zip: data.zipCode,
          floors: data.floors,
          sqft: data.sqft,
          drivewayCars: data.drivewayCars,
          homeProfile: tier.description,
        },
        agreementAcceptedAt: now,
        agreementVersion: "home-plan-v1",
        customerSignatureUrl: data.signatureUrl,
        signedAt: now,
      },
    });

    // Record the signature as dispute evidence
    await db.customerSignature.create({
      data: {
        kind: "AGREEMENT_ACCEPTANCE",
        customerId: customer.id,
        signerName: data.signedName,
        signatureUrl: data.signatureUrl,
        statement: `I agree to the DADA HOUSE Annual Home Maintenance Plan Agreement (${tier.label} tier, $${tier.price}/year). I authorize DADA HOUSE to charge $${tier.price}/year to my payment method on file, automatically renewed each year until cancelled. Contract ID: ${contract.id}. Signed ${now.toISOString()}.`,
        amount: tier.price,
        ipAddress,
        userAgent,
      },
    });

    // Create Stripe checkout session — use price_data inline to guarantee
    // the correct amount regardless of what is cached in the DB
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{
        price_data: {
          currency: "usd",
          product_data: {
            name: HOME_PLAN_NAME,
            description: HOME_PLAN_DESC,
          },
          unit_amount: annualAmount,
          recurring: { interval: "year" },
        },
        quantity: 1,
      }],
      customer_email: data.email,
      metadata: { contractId: contract.id, planType: "home_maintenance" },
      success_url: `${appUrl}/home-maintenance-plan/confirmation?contract=${contract.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/home-maintenance-plan/enroll?cancelled=1`,
      allow_promotion_codes: true,
    });

    return NextResponse.json({ checkoutUrl: session.url });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Invalid data" },
        { status: 400 }
      );
    }
    console.error("[home-plan/checkout]", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again or call (346) 649-9353." },
      { status: 500 }
    );
  }
}
