import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { sendPMTeamEnRoute } from "@/lib/pm-emails";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") return null;
  return session.user.id;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const adminId = await requireAdmin();
  if (!adminId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const workOrder = await db.pMWorkOrder.findUnique({
    where: { id },
    include: {
      booking: {
        include: {
          company: { select: { companyName: true, email: true } },
          property: true,
          package: true,
        },
      },
      tasks: { orderBy: { sortOrder: "asc" } },
      photos: { orderBy: { uploadedAt: "desc" } },
      additionalWork: true,
      completionReport: true,
    },
  });

  if (!workOrder) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ workOrder });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const adminId = await requireAdmin();
  if (!adminId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const { action, leadTechId, assignedTeam, supervisorNotes, laborCost, materialCost, travelCost, otherCost } = body;

  const workOrder = await db.pMWorkOrder.findUnique({
    where: { id },
    include: {
      booking: {
        include: {
          company: { select: { email: true, companyName: true, phone: true } },
          property: { select: { address: true } },
        },
      },
    },
  });
  if (!workOrder) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (action === "checkin") {
    const updated = await db.pMWorkOrder.update({
      where: { id },
      data: {
        checkInAt: new Date(),
        startedAt: new Date(),
      },
    });
    await db.pMBooking.update({
      where: { id: workOrder.bookingId },
      data: {
        status: "IN_PROGRESS",
        statusHistory: {
          create: { status: "IN_PROGRESS", changedBy: adminId, note: "Team checked in" },
        },
      },
    });
    // Send "team en route" email + SMS (non-blocking)
    sendPMTeamEnRoute({
      to: workOrder.booking.company.email,
      companyName: workOrder.booking.company.companyName,
      phone: workOrder.booking.company.phone ?? undefined,
      workOrderNumber: workOrder.workOrderNumber,
      propertyAddress: workOrder.booking.property?.address,
    }).catch(console.error);
    return NextResponse.json({ workOrder: updated });
  }

  if (action === "checkout") {
    const updated = await db.pMWorkOrder.update({
      where: { id },
      data: { checkOutAt: new Date() },
    });
    await db.pMBooking.update({
      where: { id: workOrder.bookingId },
      data: {
        status: "QUALITY_INSPECTION",
        statusHistory: {
          create: { status: "QUALITY_INSPECTION", changedBy: adminId, note: "Team checked out — pending QC" },
        },
      },
    });
    return NextResponse.json({ workOrder: updated });
  }

  if (action === "assign") {
    const updated = await db.pMWorkOrder.update({
      where: { id },
      data: {
        leadTechId: leadTechId ?? undefined,
        assignedTeam: assignedTeam ?? undefined,
      },
    });
    return NextResponse.json({ workOrder: updated });
  }

  if (action === "update_costs") {
    const updated = await db.pMWorkOrder.update({
      where: { id },
      data: {
        laborCost: laborCost ?? undefined,
        materialCost: materialCost ?? undefined,
        travelCost: travelCost ?? undefined,
        otherCost: otherCost ?? undefined,
        supervisorNotes: supervisorNotes ?? undefined,
      },
    });
    return NextResponse.json({ workOrder: updated });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
