import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { resend, FROM_EMAIL } from "@/lib/resend";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const campaigns = await db.mktCampaign.findMany({
    orderBy: { createdAt: "desc" },
    include: { targetList: { select: { name: true } } },
  });

  return NextResponse.json({ campaigns });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const {
    name, product, senderName, senderEmail, replyTo,
    subject, previewText, htmlContent, ctaText, ctaUrl,
    targetListId, conversionGoal, scheduledAt,
    action, // "draft" | "send_test" | "launch" | "schedule"
    testEmail,
  } = body;

  if (!name || !subject || !htmlContent) {
    return NextResponse.json({ error: "Name, subject, and content are required" }, { status: 400 });
  }

  if (action === "send_test") {
    if (!testEmail) return NextResponse.json({ error: "Test email required" }, { status: 400 });
    const testBase = process.env.NEXTAUTH_URL ?? "https://dada-house.com";
    const html = resolveVariables(htmlContent, {
      company_name: "ACME Realty (Test)",
      contact_first_name: "John",
      city: "Jacksonville, NC",
      service_name: product ?? "Make-Ready Service",
      service_price: "$879",
      tracked_offer_link: `<a href="${testBase}/property-management" style="color:#F97316;font-weight:700;text-decoration:none">dada-house.com/property-management</a>`,
      registration_link: `${testBase}/property-management`,
      booking_link: `${testBase}/booking`,
      unsubscribe_link: `${testBase}/mkt/unsubscribe`,
      phone_link: `<a href="tel:+18449280875" style="color:#F97316;text-decoration:none">(844) 928-0875</a>`,
    });
    const replyToAddr = replyTo || process.env.GMAIL_IMAP_USER || "sarah.dadahouse2026@gmail.com";
    const { error: sendError } = await resend.emails.send({
      from: `${senderName ?? "DADA HOUSE"} <${FROM_EMAIL}>`,
      to: testEmail,
      replyTo: replyToAddr,
      subject: `[TEST] ${subject}`,
      html: wrapEmail(html, senderName ?? "DADA HOUSE", ctaText, ctaUrl),
    });
    if (sendError) {
      console.error("[send_test] Resend error:", sendError);
      return NextResponse.json({ error: sendError.message ?? "Email send failed" }, { status: 502 });
    }
    return NextResponse.json({ ok: true, message: `Test email sent to ${testEmail}` });
  }

  const campaign = await db.mktCampaign.create({
    data: {
      name, product, senderName, senderEmail, replyTo,
      subject, previewText, htmlContent, ctaText, ctaUrl,
      targetListId: targetListId || null,
      conversionGoal,
      status: action === "launch" ? "SENDING" : action === "schedule" ? "SCHEDULED" : "DRAFT",
      scheduledAt: action === "schedule" && scheduledAt ? new Date(scheduledAt) : null,
    },
  });

  if (action === "launch") {
    // Fire and forget — send in background
    sendCampaign(campaign.id).catch(console.error);
  }

  return NextResponse.json({ campaign }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id, action, targetListId } = await req.json();
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  if (action === "pause") {
    await db.mktCampaign.update({ where: { id }, data: { status: "PAUSED" } });
  } else if (action === "stop") {
    await db.mktCampaign.update({ where: { id }, data: { status: "STOPPED" } });
    await db.mktEmailQueue.updateMany({
      where: { enrollment: { sequence: { id } }, status: "PENDING" },
      data: { status: "CANCELLED" },
    });
  } else if (action === "launch") {
    const campaign = await db.mktCampaign.update({ where: { id }, data: { status: "SENDING" } });
    sendCampaign(campaign.id).catch(console.error);
  } else if (action === "relaunch") {
    const campaign = await db.mktCampaign.update({
      where: { id },
      data: { status: "SENDING", totalSent: 0, totalRecipients: 0, ...(targetListId ? { targetListId } : {}) },
    });
    sendCampaign(campaign.id).catch(console.error);
  }

  return NextResponse.json({ ok: true });
}

// ── Helpers ──────────────────────────────────────────────────────────────────

