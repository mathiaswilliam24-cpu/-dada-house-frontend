import { NextRequest, NextResponse, after } from "next/server";
import { validateTwilioRequest } from "@/lib/twilio-validate";
import { handleInboundSms } from "@/lib/messaging";
import { readTwilioMedia } from "@/lib/inbound-media";
import { sarahSmsReply } from "@/lib/sarah-sms";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * General inbound-SMS/MMS webhook for the call center. Separate from the
 * existing app/api/webhooks/twilio-sms/route.ts, which is delivery-status
 * only and keyed to CampaignRecipient — a different shape entirely.
 *
 * If the sender is a marketing prospect (found in MktContact), Sarah replies
 * automatically. The message is still forwarded to the call center thread.
 */
export async function POST(req: NextRequest) {
  const invalid = await validateTwilioRequest(req);
  if (invalid) return invalid;

  const formData = await req.formData();
  const from = String(formData.get("From") ?? "");
  const to = String(formData.get("To") ?? "");
  const body = String(formData.get("Body") ?? "");
  const messageSid = String(formData.get("MessageSid") ?? "");
  const media = readTwilioMedia(formData);

  if (from && (body || media.length)) {
    after(async () => {
      // If sender is a marketing prospect and there's a text body, Sarah replies
      if (body) {
        await sarahSmsReply(from, body).catch((err) =>
          console.error("Sarah SMS reply failed", err)
        );
      }
      // Always log to call center thread
      await handleInboundSms(from, to, body, messageSid, media).catch((err) =>
        console.error("Inbound SMS handling failed", err)
      );
    });
  }

  return new NextResponse("<?xml version='1.0' encoding='UTF-8'?><Response></Response>", {
    headers: { "Content-Type": "text/xml" },
  });
}
