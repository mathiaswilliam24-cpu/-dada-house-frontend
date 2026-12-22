import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { z } from "zod";
import { parseDateInput } from "@/lib/dates";

const BookSchema = z.object({
  propertyId: z.string(),
  packageId: z.string(),
  addonIds: z.array(z.string()).optional().default([]),
  preferredDate: z.string(),
  preferredTime: z.string().optional(),
  conditionNotes: z.string().optional(),
  notes: z.string().optional(),
  promoId: z.string().optional(),
  discountAmount: z.number().nonnegative().optional(),
});

async function generateBookingNumber(companyId: string): Promise<string> {
  const count = await db.pMBooking.count({ where: { companyId } });
  const pad = String(count + 1).padStart(4, "0");
  const year = new Date().getFullYear();
  return `BK-${year}-${pad}`;
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const member = await db.pMCompanyMember.findFirst({
    where: { userId: session.user.id },
    select: { companyId: true, isOwner: true },
  });
  if (!member) return NextResponse.json({ error: "No company" }, { status: 403 });

  const body = await req.json();
  const parsed = BookSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 400 });

  const { propertyId, packageId, addonIds, preferredDate, preferredTime, conditionNotes, notes, promoId, discountAmount: rawDiscount } = parsed.data;

  const property = await db.pMProperty.findFirst({
    where: { id: propertyId, companyId: member.companyId, isActive: true },
  });
  if (!property) return NextResponse.json({ error: "Property not found" }, { status: 404 });

  const pkg = await db.pMServicePackage.findFirst({
    where: { id: packageId, isActive: true },
  });
  if (!pkg) return NextResponse.json({ error: "Package not found" }, { status: 404 });

  const addons = addonIds.length > 0
    ? await db.pMAdditionalService.findMany({ where: { id: { in: addonIds }, isActive: true } })
    : [];

  const addonsTotal = addons.reduce((sum, a) => sum + a.basePrice, 0);
  const subtotal = pkg.basePrice + addonsTotal;

  // Validate promo if provided (server-side re-check)
  let verifiedDiscount = 0;
  let promoCodeStr: string | null = null;
  if (promoId) {
    const promo = await db.pMPromoCode.findUnique({ where: { id: promoId } });
    if (promo && promo.isActive && (!promo.expiresAt || promo.expiresAt > new Date()) && (!promo.maxUses || promo.usedCount < promo.maxUses)) {
      verifiedDiscount = promo.discountType === "PERCENT"
        ? (subtotal * promo.discountValue) / 100
        : promo.discountValue;
      verifiedDiscount = Math.min(verifiedDiscount, subtotal);
      promoCodeStr = promo.code;
    }
  }

  const bookingNumber = await generateBookingNumber(member.companyId);

  const booking = await db.pMBooking.create({
    data: {
      companyId: member.companyId,
      propertyId,
      packageId,
      bookingNumber,
      status: "DRAFT",
      preferredDate: parseDateInput(preferredDate) ?? new Date(),
      preferredTime: preferredTime ?? null,
      conditionNotes: conditionNotes ?? null,
      subtotal,
      addonsTotal,
      discountAmount: verifiedDiscount,
      promoCode: promoCodeStr,
      total: Math.max(0, subtotal - verifiedDiscount),
      addons: {
        create: addons.map((a) => ({
          serviceId: a.id,
          quantity: 1,
          unitPrice: a.basePrice,
          total: a.basePrice,
        })),
      },
      statusHistory: {
        create: {
          status: "DRAFT",
          changedBy: session.user.id,
          note: "Booking created via PM portal",
        },
      },
    },
  });

  // Increment promo usage
  if (promoId && verifiedDiscount > 0) {
    await db.pMPromoCode.update({ where: { id: promoId }, data: { usedCount: { increment: 1 } } });
  }

  await db.pMAuditLog.create({
    data: {
      companyId: member.companyId,
      userId: session.user.id,
      action: "BOOKING_CREATED",
      resource: "BOOKING",
      resourceId: booking.id,
    },
  });

  await db.pMNotification.create({
    data: {
      companyId: member.companyId,
      type: "BOOKING_CONFIRMED",
      channel: "IN_APP",
      subject: "Booking Submitted",
      body: `Your booking #${bookingNumber} has been submitted and is pending confirmation.`,
      bookingId: booking.id,
    },
  });

  return NextResponse.json({ booking }, { status: 201 });
}
