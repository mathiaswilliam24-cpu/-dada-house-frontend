import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { normalizePhone, findOrCreateCustomerByPhone } from "@/lib/customers";
import { generateMembershipNumber } from "@/lib/enrollment-pricing";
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
  agreementAccepted: z.literal(true),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = schema.parse(body);

    // Find the home maintenance plan type (highest annual price among active plans)
    const planType = await db.maintenancePlanType.findFirst({
      where: { isActive: true, annualPrice: { gte: 300 } },
      orderBy: { annualPrice: "asc" },
    });
    if (!planType) {
      return NextResponse.json(
        { error: "Home Maintenance Plan not available. Please call (346) 649-9353." },
        { status: 400 }
      );
    }

    const stripe = getStripe();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://dada-house.com";

    // Ensure a Stripe annual price exists for this plan
    let stripePriceId = planType.stripeAnnualPriceId;
    if (!stripePriceId) {
      const products = await stripe.products.list({ limit: 50, active: true });
      const existing = products.data.find((p) =>
        p.name.toLowerCase().includes("home maintenance")
      );
      let productId: string;
      if (existing) {
        productId = existing.id;
      } else {
        const product = await stripe.products.create({
          name: planType.name,
          description:
            "2 exterior service visits per year: house washing, AC condenser coil cleaning, gutter cleaning, driveway cleaning, preventive exterior inspection.",
        });
        productId = product.id;
      }
      const price = await stripe.prices.create({
        product: productId,
        unit_amount: Math.round(Number(planType.annualPrice) * 100),
        currency: "usd",
        recurring: { interval: "year" },
      });
      stripePriceId = price.id;
      await db.maintenancePlanType.update({
        where: { id: planType.id },
        data: { stripeAnnualPriceId: stripePriceId },
      });
    }

    // Find or create customer
    const phone = normalizePhone(data.phone);
    const customer = await findOrCreateCustomerByPhone(phone, {
      firstName: data.firstName,
      email: data.email,
    });

    const token = crypto.randomBytes(16).toString("hex");
    const membershipNumber = generateMembershipNumber();

    // Create the contract (SENT = awaiting payment)
    const contract = await db.maintenanceContract.create({
      data: {
        token,
        status: "SENT",
        membershipNumber,
        billingInterval: "ANNUAL",
        selfEnrolled: true,
        customerId: customer.id,
        planTypeId: planType.id,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone,
        annualTotal: Number(planType.annualPrice),
        billingAddress: {
          address: data.address,
          city: data.city,
          state: data.state,
          zip: data.zipCode,
        },
        agreementAcceptedAt: new Date(),
        agreementVersion: "home-plan-v1",
      },
    });

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: stripePriceId, quantity: 1 }],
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
