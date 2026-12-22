import { db } from "@/lib/db";
import { sendTrackedEmail } from "@/lib/customer-email";

export async function sendAnnualMaintenanceReport(
  formId: string,
  sentById: string,
  options: { overrideEmail: string | null; selectedPhotos: string[] }
) {
  const record = await db.annualMaintenanceForm.findUnique({
    where: { id: formId },
    include: { appointment: true },
  });
  if (!record) return;

  const appt = record.appointment;
  const toEmail = options.overrideEmail || appt.email;
  if (!toEmail) return;

  const reportText = record.reportDraft ?? "No report generated.";
  const selectedPhotos = options.selectedPhotos;

  const photoHtml = selectedPhotos.length > 0
    ? `<br/><p style="font-weight:bold">Photos from this visit:</p>
       <div style="display:flex;flex-wrap:wrap;gap:8px">
         ${selectedPhotos.map(url => `<img src="${url}" style="width:200px;height:150px;object-fit:cover;border-radius:8px" />`).join("")}
       </div>`
    : "";

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:700px;margin:0 auto">
      <div style="background:#0A1628;padding:24px;border-radius:8px 8px 0 0">
        <h1 style="color:#ffffff;margin:0;font-size:20px">DADA HOUSE</h1>
        <p style="color:#93C5FD;margin:4px 0 0;font-size:13px">Annual Home Maintenance Report</p>
      </div>
      <div style="padding:24px;background:#f9fafb;border:1px solid #e5e7eb;border-top:none">
        <p>Hi ${appt.name},</p>
        <p>Thank you for choosing DADA HOUSE for your Annual Home Maintenance.
        Please find below the complete report from today's visit.</p>
        <div style="background:white;border:1px solid #e5e7eb;border-radius:8px;padding:20px;white-space:pre-wrap;font-size:14px;line-height:1.6">
${reportText}
        </div>
        ${photoHtml}
        <p style="margin-top:24px">Questions? Call us at <strong>(844) 928-0875</strong> or reply to this email.</p>
        <p>Best regards,<br/><strong>The DADA HOUSE Team</strong></p>
      </div>
      <div style="background:#f3f4f6;padding:12px 24px;border-radius:0 0 8px 8px;border:1px solid #e5e7eb;border-top:none">
        <p style="margin:0;font-size:11px;color:#9ca3af">DADA HOUSE · Houston, TX · (844) 928-0875 · service@dada-house.com</p>
      </div>
    </div>
  `;

  await sendTrackedEmail({
    to: toEmail,
    subject: `Your Annual Home Maintenance Report — ${appt.appointmentNumber} · DADA HOUSE`,
    html,
    customerId: appt.customerId,
    sentById,
  });

  if (options.overrideEmail && !appt.email) {
    await db.appointment.update({ where: { id: appt.id }, data: { email: options.overrideEmail } });
  }

  await db.annualMaintenanceForm.update({
    where: { id: formId },
    data: { reportSentAt: new Date() },
  });
}