async function sendCampaign(campaignId: string) {
  const campaign = await db.mktCampaign.findUnique({
    where: { id: campaignId },
    include: { targetList: { include: { members: { include: { company: { include: { contacts: { where: { isPrimary: true }, take: 1 } } } } } } } },
  });
  if (!campaign) return;

  const baseUrl = (process.env.NEXTAUTH_URL ?? "https://dada-house.com").replace("localhost:3000", "dada-house.com");

  // Build recipient list from target list
  const recipients: Array<{ companyId: string; companyName: string; email: string; contactName?: string; city?: string }> = [];

  if (campaign.targetList) {
    for (const member of campaign.targetList.members) {
      const contact = member.company.contacts[0];
      if (!contact?.email) continue;
      // Check suppression
      const suppressed = await db.mktSuppression.findUnique({ where: { email: contact.email } });
      if (suppressed) continue;
      // Check already registered (don't send acquisition emails to registered companies)
      if (campaign.conversionGoal === "REGISTER" && member.company.pmCompanyId) continue;
      recipients.push({
        companyId: member.company.id,
        companyName: member.company.name,
        email: contact.email,
        contactName: [contact.firstName, contact.lastName].filter(Boolean).join(" ") || undefined,
        city: member.company.city ?? undefined,
      });
    }
  }

  await db.mktCampaign.update({
    where: { id: campaignId },
    data: { totalRecipients: recipients.length, sentAt: new Date() },
  });

  let sent = 0, failed = 0;

  for (const r of recipients) {
    try {
      // Create unique tracking link
      const trackLink = await db.mktTrackingLink.create({
        data: {
          campaignId,
          companyId: r.companyId,
          contactEmail: r.email,
          destinationUrl: campaign.ctaUrl ?? `${baseUrl}/property-management`,
          label: "Main CTA",
          utmCampaign: campaign.name.toLowerCase().replace(/\s+/g, "-"),
        },
      });

      const html = resolveVariables(campaign.htmlContent ?? "", {
        company_name: r.companyName,
        contact_first_name: r.contactName?.split(" ")[0] ?? r.companyName,
        city: r.city ?? "your area",
        service_name: campaign.product ?? "Make-Ready Service",
        service_price: "$879",
        registration_link: `${baseUrl}/property-management`,
        booking_link: `${baseUrl}/booking`,
        tracked_offer_link: `<a href="${baseUrl}/api/mkt/track/${trackLink.token}" style="color:#F97316;font-weight:700;text-decoration:none">dada-house.com/property-management</a>`,
        unsubscribe_link: `${baseUrl}/mkt/unsubscribe?email=${encodeURIComponent(r.email)}`,
        phone_link: `<a href="tel:+18449280875" style="color:#F97316;text-decoration:none">(844) 928-0875</a>`,
      });

      const delivery = await db.mktEmailDelivery.create({
        data: {
          campaignId,
          contactId: null,
          recipientEmail: r.email,
          recipientName: r.contactName,
          subject: campaign.subject,
          status: "QUEUED",
        },
      });

      const result = await resend.emails.send({
        from: `${campaign.senderName ?? "DADA HOUSE"} <${campaign.senderEmail ?? FROM_EMAIL}>`,
        to: r.email,
        replyTo: campaign.replyTo || process.env.GMAIL_IMAP_USER || "sarah.dadahouse2026@gmail.com",
        subject: campaign.subject,
        html: wrapEmail(html, campaign.senderName ?? "DADA HOUSE", campaign.ctaText, campaign.ctaUrl ? `${baseUrl}/api/mkt/track/${trackLink.token}` : undefined),
        tags: [{ name: "mkt_delivery_id", value: delivery.id }, { name: "campaign_id", value: campaignId }],
      });

      const emailId = (result as { data?: { id?: string } })?.data?.id ?? null;
      await db.mktEmailDelivery.update({
        where: { id: delivery.id },
        data: { status: "SENT", sentAt: new Date(), providerEmailId: emailId },
      });

      // Update company status
      await db.mktCompany.update({
        where: { id: r.companyId },
        data: { status: "EMAIL_SENT" },
      }).catch(() => {});

      sent++;
    } catch {
      failed++;
    }
  }

  await db.mktCampaign.update({
    where: { id: campaignId },
    data: { status: "SENT", totalSent: sent },
  });
}

export function resolveVariables(html: string, vars: Record<string, string>): string {
  // Convert newlines to paragraphs BEFORE resolving variables (avoids <a> tags from vars fooling the detector)
  const isHtml = /<(p|div|br|table|h[1-6]|ul|ol|li)\b/i.test(html);
  const body = isHtml ? html : html
    .split(/\n{2,}/)
    .map(para => `<p style="margin:0 0 16px">${para.replace(/\n/g, "<br>")}</p>`)
    .join("");
  return body.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? `{{${key}}}`);
}

export function wrapEmail(body: string, senderName: string, ctaText?: string | null, ctaUrl?: string | null): string {
  const baseUrl = process.env.NEXTAUTH_URL ?? "https://dada-house.com";
  const ctaBlock = ctaText && ctaUrl ? `
    <tr><td style="padding:0 36px 32px;text-align:center">
      <a href="${ctaUrl}" style="display:inline-block;background:#F97316;color:#fff;text-decoration:none;font-size:16px;font-weight:900;padding:16px 36px;border-radius:12px">
        ${ctaText}
      </a>
    </td></tr>` : "";

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>DADA HOUSE</title></head>
<body style="margin:0;padding:0;background:#f0f2f5;font-family:'Helvetica Neue',Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f2f5;padding:32px 16px">
<tr><td align="center">
<table width="100%" style="max-width:600px;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.10)">
  <tr><td style="background:linear-gradient(135deg,#0A1628 0%,#1B3FA8 60%,#F97316 100%);padding:28px 36px;text-align:center">
    <h1 style="margin:0;color:#fff;font-size:28px;font-weight:900;letter-spacing:-0.5px">DADA HOUSE</h1>
    <p style="margin:6px 0 0;color:rgba(255,255,255,.65);font-size:12px">Plumbing · AC · Heating · Make-Ready · Painting · Pressure Washing · Handyman</p>
  </td></tr>
  <tr><td style="padding:32px 36px;color:#374151;font-size:15px;line-height:1.75">${body}</td></tr>
  ${ctaBlock}
  <tr><td style="background:#0A1628;padding:20px 36px;text-align:center">
    <p style="margin:0 0 6px;color:rgba(255,255,255,.9);font-size:12px;font-weight:700">DADA HOUSE · TX · NC · MD</p>
    <p style="margin:0 0 8px;color:rgba(255,255,255,.5);font-size:11px">
      <a href="tel:+18449280875" style="color:#F97316;text-decoration:none">(844) 928-0875</a>
      &nbsp;·&nbsp;<a href="${baseUrl}" style="color:rgba(255,255,255,.5)">dada-house.com</a>
    </p>
    <p style="margin:0;color:rgba(255,255,255,.3);font-size:10px">
      You are receiving this because you are a property management professional in our service area.
      &nbsp;<a href="${baseUrl}/mkt/unsubscribe" style="color:rgba(255,255,255,.3)">Unsubscribe</a>
    </p>
  </td></tr>
</table>
</td></tr></table></body></html>`;
}
