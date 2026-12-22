import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { sendPMInvoiceReady } from "@/lib/pm-emails";
import { parseDateDeadline } from "@/lib/dates";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const { dueDate } = body;

  const workOrder = await db.pMWorkOrder.findUnique({
    where: { id },
    include: {
      booking: {
        include: {
          package: true,
          addons: { include: { service: true } },
          invoice: true,
          company: true,
          property: { select: { address: true } },
        },
      },
    },
  });
  if (!workOrder) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (workOrder.booking.invoice) {
    return NextResponse.json({ invoice: workOrder.booking.invoice });
  }

  const booking = workOrder.booking;
  const lineItems = [
    {
      description: booking.package?.name ?? "Service Package",
      quantity: 1,
      unitPrice: booking.total,
      total: booking.total,
    },
    ...booking.addons.map(a => ({
      description: a.service.name,
      quantity: a.quantity,
      unitPrice: a.unitPrice,
      total: a.total,
    })),
  ];

  const subtotal = booking.total;
  const taxAmount = 0;
  const total = subtotal + taxAmount;

  // Generate invoice number: INV-PM-YYYY-NNNNN
  const year = new Date().getFullYear();
  const count = await db.pMInvoice.count();
  const invoiceNumber = `INV-PM-${year}-${String(count + 1).padStart(5, "0")}`;

  const invoice = await db.pMInvoice.create({
    data: {
      invoiceNumber,
      companyId: booking.companyId,
      bookingId: booking.id,
      lineItems,
      subtotal,
      discounts: 0,
      taxAmount,
      total,
      balanceDue: total,
      dueDate: parseDateDeadline(dueDate) ?? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  // Send email + SMS (non-blocking)
  sendPMInvoiceReady({
    to: booking.company.email,
    companyName: booking.company.companyName,
    phone: (booking.company as { phone?: string }).phone,
    invoiceNumber,
    amount: total,
    propertyAddress: booking.property?.address,
  }).catch(console.error);

  // Notify PM company
  await db.pMNotification.create({
    data: {
      companyId: booking.companyId,
      bookingId: booking.id,
      type: "INVOICE_READY",
      subject: "Invoice Ready",
      body: `Invoice ${invoiceNumber} for $${total.toFixed(2)} is ready for payment.`,
      channel: "IN_APP",
      sentAt: new Date(),
    },
  });

  return NextResponse.json({ invoice });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const workOrder = await db.pMWorkOrder.findUnique({
    where: { id },
    select: { booking: { select: { invoice: true } } },
  });
  return NextResponse.json({ invoice: workOrder?.booking.invoice ?? null });
}
