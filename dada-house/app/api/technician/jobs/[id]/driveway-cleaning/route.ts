import { NextRequest, NextResponse, after } from "next/server";
import { requireTechnician } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getMissingDrivewayFields } from "@/lib/driveway-cleaning-fields";
import { sendDrivewayCleaningReport } from "@/lib/driveway-cleaning-report-email";

export const dynamic = "force-dynamic";

const ALLOWED_FIELDS = [
  "surfaceType", "totalSqFt", "numberOfAreas", "areaDescriptions",
  "overallCondition", "stainTypes", "mossOrAlgaeLevel", "cracksDamage", "cracksDamageNotes", "beforeNotes",
  "beforePhotos",
  "pressureLevel", "nozzleType", "chemicalsUsed", "chemicalNotes",
  "areasWashed", "additionalTreatment",
  "afterPhotos",
  "conditionAfter", "surfaceRating", "remainingIssues",
  "damageFound", "findingNotes",
  "recommendations", "recommendationsNotes",
  "customerPresent", "workExplained", "customerNotes",
  "technicianSignatureUrl", "customerSignatureUrl",
];

function pickAllowed(body: Record<string, unknown>) {
  const data: Record<string, unknown> = {};
  for (const key of ALLOWED_FIELDS) {
    if (key in body) data[key] = body[key];
  }
  return data;
}

async function findAppointment(id: string, auth: { id: string; role: string }) {
  const staffRoles = ["ADMIN", "SUPER_ADMIN"];
  return db.appointment.findFirst({
    where: { id, technicianId: staffRoles.includes(auth.role) ? undefined : auth.id },
    select: { id: true },
  });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireTechnician(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;
  const record = await db.drivewayPressureWash.findUnique({ where: { appointmentId: id } });
  return NextResponse.json({ record });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireTechnician(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;
  const appointment = await findAppointment(id, auth);
  if (!appointment) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json();
  const data = pickAllowed(body);
  const record = await db.drivewayPressureWash.upsert({
    where: { appointmentId: id },
    create: { appointmentId: id, technicianId: auth.id, ...data },
    update: data,
  });
  return NextResponse.json({ record });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireTechnician(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;
  const body = await req.json();
  const appointment = await findAppointment(id, auth);
  if (!appointment) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const record = await db.drivewayPressureWash.findUnique({ where: { appointmentId: id } });
  if (!record) return NextResponse.json({ error: "Save the form before completing it." }, { status: 400 });

  if (body.action === "complete") {
    const missing = getMissingDrivewayFields({
      overallCondition: record.overallCondition,
      beforePhotos: (record.beforePhotos as string[]) ?? [],
      afterPhotos: (record.afterPhotos as string[]) ?? [],
      areasWashed: (record.areasWashed as string[]) ?? [],
      conditionAfter: record.conditionAfter,
    });
    if (missing.length > 0) return NextResponse.json({ error: "Form incomplete", missing }, { status: 400 });

    const updated = await db.drivewayPressureWash.update({
      where: { appointmentId: id },
      data: { completedAt: new Date() },
    });
    const appt = await db.appointment.findUnique({ where: { id }, select: { email: true } });
    if (appt?.email) {
      after(() => sendDrivewayCleaningReport(updated.id, auth.id, { overrideEmail: null }).catch(console.error));
    }
    return NextResponse.json({ record: updated });
  }

  if (body.action === "send-report") {
    const overrideEmail: string | null = typeof body.email === "string" && body.email.trim() ? body.email.trim() : null;
    if (!record.completedAt) return NextResponse.json({ error: "Complete the form before sending the report." }, { status: 400 });
    after(() => sendDrivewayCleaningReport(record.id, auth.id, { overrideEmail }).catch(console.error));
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
