import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { sendPMBookingConfirmed } from "@/lib/pm-emails";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") return null;
  return session.user.id;
}

async function generateWorkOrderNumber(): Promise<string> {
  const count = await db.pMWorkOrder.count();
  const year = new Date().getFullYear();
  return `WO-${year}-${String(count + 1).padStart(5, "0")}`;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const adminId = await requireAdmin();
  if (!adminId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const booking = await db.pMBooking.findUnique({
    where: { id },
    include: {
      company: { select: { companyName: true, email: true, phone: true, accountNumber: true } },
      property: true,
      package: { include: { items: { orderBy: { sortOrder: "asc" } } } },
      addons: { include: { service: true } },
      workOrder: {
        include: {
          tasks: { orderBy: { sortOrder: "asc" } },
          photos: { orderBy: { uploadedAt: "desc" } },
          additionalWork: true,
          completionReport: true,
        },
      },
      invoice: true,
      statusHistory: { orderBy: { changedAt: "desc" } },
    },
  });

  if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ booking });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const adminId = await requireAdmin();
  if (!adminId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { action, scheduledStart, scheduledEnd, notes } = await req.json();

  const booking = await db.pMBooking.findUnique({
    where: { id },
    include: {
      package: { include: { items: { orderBy: { sortOrder: "asc" } } } },
      workOrder: { select: { id: true } },
      company: { select: { email: true, companyName: true, phone: true } },
      property: { select: { address: true } },
    },
  });
  if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (action === "confirm") {
    if (booking.workOrder) {
      return NextResponse.json({ error: "Work order already exists" }, { status: 400 });
    }

    const workOrderNumber = await generateWorkOrderNumber();

    const result = await db.$transaction(async (tx) => {
      const workOrder = await tx.pMWorkOrder.create({
        data: {
          bookingId: id,
          workOrderNumber,
          tasks: {
            create: booking.package.items.map((item, idx) => ({
              category: item.category,
              description: item.description,
              sortOrder: item.sortOrder || idx,
            })),
          },
        },
      });

      await tx.pMBooking.update({
        where: { id },
        data: {
          status: "CONFIRMED",
          scheduledStart: scheduledStart ? new Date(scheduledStart) : null,
          scheduledEnd: scheduledEnd ? new Date(scheduledEnd) : null,
          statusHistory: {
            create: {
              status: "CONFIRMED",
              changedBy: adminId,
              note: notes || "Booking confirmed by admin",
            },
          },
        },
      });

      await tx.pMNotification.create({
        data: {
          companyId: booking.companyId,
          bookingId: id,
          type: "BOOKING_CONFIRMED",
          channel: "IN_APP",
          subject: "Booking Confirmed",
          body: `Your booking has been confirmed. Our team is scheduled and a work order has been created.`,
        },
      });

      return workOrder;
    });

    // Send confirmation email (non-blocking)
    sendPMBookingConfirmed({
      to: booking.company.email,
      companyName: booking.company.companyName,
      bookingNumber: booking.bookingNumber,
      propertyAddress: booking.property?.address,
      scheduledDate: scheduledStart ? new Date(scheduledStart).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : undefined,
    }).catch(console.error);

    return NextResponse.json({ workOrder: result });
  }

  if (action === "cancel") {
    await db.pMBooking.update({
      where: { id },
      data: {
        status: "CANCELLED",
        statusHistory: {
          create: { status: "CANCELLED", changedBy: adminId, note: notes || "Cancelled by admin" },
        },
      },
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "update_schedule") {
    await db.pMBooking.update({
      where: { id },
      data: {
        scheduledStart: scheduledStart ? new Date(scheduledStart) : undefined,
        scheduledEnd: scheduledEnd ? new Date(scheduledEnd) : undefined,
      },
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
