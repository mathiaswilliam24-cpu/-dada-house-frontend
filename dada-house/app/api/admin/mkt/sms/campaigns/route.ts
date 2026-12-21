import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { sendSMS } from "@/lib/twilio";
import crypto from "crypto";

export const dynamic = "force-dynamic";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? "https://dada-house.com";

function resolveSmsVars(body: string, vars: Record<string, string>): string {
  return body.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length === 10 ? `+1${digits}` : `+${digits}`;
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const campaigns = await db.smsCampaign.findMany({
    orderBy: { createdAt: "desc" },
    include: { targetList: { select: { id: true, name: true } } },
  });
  return NextResponse.json({ campaigns });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const {
    action, name, ctaUrl, targetListId, requireConsent,
    testPhone, scheduledAt,
  } = body;
  const smsBody: string = body.smsBody ?? body.body ?? "";

  if (action === "send_test") {
    if (!testPhone) return NextResponse.json({ error: "testPhone required" }, { status: 400 });
    const phone = normalizePhone(testPhone);
    const trackUrl = `${baseUrl}/property-management`;
    const resolved = resolveSmsVars(smsBody ?? "", {
      company_name: "ACME Realty (Test)",
      city: "Jacksonville, NC",
      track_link: trackUrl,
    });
    try {
      await sendSMS(phone, resolved);
      return NextResponse.json({ ok: true, message: `Test SMS sent to ${phone}` });
    } catch (err) {
      return NextResponse.json({ error: `SMS failed: ${(err as Error).message}` }, { status: 500 });
    }
  }

  const campaign = await db.smsCampaign.create({
    data: {
      name: name ?? "Unnamed SMS Campaign",
      body: smsBody ?? "",
      ctaUrl: ctaUrl || null,
      targetListId: targetListId || null,
      requireConsent: requireConsent ?? false,
      scheduledAt: action === "schedule" && scheduledAt ? new Date(scheduledAt) : null,
      status: action === "launch" ? "SENDING" : action === "schedule" ? "SCHEDULED" : "DRAFT",
    },
  });

  if (action === "launch") {
    const targetMode: string = body.targetMode ?? "list";
    const targetCompanyIds: string[] = body.targetCompanyIds ?? [];
    sendSmsCampaign(campaign.id, targetMode, targetCompanyIds).catch(console.error);
  }

  return NextResponse.json({ campaign }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id, action, targetListId } = await req.json();
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  if (action === "pause") {
    await db.smsCampaign.update({ where: { id }, data: { status: "PAUSED" } });
  } else if (action === "stop") {
    await db.smsCampaign.update({ where: { id }, data: { status: "STOPPED" } });
  } else if (action === "relaunch") {
    await db.smsCampaign.update({
      where: { id },
      data: {
        status: "SENDING",
        totalSent: 0, totalDelivered: 0, totalFailed: 0,
        totalRecipients: 0,
        ...(targetListId ? { targetListId } : {}),
      },
    });
    sendSmsCampaign(id).catch(console.error);
  } else if (action === "launch") {
    await db.smsCampaign.update({ where: { id }, data: { status: "SENDING" } });
    sendSmsCampaign(id).catch(console.error);
  }

  return NextResponse.json({ ok: true });
}

async function sendSmsCampaign(campaignId: string, targetMode = "list", targetCompanyIds: string[] = []) {
  const campaign = await db.smsCampaign.findUnique({
    where: { id: campaignId },
    include: {
      targetList: {
        include: {
          members: {
            include: {
              company: {
                include: { contacts: { where: { isPrimary: true }, take: 1 } },
              },
            },
          },
        },
      },
    },
  });
  if (!campaign) return;

  const recipients: Array<{
    companyId: string; companyName: string; phone: string; city?: string;
  }> = [];

  async function addCompany(company: { id: string; name: string; city?: string | null; contacts: { phone?: string | null }[] }) {
    const contact = company.contacts[0];
    if (!contact?.phone) return;
    if (campaign!.requireConsent) {
      const consent = await db.smsConsent.findUnique({ where: { phone: contact.phone } });
      if (!consent || consent.status !== "GRANTED") return;
    }
    const optedOut = await db.smsInboxMessage.findFirst({ where: { from: contact.phone, isOptOut: true } });
    if (optedOut) return;
    recipients.push({ companyId: company.id, companyName: company.name, phone: contact.phone, city: company.city ?? undefined });
  }

  if (targetMode === "all") {
    const companies = await db.mktCompany.findMany({
      where: { contacts: { some: { phone: { not: null }, suppressedAt: null } } },
      include: { contacts: { where: { isPrimary: true, phone: { not: null } }, take: 1 } },
    });
    for (const c of companies) await addCompany(c);
  } else if (targetMode === "individual" && targetCompanyIds.length > 0) {
    const companies = await db.mktCompany.findMany({
      where: { id: { in: targetCompanyIds } },
      include: { contacts: { where: { isPrimary: true }, take: 1 } },
    });
    for (const c of companies) await addCompany(c);
  } else if (campaign.targetList) {
    for (const member of campaign.targetList.members) {
      await addCompany(member.company);
    }
  }

  await db.smsCampaign.update({
    where: { id: campaignId },
    data: { totalRecipients: recipients.length },
  });

  let sent = 0;
  for (const r of recipients) {
    try {
      const phone = normalizePhone(r.phone);
      const token = crypto.randomBytes(8).toString("hex");
      const trackUrl = `${baseUrl}/api/mkt/sms-track/${token}`;

      const resolved = resolveSmsVars(campaign.body, {
        company_name: r.companyName,
        city: r.city ?? "your area",
        track_link: campaign.ctaUrl ? trackUrl : baseUrl,
      });

      // Create delivery record first to get id for statusCallback
      const delivery = await db.smsDelivery.create({
        data: {
          campaignId,
          companyId: r.companyId,
          phone,
          body: resolved,
          status: "QUEUED",
        },
      });

      // Create tracking link
      const trackLink = await db.smsTrackingLink.create({
        data: {
          token,
          campaignId,
          deliveryId: delivery.id,
          companyId: r.companyId,
          phone: r.phone,
          destinationUrl: campaign.ctaUrl ?? `${baseUrl}/property-management`,
        },
      });

      const result = await sendSMS(phone, resolved, {
        statusCallback: `${baseUrl}/api/webhooks/twilio-sms?deliveryId=${delivery.id}`,
      });

      await db.smsDelivery.update({
        where: { id: delivery.id },
        data: {
          status: "SENT",
          sentAt: new Date(),
          twilioSid: result?.sid ?? null,
        },
      });

      sent++;
    } catch (err) {
      console.error("SMS send error:", err);
    }
  }

  await db.smsCampaign.update({
    where: { id: campaignId },
    data: { status: "SENT", sentAt: new Date(), totalSent: sent },
  });
}
