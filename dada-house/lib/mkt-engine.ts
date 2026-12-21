/**
 * PM Marketing Automation Engine
 *
 * - scheduleSequenceEmails: queues all future emails + SMS for an enrollment
 * - processEmailQueue: sends due emails (called by cron)
 * - processSmsQueue: sends due SMS (called by cron)
 * - stopEnrollment: cancels all pending queue items for an enrollment
 * - stopAllEnrollmentsByCompany: called when company registers
 */

import { db } from "@/lib/db";
import { resend, FROM_EMAIL } from "@/lib/resend";
import { sendSMS } from "@/lib/twilio";
import { resolveVariables, wrapEmail } from "@/app/api/admin/mkt/campaigns/route";

type Step = {
  id: string;
  stepNumber: number;
  stepType?: string | null;
  subject: string | null;
  htmlContent: string | null;
  smsContent?: string | null;
  delayDays: number;
  sendHour: number;
};

export async function scheduleSequenceEmails(
  enrollmentId: string,
  companyId: string,
  steps: Step[]
) {
  const company = await db.mktCompany.findUnique({
    where: { id: companyId },
    include: { contacts: { where: { isPrimary: true }, take: 1 } },
  });
  if (!company) return;

  const primary = company.contacts[0];

  // Cancel any previous pending items for this enrollment
  await Promise.all([
    db.mktEmailQueue.updateMany({ where: { enrollmentId, status: "PENDING" }, data: { status: "CANCELLED" } }),
    db.mktSmsQueue.updateMany({ where: { enrollmentId, status: "PENDING" }, data: { status: "CANCELLED" } }),
  ]);

  const now = new Date();

  for (const step of steps) {
    const scheduledAt = new Date(now);
    scheduledAt.setDate(scheduledAt.getDate() + step.delayDays);
    scheduledAt.setHours(step.sendHour, 0, 0, 0);

    if (step.stepType === "SMS") {
      if (!primary?.phone) continue; // no phone — skip SMS step
      const body = step.smsContent ?? `DADA HOUSE: We'd love to help with your property. Call (844) 928-0875. Reply STOP to opt out.`;
      await db.mktSmsQueue.create({
        data: { enrollmentId, stepId: step.id, recipientPhone: primary.phone, companyId, body, scheduledAt, status: "PENDING" },
      });
    } else {
      if (!primary?.email) continue;
      await db.mktEmailQueue.create({
        data: {
          enrollmentId, stepId: step.id,
          recipientEmail: primary.email,
          recipientName: [primary.firstName, primary.lastName].filter(Boolean).join(" ") || undefined,
          companyId,
          subject: step.subject ?? "DADA HOUSE — Make-Ready Services",
          htmlContent: step.htmlContent ?? "",
          scheduledAt, status: "PENDING",
        },
      });
    }
  }
}

