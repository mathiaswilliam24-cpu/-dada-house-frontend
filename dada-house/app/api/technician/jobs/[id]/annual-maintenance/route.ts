import { NextRequest, NextResponse, after } from "next/server";
import { requireTechnician } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getOpenAI } from "@/lib/openai";
import { sendAnnualMaintenanceReport } from "@/lib/annual-maintenance-report-email";
import { generateReportToken } from "@/lib/report-sms-fallback";

export const dynamic = "force-dynamic";

const DATA_FIELDS = ["propertyData", "exteriorWashing", "acCleaning", "gutterCleaning", "drivewayCleaning", "finalInspection"];

function pickAllowed(body: Record<string, unknown>) {
  const data: Record<string, unknown> = {};
  for (const key of DATA_FIELDS) {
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

  const record = await db.annualMaintenanceForm.findUnique({ where: { appointmentId: id } });
  const job = await db.appointment.findUnique({
    where: { id },
    select: {
      appointmentNumber: true, name: true, email: true, phone: true,
      address: true, city: true, zipCode: true, service: true,
      preferredDate: true, technician: { select: { name: true } },
    },
  });
  return NextResponse.json({ record, job });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireTechnician(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;
  const appointment = await findAppointment(id, auth);
  if (!appointment) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const data = pickAllowed(body);

  const record = await db.annualMaintenanceForm.upsert({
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

  const record = await db.annualMaintenanceForm.findUnique({ where: { appointmentId: id } });
  if (!record) return NextResponse.json({ error: "Save the form before completing it." }, { status: 400 });

  if (body.action === "complete") {
    const updated = await db.annualMaintenanceForm.update({
      where: { appointmentId: id },
      data: { completedAt: new Date() },
    });
    return NextResponse.json({ record: updated });
  }

  if (body.action === "generate-report") {
    const job = await db.appointment.findUnique({
      where: { id },
      select: { appointmentNumber: true, name: true, address: true, city: true, service: true, preferredDate: true, technician: { select: { name: true } } },
    });

    const prompt = buildReportPrompt(job, record);
    try {
      const openai = getOpenAI();
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a professional report writer for DADA HOUSE, a home services company in Houston. Write clear, professional, factual reports based ONLY on the technician's answers. Never invent work, results, or issues that aren't in the form. Use American English. Be concise and professional.",
          },
          { role: "user", content: prompt },
        ],
        max_tokens: 1800,
        temperature: 0.3,
      });

      const reportDraft = completion.choices[0]?.message?.content ?? "";
      await db.annualMaintenanceForm.update({
        where: { appointmentId: id },
        data: { reportDraft },
      });
      return NextResponse.json({ reportDraft });
    } catch (err) {
      console.error("OpenAI error:", err);
      return NextResponse.json({ error: "Failed to generate report" }, { status: 500 });
    }
  }

  if (body.action === "save-report") {
    const { reportDraft } = body;
    await db.annualMaintenanceForm.update({
      where: { appointmentId: id },
      data: { reportDraft: typeof reportDraft === "string" ? reportDraft : undefined },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "send-report") {
    const overrideEmail: string | null = typeof body.email === "string" && body.email.trim() ? body.email.trim() : null;
    const selectedPhotos: string[] = Array.isArray(body.selectedPhotos) ? body.selectedPhotos : [];

    if (!record.completedAt) {
      return NextResponse.json({ error: "Complete the form before sending the report." }, { status: 400 });
    }

    let reportToken = record.reportToken;
    if (!reportToken) {
      reportToken = generateReportToken();
      await db.annualMaintenanceForm.update({ where: { appointmentId: id }, data: { reportToken } });
    }

    after(() =>
      sendAnnualMaintenanceReport(record.id, auth.id, { overrideEmail, selectedPhotos }).catch(console.error)
    );

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

function buildReportPrompt(
  job: { appointmentNumber: string; name: string; address: string; city: string; service: string; preferredDate: Date | null; technician: { name: string | null } | null } | null,
  record: { exteriorWashing: unknown; acCleaning: unknown; gutterCleaning: unknown; drivewayCleaning: unknown; finalInspection: unknown }
): string {
  return `Write a professional Annual Home Maintenance Report for DADA HOUSE.

Customer: ${job?.name ?? "Customer"}
Address: ${job?.address ?? ""}, ${job?.city ?? ""}
Job #: ${job?.appointmentNumber ?? ""}
Date: ${job?.preferredDate ? new Date(job.preferredDate).toLocaleDateString("en-US") : new Date().toLocaleDateString("en-US")}
Technician: ${job?.technician?.name ?? "DADA HOUSE Technician"}

FORM DATA:
${JSON.stringify({ exteriorWashing: record.exteriorWashing, acCleaning: record.acCleaning, gutterCleaning: record.gutterCleaning, drivewayCleaning: record.drivewayCleaning, finalInspection: record.finalInspection }, null, 2)}

Write the report in 4 clearly titled sections:
1. Exterior House Washing — Siding & Façade
2. AC System Cleaning — Condenser Coils
3. Gutter Cleaning — Full Clear-Out
4. Driveway Cleaning — Pressure Washing

For each section that was performed, write 2–4 sentences summarizing: initial condition, work performed, final result, any issues found, and recommendations. If a service was not scheduled for this visit, write one sentence noting that.

End with a brief "Overall Summary" paragraph. Keep a professional, factual, customer-friendly tone. Never invent data not present in the form.`;
}
