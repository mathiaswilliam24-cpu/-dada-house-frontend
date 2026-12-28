import { NextRequest, NextResponse, after } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { z } from "zod";
import { resend, FROM_EMAIL } from "@/lib/resend";
import { sendSMS } from "@/lib/twilio";
import { sendTransactionalSms } from "@/lib/messaging";
import { statusUpdateHtml } from "@/lib/email-templates";
import { notifyCanceled } from "@/lib/dispatch-notify";
import { logJobEvent } from "@/lib/dispatch";
import { ctInstant } from "@/lib/dispatch-time";

/** Parses "3 PM – 5 PM" or "8 AM – 12 PM" → minutes after midnight for the start time. */
function windowStartMin(window: string | null | undefined): number {
  if (!window) return 9 * 60;
  const m = window.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
  if (!m) return 9 * 60;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return h * 60 + (m[2] ? Number(m[2]) : 0);
}

const updateSchema = z.object({
  status: z
    .enum(["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"])
    .optional(),
  notes: z.string().nullable().optional(),
  photos: z.array(z.string()).optional(),
  technicianId: z.string().nullable().optional(),
  eta: z.string().nullable().optional(),
  arrivalWindow: z.string().nullable().optional(),
  scheduledDate: z.string().nullable().optional(),
  sendSchedulingNotification: z.boolean().optional(),
  // Editable fields
  service:       z.string().optional(),
  subservice:    z.string().nullable().optional(),
  preferredDate: z.string().nullable().optional(),
  preferredTime: z.string().nullable().optional(),
  address:       z.string().optional(),
  city:          z.string().optional(),
  description:   z.string().nullable().optional(),
  name:          z.string().optional(),
  phone:         z.string().optional(),
  email:         z.string().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  const appt = await db.appointment.findUnique({
    where: { id },
    include: { invoice: true, notifications: true },
  });
  if (!appt) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(appt);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid data" }, { status: 400 });
  }

  const existing = await db.appointment.findUnique({ where: { id }, include: { assignments: { select: { technicianId: true } } } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Block IN_PROGRESS transition unless a signed contract exists for this appointment
  if (parsed.data.status === "IN_PROGRESS" && existing.status !== "IN_PROGRESS") {
    const signedContract = await db.smartContract.findFirst({
      where: { appointmentId: id, status: { in: ["SIGNED", "IN_PROGRESS", "COMPLETED"] } },
      select: { id: true },
    });
    if (!signedContract) {
      return NextResponse.json(
        { error: "A signed contract is required before starting this job.", requiresContract: true },
        { status: 409 }
      );
    }
  }

  const d = parsed.data;
  const technicianChanging =
    "technicianId" in d &&
    d.technicianId &&
    d.technicianId !== existing.technicianId;

  const updated = await db.appointment.update({
    where: { id },
    data: {
      ...(d.status          && { status: d.status }),
      ...(d.status === "CANCELLED" && existing.status !== "CANCELLED" && { techStatus: existing.technicianId ? "CANCELED" as const : null }),
      ...(d.notes           !== undefined && { notes: d.notes }),
      ...(d.photos          !== undefined && { photos: d.photos }),
      ...("technicianId" in d && { technicianId: d.technicianId }),
      ...(d.eta             && { eta: new Date(d.eta) }),
      ...("arrivalWindow" in d && { arrivalWindow: d.arrivalWindow }),
      ...(d.scheduledDate   && { scheduledStart: ctInstant(d.scheduledDate.slice(0, 10), windowStartMin(d.arrivalWindow)) }),
      ...(d.service         && { service: d.service }),
      ...("subservice"  in d && { subservice: d.subservice }),
      ...("preferredDate" in d && { preferredDate: d.preferredDate ? ctInstant(d.preferredDate.slice(0, 10), 720) : null }),
      ...("preferredTime" in d && { preferredTime: d.preferredTime }),
      ...(d.address         && { address: d.address }),
      ...(d.city            && { city: d.city }),
      ...("description" in d && { description: d.description }),
      ...(d.name            && { name: d.name }),
      ...(d.phone           !== undefined && { phone: d.phone }),
      ...(d.email           !== undefined && { email: d.email }),
    },
    include: { invoice: true },
  });

  if (technicianChanging && d.technicianId) {
    const techId = d.technicianId;
    after(async () => {
      const appt = updated;
      const dateStr = appt.preferredDate
        ? new Date(appt.preferredDate).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
        : "TBD";
      const timeStr = appt.preferredTime ?? "TBD";

      const [tech] = await Promise.all([
        db.user.findUnique({ where: { id: techId }, select: { phone: true, name: true } }),
      ]);

      await Promise.allSettled([
        // SMS → technician
        tech?.phone
          ? sendSMS(
              tech.phone,
              `DADA HOUSE — You have been scheduled for a job:\n` +
              `Job #${appt.appointmentNumber}\n` +
              `Service: ${appt.service}${appt.subservice ? ` — ${appt.subservice}` : ""}\n` +
              `Customer: ${appt.name}\n` +
              `Address: ${appt.address}, ${appt.city}\n` +
              `Date: ${dateStr} at ${timeStr}` +
              (appt.notes ? `\nNotes: ${appt.notes}` : "")
            )
          : Promise.resolve(),

        // SMS → client (logged to MessageThread)
        appt.phone
          ? sendTransactionalSms(
              appt.phone,
              `DADA HOUSE: Great news! A technician has been assigned to your appointment #${appt.appointmentNumber}.\n` +
              `Service: ${appt.service}\n` +
              `Date: ${dateStr} at ${timeStr}\n` +
              `Questions? Call us: (844) 928-0875`
            )
          : Promise.resolve(),
      ]);
    });
  }

  // Scheduling notification — triggered by "Confirm & Notify Client" button
  if (d.sendSchedulingNotification && d.scheduledDate && d.arrivalWindow) {
    const appt = updated;
    const dateStr = ctInstant(d.scheduledDate.slice(0, 10), 9 * 60).toLocaleDateString("en-US", {
      timeZone: "America/New_York", weekday: "long", month: "long", day: "numeric", year: "numeric",
    });
    const window = d.arrivalWindow;

    after(async () => {
      const emailHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f0f2f5;font-family:'Helvetica Neue',Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f2f5;padding:32px 16px">
<tr><td align="center">
<table width="100%" style="max-width:600px;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.10)">
  <tr><td style="background:linear-gradient(135deg,#0A1628 0%,#1B3FA8 60%,#F97316 100%);padding:28px 36px;text-align:center">
    <h1 style="margin:0;color:#fff;font-size:28px;font-weight:900">DADA HOUSE</h1>
    <p style="margin:6px 0 0;color:rgba(255,255,255,.65);font-size:12px">Your appointment is confirmed</p>
  </td></tr>
  <tr><td style="padding:32px 36px;color:#374151;font-size:15px;line-height:1.75">
    <p style="margin:0 0 16px">Hi <strong>${appt.name}</strong>,</p>
    <p style="margin:0 0 24px">Great news! Your appointment has been scheduled. Here are your details:</p>
    <table width="100%" style="background:#F9FAFB;border-radius:12px;padding:20px;border:1px solid #E5E7EB;margin-bottom:24px">
      <tr><td style="padding:6px 0;color:#6B7280;font-size:13px;width:40%">Service</td><td style="padding:6px 0;font-weight:600;font-size:13px">${appt.service}${appt.subservice ? ` — ${appt.subservice}` : ""}</td></tr>
      <tr><td style="padding:6px 0;color:#6B7280;font-size:13px">Job #</td><td style="padding:6px 0;font-weight:600;font-size:13px">${appt.appointmentNumber}</td></tr>
      <tr><td style="padding:6px 0;color:#6B7280;font-size:13px">Date</td><td style="padding:6px 0;font-weight:700;font-size:13px;color:#1B3FA8">${dateStr}</td></tr>
      <tr><td style="padding:6px 0;color:#6B7280;font-size:13px">Arrival Window</td><td style="padding:6px 0;font-weight:700;font-size:13px;color:#F97316">${window}</td></tr>
      <tr><td style="padding:6px 0;color:#6B7280;font-size:13px">Address</td><td style="padding:6px 0;font-weight:600;font-size:13px">${appt.address}, ${appt.city}</td></tr>
    </table>
    <p style="margin:0 0 16px;color:#6B7280;font-size:13px">Our technician will arrive within the window above. You will receive an SMS when they are on their way.</p>
    <p style="margin:0 0 8px">Questions? We're here 24/7:</p>
    <p style="margin:0"><a href="tel:+18449280875" style="color:#F97316;font-weight:700;text-decoration:none">(844) 928-0875</a></p>
  </td></tr>
  <tr><td style="background:#0A1628;padding:20px 36px;text-align:center">
    <p style="margin:0;color:rgba(255,255,255,.5);font-size:11px">© 2026 DADA HOUSE · TX · NC · MD</p>
  </td></tr>
</table>
</td></tr></table></body></html>`;

      await Promise.allSettled([
        appt.email
          ? resend.emails.send({
              from: `DADA HOUSE <${FROM_EMAIL}>`,
              to: appt.email,
              replyTo: process.env.GMAIL_IMAP_USER || "sarah.dadahouse2026@gmail.com",
              subject: `✅ Appointment Confirmed — ${dateStr} (${window})`,
              html: emailHtml,
            }).catch(console.error)
          : Promise.resolve(),

        appt.phone
          ? sendTransactionalSms(
              appt.phone,
              `Hi ${appt.name.split(" ")[0]}! 👋\n\n` +
              `DADA HOUSE has confirmed your appointment:\n\n` +
              `🔧 Service: ${appt.service}${appt.subservice ? ` — ${appt.subservice}` : ""}\n` +
              `📋 Job #${appt.appointmentNumber}\n` +
              `📅 Date: ${dateStr}\n` +
              `🕐 Arrival window: ${window}\n` +
              `📍 Address: ${appt.address}, ${appt.city}\n\n` +
              `Our technician will arrive within the window above. You'll receive another message when they're on their way.\n\n` +
              `Questions or concerns? Call or text us anytime:\n` +
              `📞 (844) 928-0875\n\n` +
              `Thank you for choosing DADA HOUSE! 🏠`
            ).catch(console.error)
          : Promise.resolve(),
      ]);
    });
  }

  if (d.status === "CANCELLED" && existing.status !== "CANCELLED") {
    const techIds = [existing.technicianId, ...existing.assignments.map((a) => a.technicianId)].filter((x): x is string => !!x);
    await logJobEvent({ appointmentId: id, type: "CANCELED", message: "Canceled by admin", fromValue: existing.status, toValue: "CANCELLED", userId: auth.id, userName: auth.name ?? null }).catch(console.error);
    after(() => notifyCanceled(id, techIds, { by: "staff", userId: auth.id }).catch(console.error));
  } else if (parsed.data.status && parsed.data.status !== existing.status) {
    after(async () => {
      await Promise.allSettled([
        resend.emails
          .send({
            from: FROM_EMAIL,
            to: updated.email,
            subject: `DADA HOUSE — Appointment #${updated.appointmentNumber} Update`,
            html: statusUpdateHtml({
              appointmentNumber: updated.appointmentNumber,
              name: updated.name,
              status: updated.status,
              notes: updated.notes ?? undefined,
            }),
          })
          .catch(console.error),

        updated.phone
          ? sendTransactionalSms(
              updated.phone,
              `DADA HOUSE: Your appointment #${updated.appointmentNumber} status: ${updated.status.replace("_", " ")}. ${updated.notes ? updated.notes : ""}`
            ).catch(console.error)
          : Promise.resolve(),
      ]);
    });
  }

  return NextResponse.json(updated);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  await db.appointment.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