export async function processEmailQueue(): Promise<{ sent: number; failed: number; skipped: number }> {
  const now = new Date();
  const baseUrl = (process.env.NEXTAUTH_URL ?? "https://dada-house.com").replace("localhost:3000", "dada-house.com");

  const dueItems = await db.mktEmailQueue.findMany({
    where: { status: "PENDING", scheduledAt: { lte: now } },
    take: 50, // batch limit
    orderBy: { scheduledAt: "asc" },
    include: {
      enrollment: {
        include: {
          sequence: true,
          company: { include: { contacts: { where: { isPrimary: true }, take: 1 } } },
        },
      },
    },
  });

  let sent = 0, failed = 0, skipped = 0;

  for (const item of dueItems) {
    try {
      const enrollment = item.enrollment;
      if (!enrollment) { await skip(item.id, "No enrollment"); skipped++; continue; }

      const company = enrollment.company;
      const sequence = enrollment.sequence;

      // ── Stop conditions ──────────────────────────────────────────────────
      // 1. Enrollment is no longer active
      if (enrollment.status !== "ACTIVE") { await skip(item.id, "Enrollment not active"); skipped++; continue; }

      // 2. Conversion goal already achieved (e.g. company registered)
      if (sequence.conversionGoal === "REGISTER" && company.pmCompanyId) {
        await stopEnrollment(enrollment.id, "CONVERTED");
        await skip(item.id, "Already registered");
        skipped++; continue;
      }

      // 3. Primary contact suppressed or unsubscribed
      const primary = company.contacts[0];
      if (!primary?.email) { await skip(item.id, "No email"); skipped++; continue; }

      const suppressed = await db.mktSuppression.findUnique({ where: { email: primary.email } });
      if (suppressed) {
        await stopEnrollment(enrollment.id, "UNSUBSCRIBED");
        await skip(item.id, "Suppressed");
        skipped++; continue;
      }

      // ── Send ─────────────────────────────────────────────────────────────
      // Create tracking link for this step
      const trackLink = await db.mktTrackingLink.create({
        data: {
          companyId: company.id,
          contactEmail: primary.email,
          destinationUrl: `${baseUrl}/property-management`,
          label: `Sequence Step ${item.stepId}`,
          utmSource: "email",
          utmMedium: "sequence",
          utmCampaign: sequence.name.toLowerCase().replace(/\s+/g, "-"),
        },
      });

      const html = resolveVariables(item.htmlContent, {
        company_name: company.name,
        contact_first_name: primary.firstName ?? company.name,
        city: company.city ?? "your area",
        service_name: "Make-Ready Service",
        service_price: "$879",
        registration_link: `${baseUrl}/property-management`,
        booking_link: `${baseUrl}/booking`,
        tracked_offer_link: `<a href="${baseUrl}/api/mkt/track/${trackLink.token}" style="color:#F97316;font-weight:700;text-decoration:none">dada-house.com/property-management</a>`,
        unsubscribe_link: `${baseUrl}/mkt/unsubscribe?email=${encodeURIComponent(primary.email)}`,
        phone_link: `<a href="tel:+18449280875" style="color:#F97316;text-decoration:none">(844) 928-0875</a>`,
      });

      const subject = resolveVariables(item.subject, {
        company_name: company.name,
        contact_first_name: primary.firstName ?? company.name,
        city: company.city ?? "your area",
      });

      const replyTo = process.env.MAILGUN_REPLY_TO ?? undefined;
      await resend.emails.send({
        from: FROM_EMAIL,
        to: primary.email,
        subject,
        ...(replyTo && { replyTo }),
        html: wrapEmail(html, "DADA HOUSE", "Get Your Property Move-In Ready", `${baseUrl}/api/mkt/track/${trackLink.token}`),
      });

      // Mark sent
      await db.mktEmailQueue.update({
        where: { id: item.id },
        data: { status: "SENT", sentAt: new Date() },
      });

      // Update company status
      await db.mktCompany.update({
        where: { id: company.id },
        data: { status: "EMAIL_SENT", leadScore: { increment: 1 } },
      }).catch(() => {});

      // Advance enrollment step
      await db.mktEnrollment.update({
        where: { id: enrollment.id },
        data: { currentStep: { increment: 1 }, updatedAt: new Date() },
      });

      sent++;
    } catch (err) {
      await db.mktEmailQueue.update({
        where: { id: item.id },
        data: { status: "FAILED", errorMessage: String(err), attempts: { increment: 1 } },
      }).catch(() => {});
      failed++;
    }
  }

  return { sent, failed, skipped };
}

async function skip(itemId: string, reason: string) {
  await db.mktEmailQueue.update({
    where: { id: itemId },
    data: { status: "SKIPPED", errorMessage: reason },
  }).catch(() => {});
}

export async function processSmsQueue(): Promise<{ sent: number; failed: number; skipped: number }> {
  const now = new Date();
  const dueItems = await db.mktSmsQueue.findMany({
    where: { status: "PENDING", scheduledAt: { lte: now } },
    take: 50,
    orderBy: { scheduledAt: "asc" },
    include: {
      enrollment: {
        include: {
          sequence: true,
          company: { include: { contacts: { where: { isPrimary: true }, take: 1 } } },
        },
      },
    },
  });

  let sent = 0, failed = 0, skipped = 0;

  for (const item of dueItems) {
    try {
      const enrollment = item.enrollment;
      if (!enrollment || enrollment.status !== "ACTIVE") {
        await db.mktSmsQueue.update({ where: { id: item.id }, data: { status: "SKIPPED", errorMessage: "Enrollment not active" } }).catch(() => {});
        skipped++; continue;
      }

      const company = enrollment.company;
      const sequence = enrollment.sequence;

      if (sequence.conversionGoal === "REGISTER" && company.pmCompanyId) {
        await stopEnrollment(enrollment.id, "CONVERTED");
        await db.mktSmsQueue.update({ where: { id: item.id }, data: { status: "SKIPPED", errorMessage: "Already registered" } }).catch(() => {});
        skipped++; continue;
      }

      const primary = company.contacts[0];
      if (!primary?.phone) {
        await db.mktSmsQueue.update({ where: { id: item.id }, data: { status: "SKIPPED", errorMessage: "No phone" } }).catch(() => {});
        skipped++; continue;
      }

      const suppressed = await db.mktSuppression.findUnique({ where: { email: primary.email ?? "" } });
      if (suppressed) {
        await stopEnrollment(enrollment.id, "UNSUBSCRIBED");
        await db.mktSmsQueue.update({ where: { id: item.id }, data: { status: "SKIPPED", errorMessage: "Suppressed" } }).catch(() => {});
        skipped++; continue;
      }

      // Replace basic variables in SMS body
      const body = item.body
        .replace(/\{\{contact_first_name\}\}/g, primary.firstName ?? company.name)
        .replace(/\{\{company_name\}\}/g, company.name)
        .replace(/\{\{city\}\}/g, company.city ?? "your area");

      const result = await sendSMS(primary.phone, body);

      await db.mktSmsQueue.update({
        where: { id: item.id },
        data: { status: "SENT", sentAt: new Date(), twilioSid: result?.sid ?? null },
      });

      await db.mktEnrollment.update({
        where: { id: enrollment.id },
        data: { currentStep: { increment: 1 }, updatedAt: new Date() },
      });

      sent++;
    } catch (err) {
      await db.mktSmsQueue.update({
        where: { id: item.id },
        data: { status: "FAILED", errorMessage: String(err), attempts: { increment: 1 } },
      }).catch(() => {});
      failed++;
    }
  }

  return { sent, failed, skipped };
}

