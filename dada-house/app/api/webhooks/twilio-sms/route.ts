import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendSMS } from "@/lib/twilio";

export const dynamic = "force-dynamic";

const OPT_OUT_KEYWORDS = new Set(["stop", "unsubscribe", "cancel", "end", "quit", "stopall"]);
const OPT_IN_KEYWORDS = new Set(["start", "yes", "unstop"]);

function twimlResponse(msg?: string): NextResponse {
  const body = msg
    ? `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${msg}</Message></Response>`
    : `<?xml version="1.0" encoding="UTF-8"?><Response></Response>`;
  return new NextResponse(body, { headers: { "Content-Type": "text/xml" } });
}

export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const deliveryId = searchParams.get("deliveryId");

  const formData = await req.formData();
  const status = (formData.get("MessageStatus") as string ?? "").toLowerCase();
  const sid = formData.get("MessageSid") as string ?? "";
  const from = (formData.get("From") as string ?? "").trim();
  const to = (formData.get("To") as string ?? "").trim();
  const msgBody = (formData.get("Body") as string ?? "").trim();

  // ── Status callback for outbound SMS ─────────────────────────────────────
  if (deliveryId) {
    let smsStatus = "SENT";
    if (status === "delivered") smsStatus = "DELIVERED";
    else if (status === "failed" || status === "undelivered") smsStatus = "FAILED";

    const delivery = await db.smsDelivery.findUnique({ where: { id: deliveryId } }).catch(() => null);
    if (delivery) {
      await db.smsDelivery.update({
        where: { id: deliveryId },
        data: {
          status: smsStatus,
          ...(status === "delivered" && { deliveredAt: new Date() }),
          ...(sid && { twilioSid: sid }),
        },
      });

      if (delivery.campaignId) {
        if (status === "delivered") {
          await db.smsCampaign.update({
            where: { id: delivery.campaignId },
            data: { totalDelivered: { increment: 1 } },
          });
        } else if (status === "failed" || status === "undelivered") {
          await db.smsCampaign.update({
            where: { id: delivery.campaignId },
            data: { totalFailed: { increment: 1 } },
          });
        }
      }
    }

    return twimlResponse();
  }

  // ── Inbound message ───────────────────────────────────────────────────────
  if (!from || !msgBody) return twimlResponse();

  const keyword = msgBody.toLowerCase().trim().split(/\s+/)[0];
  const isOptOut = OPT_OUT_KEYWORDS.has(keyword);
  const isOptIn = OPT_IN_KEYWORDS.has(keyword);

  // Find company by phone match in MktContact
  const contact = await db.mktContact.findFirst({ where: { phone: from } });
  const companyId = contact?.companyId ?? null;

  if (isOptOut) {
    // Record opt-out in consent
    await db.smsConsent.upsert({
      where: { phone: from },
      update: {
        status: "REVOKED",
        optOutDate: new Date(),
        optOutKeyword: msgBody.trim().toUpperCase(),
      },
      create: {
        phone: from,
        companyId,
        status: "REVOKED",
        source: "SMS_REPLY",
        optOutDate: new Date(),
        optOutKeyword: msgBody.trim().toUpperCase(),
      },
    });

    // Record in inbox
    await db.smsInboxMessage.create({
      data: {
        from, to, body: msgBody,
        twilioSid: sid || null,
        companyId,
        isOptOut: true,
      },
    });

    // Update campaign opt-out counts for recent sends to this number
    const recentDeliveries = await db.smsDelivery.findMany({
      where: { phone: from },
      select: { campaignId: true },
      distinct: ["campaignId"],
    });
    for (const d of recentDeliveries) {
      if (d.campaignId) {
        await db.smsCampaign.update({
          where: { id: d.campaignId },
          data: { totalOptOuts: { increment: 1 } },
        });
      }
    }

    return twimlResponse("You have been unsubscribed from DADA HOUSE marketing messages. Reply START to resubscribe.");
  }

  if (isOptIn) {
    await db.smsConsent.upsert({
      where: { phone: from },
      update: {
        status: "GRANTED",
        consentDate: new Date(),
        optOutDate: null,
        optOutKeyword: null,
        source: "SMS_REPLY",
      },
      create: {
        phone: from,
        companyId,
        status: "GRANTED",
        source: "SMS_REPLY",
        consentDate: new Date(),
        consentText: "Replied START to opt in",
      },
    });

    await db.smsInboxMessage.create({
      data: { from, to, body: msgBody, twilioSid: sid || null, companyId, isOptOut: false },
    });

    return twimlResponse("Welcome back! You have resubscribed to DADA HOUSE messages. Reply STOP to unsubscribe at any time.");
  }

  // Regular inbound reply — save to inbox
  await db.smsInboxMessage.create({
    data: { from, to, body: msgBody, twilioSid: sid || null, companyId, isOptOut: false },
  });

  return twimlResponse();
}
