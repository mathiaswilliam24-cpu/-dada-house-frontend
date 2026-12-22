import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { nextCallNumber } from "@/lib/dispatch";
import crypto from "crypto";
import { parseDateInput } from "@/lib/dates";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id: rawId } = await params;
  const id = decodeURIComponent(rawId);
  const body = await req.json();
  const { name, phone, email, service, subservice, address, city, preferredDate, preferredTime, description, status, notes, photos } = body;

  if (!service || !name) {
    return NextResponse.json({ error: "Name and service are required" }, { status: 400 });
  }

  const VALID_STATUSES = ["PENDING","CONFIRMED","IN_PROGRESS","COMPLETED","CANCELLED"];

  // For walk-in clients (appt: prefix) there is no user row — create without userId
  const isWalkIn = id.startsWith("appt:");
  if (!isWalkIn) {
    const user = await db.user.findUnique({ where: { id }, select: { id: true } });
    if (!user) return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  const appointment = await db.appointment.create({
    data: {
      appointmentNumber: await nextCallNumber(),
      userId: isWalkIn ? null : id,
      name,
      phone: phone || "",
      email: email || "",
      service,
      subservice: subservice || null,
      address: address || "",
      city: city || "Houston",
      preferredDate: parseDateInput(preferredDate),
      preferredTime: preferredTime || null,
      description: description || null,
      notes: notes || null,
      photos: Array.isArray(photos) ? photos : [],
      source: "admin",
      status: VALID_STATUSES.includes(status) ? status : "CONFIRMED",
      confirmationToken: crypto.randomBytes(32).toString("hex"),
    },
  });

  return NextResponse.json({ appointment }, { status: 201 });
}
