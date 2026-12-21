import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { resend, FROM_EMAIL } from "@/lib/resend";
import OpenAI from "openai";

export const dynamic = "force-dynamic";

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
}

// GET — generate AI draft message for the completion report
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  const appt = await db.appointment.findUnique({ where: { id } });
  if (!appt) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!process.env.OPENAI_API_KEY) {
    const fallback = `Hi ${appt.name.split(" ")[0]}, great news! Your ${appt.service} at ${appt.address} has been completed. Our technician has finished the work and cleaned up the area. Thank you for choosing DADA HOUSE!`;
    return NextResponse.json({ message: fallback });
  }

  const ai = getOpenAI();
  const completion = await ai.chat.completions.create({
    model: "gpt-4o",
    max_tokens: 120,
    messages: [
      {
        role: "system",
        content: `You write short, warm, professional completion messages for a home services company called DADA HOUSE. 2-3 sentences max. Be specific about the service done. No subject line. Start directly with "Hi [FirstName]!".`,
      },
      {
        role: "user",
        content: `Service: ${appt.service}${appt.subservice ? ` — ${appt.subservice}` : ""}. Customer: ${appt.name}. Address: ${appt.address}, ${appt.city}.${appt.notes ? ` Notes: ${appt.notes}` : ""} Write the completion message.`,
      },
    ],
  });

  const message = completion.choices[0]?.message?.content?.trim() ?? "";
  return NextResponse.json({ message });
}

// POST — send completion report email to client
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  const { message, selectedPhotos } = await req.json() as { message: string; selectedPhotos: string[] };

  const appt = await db.appointment.findUnique({ where: { id } });
  if (!appt) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!appt.email) return NextResponse.json({ error: "Client has no email address" }, { status: 400 });

  const completedDate = new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });

  const photosHtml = selectedPhotos.length > 0
    ? `<tr><td style="padding:0 36px 24px">
        <p style="margin:0 0 12px;font-weight:700;font-size:14px;color:#374151">📸 Photos</p>
        <table width="100%" cellpadding="4" cellspacing="0">
          <tr>${selectedPhotos.map((url, i) =>
            `<td width="50%" style="padding:4px"><img src="${url}" alt="Photo ${i + 1}" style="width:100%;border-radius:8px;border:1px solid #E5E7EB;display:block"></td>${(i + 1) % 2 === 0 && i + 1 < selectedPhotos.length ? "</tr><tr>" : ""}`
          ).join("")}</tr>
        </table>
      </td></tr>`
    : "";

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f0f2f5;font-family:'Helvetica Neue',Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f2f5;padding:32px 16px">
<tr><td align="center">
<table width="100%" style="max-width:600px;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.10)">
  <tr><td style="background:linear-gradient(135deg,#0A1628 0%,#1B3FA8 60%,#F97316 100%);padding:28px 36px;text-align:center">
    <h1 style="margin:0;color:#fff;font-size:28px;font-weight:900">DADA HOUSE</h1>
    <p style="margin:6px 0 0;color:rgba(255,255,255,.65);font-size:12px">✅ Service Completed</p>
  </td></tr>
  <tr><td style="padding:32px 36px 24px;color:#374151;font-size:15px;line-height:1.75">
    <p style="margin:0 0 20px;white-space:pre-line">${message}</p>
    <table width="100%" style="background:#F9FAFB;border-radius:12px;padding:16px;border:1px solid #E5E7EB;margin-bottom:0;font-size:13px">
      <tr><td style="padding:4px 0;color:#6B7280;width:40%">Service</td><td style="padding:4px 0;font-weight:600">${appt.service}${appt.subservice ? ` — ${appt.subservice}` : ""}</td></tr>
      <tr><td style="padding:4px 0;color:#6B7280">Job #</td><td style="padding:4px 0;font-weight:600">${appt.appointmentNumber}</td></tr>
      <tr><td style="padding:4px 0;color:#6B7280">Completed</td><td style="padding:4px 0;font-weight:600;color:#059669">${completedDate}</td></tr>
      <tr><td style="padding:4px 0;color:#6B7280">Address</td><td style="padding:4px 0;font-weight:600">${appt.address}, ${appt.city}</td></tr>
    </table>
  </td></tr>
  ${photosHtml}
  <tr><td style="padding:0 36px 32px;text-align:center">
    <a href="tel:+18449280875" style="display:inline-block;background:#F97316;color:#fff;text-decoration:none;font-size:15px;font-weight:900;padding:14px 32px;border-radius:12px">
      Questions? Call (844) 928-0875
    </a>
  </td></tr>
  <tr><td style="background:#0A1628;padding:20px 36px;text-align:center">
    <p style="margin:0 0 4px;color:rgba(255,255,255,.9);font-size:12px;font-weight:700">DADA HOUSE · TX · NC · MD</p>
    <p style="margin:0;color:rgba(255,255,255,.4);font-size:11px">Thank you for trusting us with your home.</p>
  </td></tr>
</table>
</td></tr></table></body></html>`;

  const { error } = await resend.emails.send({
    from: `DADA HOUSE <${FROM_EMAIL}>`,
    to: appt.email,
    replyTo: process.env.GMAIL_IMAP_USER || "sarah.dadahouse2026@gmail.com",
    subject: `✅ Job Completed — ${appt.service} · Job #${appt.appointmentNumber}`,
    html,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 502 });
  }

  // Mark as completed
  await db.appointment.update({
    where: { id },
    data: { status: "COMPLETED" },
  });

  return NextResponse.json({ ok: true });
}
