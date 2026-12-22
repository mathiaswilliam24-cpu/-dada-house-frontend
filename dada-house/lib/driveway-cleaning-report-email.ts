import { db } from "@/lib/db";
import { sendTrackedEmail } from "@/lib/customer-email";
import { renderDrivewayCleaningReportPdf } from "@/lib/pdf/driveway-cleaning-report";
import { generateReportToken, sendReportLinkSms } from "@/lib/report-sms-fallback";

export async function sendDrivewayCleaningReport(
  drivewayId: string,
  sentById: string,
  options: { overrideEmail: string | null }
) {
  const record = await db.drivewayPressureWash.findUnique({
    where: { id: drivewayId },
    include: { appointment: true },
  });
  if (!record) return;

  const appt = record.appointment;
  const toEmail = options.overrideEmail || appt.email;

  if (!toEmail && !appt.phone) return;

  let reportToken = record.reportToken;
  if (!reportToken) {
    reportToken = generateReportToken();
    await db.drivewayPressureWash.update({ where: { id: drivewayId }, data: { reportToken } });
  }

  if (toEmail) {
    const technician = record.technicianId
      ? await db.user.findUnique({ where: { id: record.technicianId }, select: { name: true } })
      : null;

    const pdfBuffer = await renderDrivewayCleaningReportPdf({
      reportNumber: `${appt.appointmentNumber}-DPW`,
      submittedAt: record.completedAt ?? record.createdAt,
      technicianName: technician?.name ?? null,
      customer: {
        name: appt.name,
        phone: appt.phone ?? "",
        address: appt.address ?? "",
        city: appt.city ?? "",
        zipCode: appt.zipCode ?? "",
      },
      surfaceType: (record.surfaceType as string[]) ?? [],
      overallCondition: record.overallCondition,
      stainTypes: (record.stainTypes as string[]) ?? [],
      mossOrAlgaeLevel: record.mossOrAlgaeLevel,
      beforePhotos: (record.beforePhotos as string[]) ?? [],
      pressureLevel: record.pressureLevel,
      nozzleType: record.nozzleType,
      chemicalsUsed: (record.chemicalsUsed as string[]) ?? [],
      areasWashed: (record.areasWashed as string[]) ?? [],
      additionalTreatment: (record.additionalTreatment as string[]) ?? [],
      afterPhotos: (record.afterPhotos as string[]) ?? [],
      conditionAfter: record.conditionAfter,
      surfaceRating: record.surfaceRating,
      remainingIssues: record.remainingIssues,
      damageFound: record.damageFound,
      findingNotes: record.findingNotes,
      recommendations: (record.recommendations as string[]) ?? [],
      recommendationsNotes: record.recommendationsNotes,
      customerNotes: record.customerNotes,
      technicianSignatureUrl: record.technicianSignatureUrl,
      customerSignatureUrl: record.customerSignatureUrl,
    });

    await sendTrackedEmail({
      to: toEmail,
      subject: `Your Driveway Pressure Wash Report — ${appt.appointmentNumber} · DADA HOUSE`,
      html: `
        <p>Hi ${appt.name},</p>
        <p>Thank you for choosing DADA HOUSE. Attached is the complete report from your driveway pressure washing service today.</p>
        ${record.damageFound ? `<p><strong>Important:</strong> Our technician noted some surface damage during the inspection. Please review the report for details and recommendations.</p>` : ""}
        <p>Questions? Call us at (844) 928-0875 or reply to this email.</p>
        <p>Best,<br/>The DADA HOUSE Team</p>
      `,
      customerId: appt.customerId,
      sentById,
      attachmentBuffers: [
        { filename: `Driveway-Pressure-Wash-Report-${appt.appointmentNumber}.pdf`, content: pdfBuffer },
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
      reportLabel: "Driveway Pressure Wash report",
      reportToken,
    });
  }

  await db.drivewayPressureWash.update({
    where: { id: drivewayId },
    data: { customerReportSentAt: new Date() },
  });
}
