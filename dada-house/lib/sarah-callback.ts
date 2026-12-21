/**
 * Shared callback-request handler used by both Sarah SMS and Sarah Email agents.
 * Creates a CallbackRequest record, notifies the dispatcher, and sends admin SMS.
 */

import { db } from "@/lib/db";
import { sendSMS } from "@/lib/twilio";
import { resend, FROM_EMAIL } from "@/lib/resend";

export const CALLBACK_TAG_RE =
  /\[CALLBACK_READY:\s*name="([^"]*)",\s*phone="([^"]*)",\s*concern="([^"]*)",\s*time="([^"]*)"\]/;

export type CallbackData = {
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  concern: string;
  preferredTime: string;
  companyName: string;
  companyId: string | null;
  channel: "SMS" | "EMAIL";
};

export async function handleCallbackRequest(data: CallbackData): Promise<void> {
  // 1. Create a CallbackRequest record visible in the dispatcher dashboard
  await db.callbackRequest.create({
    data: {
      companyId: data.companyId,
      clientName: data.clientName,
      clientPhone: data.clientPhone,
      clientEmail: data.clientEmail ?? null,
      concern: data.concern,
      preferredTime: data.preferredTime,
      channel: data.channel,
      status: "PENDING",
    },
  }).catch(() => {});

  const channelBadge = data.channel === "SMS" ? "📱 SMS" : "📧 Email";
  const lines = [
    `📞 RDV RÉSERVÉ — ${channelBadge}`,
    `Client : ${data.clientName}`,
    `Tél    : ${data.clientPhone}`,
    ...(data.clientEmail ? [`Email  : ${data.clientEmail}`] : []),
    `Société: ${data.companyName}`,
    `Sujet  : ${data.concern}`,
    `Heure  : ${data.preferredTime}`,
  ];
  const smsText = lines.join("\n");

  // 2. SMS notification to the dispatcher
  const dispatcherPhone = process.env.DISPATCHER_PHONE;
  if (dispatcherPhone) await sendSMS(dispatcherPhone, smsText).catch(() => {});

  // 3. SMS to admin as well (if different number)
  const adminPhone = process.env.ADMIN_PHONE;
  if (adminPhone && adminPhone !== dispatcherPhone) {
    await sendSMS(adminPhone, smsText).catch(() => {});
  }

  // 4. Email to dispatcher / admin
  const recipientEmail = process.env.DISPATCHER_EMAIL ?? process.env.ADMIN_EMAIL ?? process.env.GMAIL_IMAP_USER;
  if (recipientEmail) {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: recipientEmail,
      subject: `📞 RDV Réservé — ${data.clientName} · ${data.companyName}`,
      text: smsText,
      html: buildCallbackEmailHtml(data, channelBadge),
    }).catch(() => {});
  }

  // 5. Also log to MktAuditLog for history tracking
  if (data.companyId) {
    await db.mktAuditLog.create({
      data: {
        companyId: data.companyId,
        action: "CALLBACK_REQUESTED",
        details: {
          clientName: data.clientName,
          clientPhone: data.clientPhone,
          clientEmail: data.clientEmail ?? null,
          concern: data.concern,
          preferredTime: data.preferredTime,
          channel: data.channel,
        },
      },
    }).catch(() => {});
  }
}

function buildCallbackEmailHtml(data: CallbackData, channelBadge: string): string {
  const rows = [
    ["Client", data.clientName],
    ["Téléphone", `<a href="tel:${data.clientPhone}">${data.clientPhone}</a>`],
    ...(data.clientEmail ? [["Email", `<a href="mailto:${data.clientEmail}">${data.clientEmail}</a>`]] : []),
    ["Société", data.companyName],
    ["Canal", channelBadge],
    ["Sujet / Préoccupation", data.concern],
    ["Heure préférée", data.preferredTime],
  ] as [string, string][];

  const tableRows = rows
    .map(([label, value]) => `<tr><td style="padding:8px 12px;font-weight:600;color:#6b7280;white-space:nowrap;width:160px">${label}</td><td style="padding:8px 12px">${value}</td></tr>`)
    .join("");

  return `
<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.8;color:#1a1a1a;max-width:560px">
  <div style="background:#f97316;color:#fff;padding:16px 20px;border-radius:8px 8px 0 0">
    <h2 style="margin:0;font-size:18px">📞 RDV Réservé par Sarah</h2>
    <p style="margin:4px 0 0;opacity:.85;font-size:13px">Un prospect a demandé un appel personnalisé</p>
  </div>
  <div style="border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px;overflow:hidden">
    <table style="width:100%;border-collapse:collapse">
      ${tableRows}
    </table>
  </div>
  <p style="margin:16px 0 0;font-size:13px;color:#6b7280">
    Voir tous les RDV : <a href="${process.env.NEXT_PUBLIC_APP_URL ?? "https://dada-house.com"}/admin/mkt/callbacks">Dashboard Dispatcher</a>
  </p>
</div>`;
}
