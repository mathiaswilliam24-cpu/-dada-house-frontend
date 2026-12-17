import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { sendPMReportReady } from "@/lib/pm-emails";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();
  const { propertyCondition, recommendations, issuesFound, supervisorNotes } = body;

  const workOrder = await db.pMWorkOrder.findUnique({
    where: { id },
    include: {
      tasks: true,
      booking: {
        include: {
          package: { include: { items: true } },
          company: { select: { email: true, companyName: true, phone: true } },
          property: { select: { address: true } },
        },
      },
    },
  });

  if (!workOrder) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!workOrder.checkOutAt) return NextResponse.json({ error: "Must check out first" }, { status: 400 });

  const workCompleted = workOrder.tasks
    .filter(t => t.status === "COMPLETED")
    .map(t => t.description);

  const workNotCompleted = workOrder.tasks
    .filter(t => t.status === "NOT_APPLICABLE" || t.status === "ISSUE_DETECTED")
    .map(t => ({ task: t.description, status: t.status, notes: t.notes }));

  const report = await db.pMCompletionReport.upsert({
    where: { workOrderId: id },
    create: {
      workOrderId: id,
      propertyCondition: propertyCondition ?? "GOOD",
      workCompleted,
      workNotCompleted,
      issuesFound: issuesFound ?? [],
      recommendations: recommendations ?? [],
      supervisorId: session.user.id,
      status: "PENDING_REVIEW",
    },
    update: {
      propertyCondition: propertyCondition ?? undefined,
      workCompleted,
      workNotCompleted,
      issuesFound: issuesFound ?? undefined,
      recommendations: recommendations ?? undefined,
      status: "PENDING_REVIEW",
    },
  });

  // Update booking status to REPORT_AVAILABLE
  await db.pMBooking.update({
    where: { id: workOrder.bookingId },
    data: { status: "REPORT_AVAILABLE" },
  });

  // Update work order completedAt
  await db.pMWorkOrder.update({
    where: { id },
    data: { completedAt: new Date(), supervisorNotes: supervisorNotes ?? undefined },
  });

  // Add status history
  await db.pMBookingStatusHistory.create({
    data: {
      bookingId: workOrder.bookingId,
      status: "REPORT_AVAILABLE",
      note: "Completion report generated",
      changedBy: session.user.id,
      changedAt: new Date(),
    },
  });

  // Notify PM company in-app
  await db.pMNotification.create({
    data: {
      companyId: workOrder.booking.companyId,
      bookingId: workOrder.bookingId,
      type: "REPORT_AVAILABLE",
      subject: "Completion Report Ready",
      body: `Your service report for work order ${workOrder.workOrderNumber} is now available.`,
      channel: "IN_APP",
      sentAt: new Date(),
    },
  });

  // Send email + SMS (non-blocking)
  sendPMReportReady({
    to: workOrder.booking.company.email,
    companyName: workOrder.booking.company.companyName,
    phone: workOrder.booking.company.phone ?? undefined,
    workOrderNumber: workOrder.workOrderNumber,
    propertyAddress: workOrder.booking.property?.address,
  }).catch(console.error);

  return NextResponse.json({ report });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const report = await db.pMCompletionReport.findUnique({ where: { workOrderId: id } });
  return NextResponse.json({ report });
}
