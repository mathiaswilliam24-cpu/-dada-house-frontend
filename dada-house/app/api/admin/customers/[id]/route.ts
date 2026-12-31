import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const rawId = await params;
  const id = decodeURIComponent(rawId.id);

  // ── Helper: build response from a Customer record (maintenance-plan enrollees) ─
  async function buildFromCustomer(phone: string, displayId: string) {
    const customer = await db.customer.findFirst({
      where: { OR: [{ phone }, { phone: phone.replace(/\D/g, "") }] },
      include: {
        appointments: {
          orderBy: { createdAt: "desc" },
          include: {
            invoice: { select: { id: true, amount: true, status: true, paidAt: true } },
            technician: { select: { id: true, name: true } },
          },
        },
      },
    });
    if (!customer) return null;
    return {
      id: displayId,
      name: [customer.firstName, customer.lastName].filter(Boolean).join(" "),
      email: customer.email ?? "",
      phone: customer.phone,
      role: "CLIENT",
      createdAt: customer.createdAt.toISOString(),
      appointments: customer.appointments.map(a => ({
        id: a.id,
        appointmentNumber: a.appointmentNumber,
        service: a.service,
        subservice: a.subservice,
        status: a.status,
        notes: a.notes,
        photos: a.photos,
        createdAt: a.createdAt.toISOString(),
        preferredDate: a.preferredDate?.toISOString() ?? null,
        preferredTime: a.preferredTime,
        address: a.address,
        city: a.city,
        description: a.description,
        technician: a.technician ? { id: a.technician.id, name: a.technician.name } : null,
        invoice: a.invoice ? { id: a.invoice.id, amount: a.invoice.amount, status: a.invoice.status, paidAt: a.invoice.paidAt?.toISOString() ?? null } : null,
      })),
      reviews: [],
      properties: customer.address ? [{ id: customer.id, address: customer.address, city: customer.city ?? "", zipCode: customer.zipCode ?? "", type: "Residential", sqft: null }] : [],
      servicePlans: [],
    };
  }

  // ── Walk-in / phone client (no registered account) ──────────────────────
  if (id.startsWith("appt:")) {
    const key = id.slice(5);
    const appts = await db.appointment.findMany({
      where: { userId: null, OR: [{ phone: key }, { email: key }, { name: key }] },
      orderBy: { createdAt: "desc" },
      include: {
        invoice: { select: { id: true, amount: true, status: true, paidAt: true } },
        technician: { select: { id: true, name: true } },
      },
    });
    if (appts.length > 0) {
      const first = appts[0];
      return NextResponse.json({
        user: {
          id,
          name: first.name,
          email: first.email ?? "",
          phone: first.phone ?? null,
          role: "CLIENT",
          createdAt: first.createdAt.toISOString(),
          appointments: appts.map(a => ({
            id: a.id, appointmentNumber: a.appointmentNumber, service: a.service,
            subservice: a.subservice, status: a.status, notes: a.notes, photos: a.photos,
            createdAt: a.createdAt.toISOString(), preferredDate: a.preferredDate?.toISOString() ?? null,
            preferredTime: a.preferredTime, address: a.address, city: a.city, description: a.description,
            technician: a.technician ? { id: a.technician.id, name: a.technician.name } : null,
            invoice: a.invoice ? { id: a.invoice.id, amount: a.invoice.amount, status: a.invoice.status, paidAt: a.invoice.paidAt?.toISOString() ?? null } : null,
          })),
          reviews: [], properties: [], servicePlans: [],
        },
      });
    }
    // No appointments — may be a maintenance-plan-only enrollee in Customer table
    const fromCustomer = await buildFromCustomer(key, id);
    if (fromCustomer) return NextResponse.json({ user: fromCustomer });
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // ── Phone number in URL → look up Customer record ─────────────────────────
  if (id.startsWith("+") || /^\d{10,}$/.test(id)) {
    const fromCustomer = await buildFromCustomer(id, `appt:${id}`);
    if (fromCustomer) return NextResponse.json({ user: fromCustomer });
  }

  // ── Registered user ───────────────────────────────────────────────────────
  const user = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
      appointments: {
        orderBy: { createdAt: "desc" },
        include: {
          invoice: { select: { id: true, amount: true, status: true, paidAt: true } },
          technician: { select: { id: true, name: true } },
        },
      },
      reviews: { orderBy: { createdAt: "desc" } },
      properties: { orderBy: { createdAt: "desc" } },
      servicePlans: {
        include: { plan: { select: { name: true, price: true, interval: true } } },
        orderBy: { createdAt: "desc" },
      },
      orders: {
        orderBy: { createdAt: "desc" },
        include: { items: true },
        take: 10,
      },
      // Customer record links dispatcher appointments (via customerId)
      customerRecord: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          address: true,
          city: true,
          state: true,
          zipCode: true,
          appointments: {
            orderBy: { createdAt: "desc" },
            include: {
              invoice: { select: { id: true, amount: true, status: true, paidAt: true } },
              technician: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });

  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Auto-sync Customer loyalty record name from User if firstName is missing
  if (user.name) {
    const nameParts = user.name.trim().split(/\s+/);
    const firstName = nameParts[0] ?? "";
    const lastName = nameParts.slice(1).join(" ") || null;
    const customerToFix = await db.customer.findFirst({
      where: {
        OR: [
          ...(user.email ? [{ email: { equals: user.email, mode: "insensitive" as const } }] : []),
          ...(user.phone ? [{ phone: { endsWith: user.phone.replace(/\D/g, "").slice(-10) } }] : []),
        ],
      },
      select: { id: true, firstName: true },
    });
    if (customerToFix && !customerToFix.firstName) {
      // Only update name fields — don't touch email to avoid unique constraint conflicts
      db.customer.update({
        where: { id: customerToFix.id },
        data: { firstName, lastName },
      }).catch(() => null);
    }
  }

  const { customerRecord, ...userWithoutCustomer } = user as typeof user & { customerRecord?: { id: string; firstName?: string | null; lastName?: string | null; address?: string | null; city?: string | null; state?: string | null; zipCode?: string | null; appointments: typeof user.appointments } | null };
  const directIds = new Set(user.appointments.map((a) => a.id));

  // Find ALL Customer records linked to this user (by FK, email, or phone)
  // A person may have multiple Customer records created at different times
  const phone10 = (user.phone ?? "").replace(/\D/g, "").slice(-10);
  const allCustomerRecords = await db.customer.findMany({
    where: {
      OR: [
        { userId: user.id },
        ...(user.email ? [{ email: { equals: user.email, mode: "insensitive" as const } }] : []),
        ...(phone10 ? [{ phone: { endsWith: phone10 } }] : []),
      ],
    },
    select: {
      id: true,
      address: true,
      city: true,
      state: true,
      zipCode: true,
      appointments: {
        orderBy: { createdAt: "desc" },
        include: {
          invoice: { select: { id: true, amount: true, status: true, paidAt: true } },
          technician: { select: { id: true, name: true } },
        },
      },
    },
  });

  // Link all found Customer records to this User (fire-and-forget)
  for (const cr of allCustomerRecords) {
    db.customer.update({ where: { id: cr.id }, data: { userId: user.id } }).catch(() => null);
  }

  // Fetch ALL appointments matching by phone or email (regardless of userId/customerId)
  const phoneEmailAppts = await db.appointment.findMany({
    where: {
      OR: [
        ...(phone10 ? [{ phone: { endsWith: phone10 } }] : []),
        ...(user.email ? [{ email: { equals: user.email, mode: "insensitive" as const } }] : []),
      ],
    },
    orderBy: { createdAt: "desc" },
    include: {
      invoice: { select: { id: true, amount: true, status: true, paidAt: true } },
      technician: { select: { id: true, name: true } },
    },
  });

  // Merge appointments from all sources (deduplicate by id)
  const seenExtra = new Set<string>();
  const uniqueExtraAppts = [
    ...allCustomerRecords.flatMap((cr) => cr.appointments),
    ...phoneEmailAppts,
  ].filter((a) => {
    if (directIds.has(a.id) || seenExtra.has(a.id)) return false;
    seenExtra.add(a.id);
    return true;
  });

  const mergedAppointments = [...user.appointments, ...uniqueExtraAppts].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Compute totalPaid using all appointment IDs + direct email/phone matches on Estimate
  const allApptIds = mergedAppointments.map((a) => a.id);

  // 1. PAID admin invoices (Invoice model, status=PAID)
  const paidInvoices = await db.invoice.findMany({
    where: { status: "PAID", appointmentId: { in: allApptIds } },
    select: { amount: true, appointmentId: true },
  });

  // 2. JobPayments (technician collected cash/card on-site)
  const paidApptIds = new Set(paidInvoices.map((i) => i.appointmentId));
  const jobPayments = await db.jobPayment.findMany({
    where: { appointmentId: { in: allApptIds } },
    select: { amount: true },
  });

  // 3. Paid Estimate-type invoices (technician PDF invoices, status=CLOSED when paid)
  //    These are linked by appointmentId OR directly by clientEmail / clientPhone
  const estimateConditions: object[] = [];
  if (allApptIds.length) estimateConditions.push({ appointmentId: { in: allApptIds } });
  if (user.email) estimateConditions.push({ clientEmail: { equals: user.email, mode: "insensitive" as const } });
  if (phone10) estimateConditions.push({ clientPhone: { endsWith: phone10 } });

  const paidEstimates = estimateConditions.length
    ? await db.estimate.findMany({
        where: {
          isInvoice: true,
          paidAt: { not: null },
          OR: estimateConditions,
        },
        select: { total: true, loyaltyDiscount: true, walletCredit: true },
      })
    : [];

  // Sum: invoices + jobpayments (avoid double-count on appts already in paidInvoices)
  // For jobPayments we don't skip paidApptIds — a technician may collect partial payment
  // separately from an admin invoice on the same appointment; just sum them all
  const totalPaid =
    paidInvoices.reduce((s, i) => s + i.amount, 0) +
    jobPayments.reduce((s, p) => s + p.amount, 0) +
    paidEstimates.reduce((s, e) => s + Math.max(0, e.total - e.loyaltyDiscount - (e.walletCredit ?? 0)), 0);

  // Use most complete Customer record for address (prefer one with address data)
  const effectiveCustomer = allCustomerRecords.find((cr) => cr.address) ?? customerRecord ?? allCustomerRecords[0] ?? null;
  const customerAddress = effectiveCustomer ? {
    customerId: effectiveCustomer.id,
    address: effectiveCustomer.address ?? null,
    city: effectiveCustomer.city ?? null,
    state: effectiveCustomer.state ?? null,
    zipCode: effectiveCustomer.zipCode ?? null,
  } : null;

  return NextResponse.json({ user: { ...userWithoutCustomer, appointments: mergedAppointments, totalPaid, ...customerAddress } });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const rawId = await params;
  const id = decodeURIComponent(rawId.id);
  const body = await req.json() as { firstName?: string; lastName?: string; email?: string; phone?: string; address?: string; city?: string; state?: string; zipCode?: string };

  const { firstName, lastName, email, phone, address, city, state, zipCode } = body;
  const fullName = [firstName, lastName].filter(Boolean).join(" ") || undefined;

  // ── Walk-in / appt: prefix — update Customer record directly ─────────────
  if (id.startsWith("appt:")) {
    const key = id.slice(5);
    const customer = await db.customer.findFirst({
      where: { OR: [{ phone: key }, { email: key }] },
      select: { id: true },
    });
    if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    await db.customer.update({
      where: { id: customer.id },
      data: {
        ...(firstName !== undefined && { firstName }),
        ...(lastName !== undefined && { lastName }),
        ...(phone !== undefined && { phone }),
        ...(address !== undefined && { address }),
        ...(city !== undefined && { city }),
        ...(state !== undefined && { state }),
        ...(zipCode !== undefined && { zipCode }),
      },
    });
    return NextResponse.json({ ok: true });
  }

  // ── Registered user — update User record + linked Customer record ─────────
  const user = await db.user.findUnique({ where: { id }, select: { id: true, email: true, phone: true } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  // Update User table
  await db.user.update({
    where: { id },
    data: {
      ...(fullName && { name: fullName }),
      ...(phone !== undefined && { phone }),
    },
  });

  // Update linked Customer record (loyalty/wallet) — find by email or phone
  const lookupPhone = phone ?? user.phone ?? "";
  const linkedCustomer = await db.customer.findFirst({
    where: {
      OR: [
        ...(user.email ? [{ email: { equals: user.email, mode: "insensitive" as const } }] : []),
        ...(lookupPhone ? [{ phone: { endsWith: lookupPhone.replace(/\D/g, "").slice(-10) } }] : []),
      ],
    },
    select: { id: true },
  });

  if (linkedCustomer) {
    await db.customer.update({
      where: { id: linkedCustomer.id },
      data: {
        ...(firstName !== undefined && { firstName }),
        ...(lastName !== undefined && { lastName }),
        ...(phone !== undefined && { phone }),
        ...(address !== undefined && { address }),
        ...(city !== undefined && { city }),
        ...(state !== undefined && { state }),
        ...(zipCode !== undefined && { zipCode }),
      },
    });
  }

  return NextResponse.json({ ok: true });
}