export async function stopEnrollment(enrollmentId: string, reason: string) {
  await db.mktEnrollment.update({
    where: { id: enrollmentId },
    data: { status: reason === "CONVERTED" ? "CONVERTED" : "STOPPED", stoppedAt: new Date(), stopReason: reason },
  });
  await Promise.all([
    db.mktEmailQueue.updateMany({
      where: { enrollmentId, status: "PENDING" },
      data: { status: "CANCELLED" },
    }),
    db.mktSmsQueue.updateMany({
      where: { enrollmentId, status: "PENDING" },
      data: { status: "CANCELLED" },
    }),
  ]);
}

/**
 * Auto-enroll a prospect in sequences triggered by a link click.
 * Called from the tracking redirect route. Enrolls only if:
 *   - The sequence is active and has triggerType === "LINK_CLICKED"
 *   - The company isn't already converted (pmCompanyId set)
 *   - The company isn't already actively enrolled
 */
export async function autoEnrollOnLinkClick(companyId: string): Promise<void> {
  const company = await db.mktCompany.findUnique({
    where: { id: companyId },
    include: {
      contacts: { where: { isPrimary: true, suppressedAt: null }, take: 1 },
      enrollments: { where: { status: "ACTIVE" } },
    },
  });
  if (!company || company.pmCompanyId) return; // already converted
  if (!company.contacts[0]?.email) return; // no reachable contact

  const activeEnrollmentSequenceIds = new Set(company.enrollments.map(e => e.sequenceId));

  const sequences = await db.mktSequence.findMany({
    where: { isActive: true, triggerType: "LINK_CLICKED" },
    include: { steps: { orderBy: { stepNumber: "asc" } } },
  });

  for (const sequence of sequences) {
    if (activeEnrollmentSequenceIds.has(sequence.id)) continue; // already enrolled

    // Check cooldown from a previous stopped enrollment
    const previous = await db.mktEnrollment.findUnique({
      where: { companyId_sequenceId: { companyId, sequenceId: sequence.id } },
    });
    if (previous?.stoppedAt) {
      const daysSince = (Date.now() - previous.stoppedAt.getTime()) / 86400000;
      if (daysSince < (sequence.restDaysBefore ?? 90)) continue;
    }

    const enrollment = previous
      ? await db.mktEnrollment.update({
          where: { id: previous.id },
          data: { status: "ACTIVE", currentStep: 0, startedAt: new Date(), stoppedAt: null },
        })
      : await db.mktEnrollment.create({
          data: { companyId, sequenceId: sequence.id, status: "ACTIVE" },
        });

    await scheduleSequenceEmails(enrollment.id, companyId, sequence.steps);
  }
}

/**
 * Called when a PMCompany is created — stops ALL acquisition sequences
 * for the matching prospect company.
 */
export async function stopAcquisitionOnRegistration(pmCompanyId: string, pmCompanyEmail: string) {
  // Find the MktCompany by email match (most reliable)
  const mktCompany = await db.mktCompany.findFirst({
    where: {
      OR: [
        { pmCompanyId },
        { contacts: { some: { email: { equals: pmCompanyEmail, mode: "insensitive" } } } },
      ],
    },
    include: { enrollments: { where: { status: "ACTIVE" }, include: { sequence: true } } },
  });

  if (!mktCompany) return;

  // Link PMCompany to MktCompany
  await db.mktCompany.update({
    where: { id: mktCompany.id },
    data: {
      pmCompanyId,
      status: "REGISTERED",
      registeredAt: new Date(),
      leadScore: { increment: 50 },
    },
  });

  // Stop all active enrollments whose goal is REGISTER
  for (const enrollment of mktCompany.enrollments) {
    if (enrollment.sequence.conversionGoal === "REGISTER") {
      await stopEnrollment(enrollment.id, "CONVERTED");
    }
  }

  // Record conversion event
  await db.mktConversion.create({
    data: {
      companyId: mktCompany.id,
      conversionType: "REGISTER",
      referenceId: pmCompanyId,
    },
  });

  // Log audit
  await db.mktAuditLog.create({
    data: {
      companyId: mktCompany.id,
      action: "ACQUISITION_STOPPED_ON_REGISTRATION",
      details: { pmCompanyId, pmCompanyEmail },
    },
  });
}
