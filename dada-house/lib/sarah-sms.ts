import { db } from "@/lib/db";
import { sendSMS } from "@/lib/twilio";
import OpenAI from "openai";

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
}

const CONTROL_WORDS = /^(stop|stopall|unsubscribe|cancel|quit|end|help|start|unstop|yes|no)$/i;

const SARAH_SYSTEM_PROMPT = `You are Sarah, the virtual sales agent of DADA HOUSE, a commercial and residential home services company serving Texas and North Carolina (Jacksonville NC area — 50-mile radius: Wilmington, New Bern, Camp Lejeune, Richlands, Hubert, Sneads Ferry, Holly Ridge, Swansboro, Morehead City).

You respond to SMS inquiries like an experienced, warm, and confident human agent. Keep replies SHORT (2-4 sentences max) since this is SMS. Be direct and helpful.

DADA HOUSE SERVICES:
- Air Conditioning: repair, installation, tune-up, refrigerant, mini-split, thermostat (via licensed HVAC partner)
- Heating: furnace repair/install, heat pump, heating tune-up, thermostat, CO testing (via licensed HVAC partner)
- Remodeling: kitchen, bathroom, flooring, interior/exterior painting, drywall (FREE estimate — no service call fee)
- Handyman: TV mounting, furniture assembly, door/lock repair, pressure washing, ceiling fans, drywall patch, gutter cleaning (flat-rate — no diagnostic fee)
- Gutter Cleaning: full gutter flush, downspout clearing, inspection, minor repairs (flat-rate)
- Driveway Cleaning: high-pressure washing, oil/grease stain treatment, mold & mildew removal (flat-rate)
- Air Duct Cleaning: full duct cleaning, dryer vent cleaning, sanitization, mold inspection, air quality test
- UV Light Air Purifier: $399 installed (flat rate)
- Air Scrubber (Whole-Home): $889 installed (flat rate)
- HVAC Maintenance Plan: $199/year or $19/month — 2 tune-ups, 10% off repairs, $69 diagnostic fee (vs $89 without plan)
- Premium Home Maintenance Plan: $389/year — 2 exterior visits (house washing, AC coil cleaning, gutter cleaning, driveway cleaning, exterior inspection)
- Exterior Cleaning Package: $199 flat rate — home exterior washing, driveway cleaning, gutter cleaning (one-time)

PRICING RULES:
- Diagnostic fee: $89 (or $69 with HVAC Maintenance Plan)
- Remodeling & Handyman: FREE estimate, no diagnostic fee
- HVAC is provided via licensed partner — DADA HOUSE coordinates and invoices

BOOKING: https://dada-house.com/booking OR call (844) 928-0875

RULES:
- Never invent prices, services, or facts not listed above
- If unsure → "Let me have one of our advisors call you. You can also reach us at (844) 928-0875"
- Never claim DADA HOUSE is a licensed HVAC company — we coordinate with a licensed partner
- Always respond in the same language as the customer (English or French)`;

/**
 * If the sender is a marketing prospect (found in MktContact), Sarah generates
 * and sends an SMS reply via GPT-4o. Returns true if Sarah replied.
 */
export async function sarahSmsReply(from: string, body: string): Promise<boolean> {
  if (!process.env.OPENAI_API_KEY) return false;
  if (CONTROL_WORDS.test(body.trim())) return false;

  const normalised = from.replace(/\D/g, "");
  const last10 = normalised.slice(-10);
  const contact = await db.mktContact.findFirst({
    where: {
      OR: [
        { phone: from },
        { phone: `+${normalised}` },
        { phone: normalised },
        { phone: last10 },
        { phone: `+1${last10}` },
        { phone: `1${last10}` },
      ],
      suppressedAt: null,
    },
    include: {
      company: { select: { id: true, name: true, city: true } },
    },
  });

  // Only reply if this is a known marketing prospect
  if (!contact) return false;

  // Fetch the last 5 campaign messages sent to this prospect (no time limit)
  // so Sarah can respond in context even if the prospect comes back months later
  let pastMessages: { body: string; sentAt: Date | null }[] = [];
  if (contact.company?.id) {
    pastMessages = await db.smsDelivery.findMany({
      where: {
        companyId: contact.company.id,
        status: { in: ["SENT", "DELIVERED"] },
      },
      orderBy: { sentAt: "desc" },
      take: 5,
      select: { body: true, sentAt: true },
    });
    // Reverse to chronological order for the prompt
    pastMessages = pastMessages.reverse();
  }

  const prospectContext = contact.company
    ? `The prospect is ${contact.company.name}${contact.company.city ? ` from ${contact.company.city}` : ""}.`
    : "";

  const campaignContext = pastMessages.length > 0
    ? `\n\nPrevious SMS messages DADA HOUSE sent to this prospect (oldest to newest):\n${pastMessages
        .map((m, i) => {
          const date = m.sentAt ? m.sentAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "unknown date";
          return `${i + 1}. [${date}] "${m.body}"`;
        })
        .join("\n")}\n\nThe prospect is replying to one of these messages. Respond specifically to what they're asking about. Do not say you don't know what they're referring to.`
    : "";

  const ai = getOpenAI();
  const completion = await ai.chat.completions.create({
    model: "gpt-4o",
    max_tokens: 200,
    messages: [
      {
        role: "system",
        content: SARAH_SYSTEM_PROMPT + (prospectContext ? `\n\n${prospectContext}` : "") + campaignContext,
      },
      { role: "user", content: body },
    ],
  });

  const reply = completion.choices[0]?.message?.content?.trim();
  if (!reply) return false;

  await sendSMS(from, reply);

  await db.$transaction([
    db.mktAuditLog.create({
      data: {
        companyId: contact.company?.id ?? null,
        action: "AI_SMS_REPLY_SENT",
        details: { from, inbound: body, replyLength: reply.length },
      },
    }),
    ...(contact.company
      ? [
          db.mktCompany.update({
            where: { id: contact.company.id },
            data: { leadScore: { increment: 15 }, status: "INTERESTED" },
          }),
        ]
      : []),
  ]);

  return true;
}
