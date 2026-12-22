import { db } from "@/lib/db";
import { sendTrackedEmail } from "@/lib/customer-email";
import { renderGutterCleaningReportPdf } from "@/lib/pdf/gutter-cleaning-report";
import { generateReportToken, sendReportLinkSms } from "@/lib/report-sms-fallback";

export async function sendGutterCleaningReport(
  gutterCleaningId: string,
  sentById: string,
  options: { overrideEmail: string | null }
) {
  const record = await db.gutterCleaning.findUnique({
    where: { id: gutterCleaningId },
    include: { appointment: true },
  });
  if (!record) return;

  const appt = record.appointment;
  const toEmail = options.overrideEmail || appt.email;

  if (!toEmail && !appt.phone) return;

  let reportToken = record.reportToken;
  if (!reportToken) {
    reportToken = generateReportToken();
    await db.gutterCleaning.update({ where: { id: gutterCleaningId }, data: { reportToken } });
  }

  if (toEmail) {
    const technician = record.technicianId
      ? await db.user.findUnique({ where: { id: record.technicianId }, select: { name: true } })
      : null;

    const pdfBuffer = await renderGutterCleaningReportPdf({
      reportNumber: `${appt.appointmentNumber}-GC`,
      submittedAt: record.completedAt ?? record.createdAt,
      technicianName: technician?.name ?? null,
      customer: {
        name: appt.name,
        phone: appt.phone ?? "",
        address: appt.address ?? "",
        city: appt.city ?? "",
        zipCode: appt.zipCode ?? "",
      },
      propertyType: record.propertyType,
      stories: record.stories,
      gutterCondition: record.gutterCondition,
      debrisLevel: record.debrisLevel,
      debrisType: (record.debrisType as string[]) ?? [],
      gutterGuardsPresent: record.gutterGuardsPresent,
      moistureOrMold: record.moistureOrMold,
      beforePhotos: (record.beforePhotos as string[]) ?? [],
      workPerformed: (record.workPerformed as string[]) ?? [],
      debrisDisposal: record.debrisDisposal,
      afterPhotos: (record.afterPhotos as string[]) ?? [],
      conditionAfter: record.conditionAfter,
      flowTest: record.flowTest,
      remainingIssues: record.remainingIssues,
      structuralFindings: (record.structuralFindings as string[]) ?? [],
      fasciaCondition: record.fasciaCondition,
      soffitCondition: record.soffitCondition,
      recommendations: (record.recommendations as string[]) ?? [],
      recommendationsNotes: record.recommendationsNotes,
      technicianNotes: record.customerNotes,
      technicianSignatureUrl: record.technicianSignatureUrl,
      customerSignatureUrl: record.customerSignatureUrl,
    });

    const hasFindings = ((record.structuralFindings as string[]) ?? []).length > 0;
    const hasRecs = ((record.recommendations as string[]) ?? []).length > 0;

    await sendTrackedEmail({
      to: toEmail,
      subject: `Your Gutter Cleaning Report — ${appt.appointmentNumber} · DADA HOUSE`,
      html: `
        <p>Hi ${appt.name},</p>
        <p>Thank you for choosing DADA HOUSE. Attached is the complete report from your gutter cleaning service today.</p>
        ${hasFindings ? `<p><strong>Important:</strong> Our technician identified some structural issues with your gutters or surrounding components. Please see the report for details and recommendations.</p>` : ""}
        ${hasRecs ? `<p>We have also included some recommendations to help maintain your gutters in top condition.</p>` : ""}
        <p>Questions? Call us at (844) 928-0875 or reply to this email.</p>
        <p>Best,<br/>The DADA HOUSE Team</p>
      `,
      customerId: appt.customerId,
      sentById,
      attachmentBuffers: [
        { filename: `Gutter-Cleaning-Report-${appt.appointmentNumber}.pdf`, content: pdfBuffer },
      ],
    });

    if (options.overrideEmail && !appt.email) {
      await db.appointment.update({
        where: { id: appt.id },
        data: { email: options.overrideEmail },
      });
    }
  } else if (appt.phone) {
    await sendReportLinkSms({
      phone: appt.phone,
      sentById,
      customerName: appt.name,
      reportLabel: "Gutter Cleaning report",
      reportToken,
    });
  }

  await db.gutterCleaning.update({
    where: { id: gutterCleaningId },
    data: { customerReportSentAt: new Date() },
  });
}
