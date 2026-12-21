import { db } from "@/lib/db";
import { sendSMS } from "@/lib/twilio";
import { resend, FROM_EMAIL } from "@/lib/resend";
import OpenAI from "openai";

const CALLBACK_TAG_RE = /\[CALLBACK_READY:\s*name="([^"]*)",\s*phone="([^"]*)",\s*concern="([^"]*)",\s*time="([^"]*)"\]/;

async function notifyAdminOfCallback(data: {
  clientName: string; clientPhone: string; concern: string; preferredTime: string;
  companyName: string; companyId: string | null;
}) {
  const msg = `📞 CALLBACK REQUEST\nClient: ${data.clientName}\nPhone: ${data.clientPhone}\nConcern: ${data.concern}\nPreferred: ${data.preferredTime}\nCompany: ${data.companyName}`;

  // SMS to admin
  const adminPhone = process.env.ADMIN_PHONE;
  if (adminPhone) await sendSMS(adminPhone, msg).catch(() => {});

  // Email to admin
  const adminEmail = process.env.ADMIN_EMAIL ?? process.env.GMAIL_IMAP_USER;
  if (adminEmail) {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: adminEmail,
      subject: `📞 Callback Request — ${data.clientName} (${data.companyName})`,
      text: msg,
      html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.8;color:#1a1a1a;max-width:500px;padding:20px;border:2px solid #f97316;border-radius:8px"><h2 style="color:#f97316;margin-top:0">📞 Callback Request</h2><table style="width:100%;border-collapse:collapse"><tr><td style="padding:6px 0;font-weight:bold;color:#555;width:130px">Client</td><td style="padding:6px 0">${data.clientName}</td></tr><tr><td style="padding:6px 0;font-weight:bold;color:#555">Phone</td><td style="padding:6px 0"><a href="tel:${data.clientPhone}">${data.clientPhone}</a></td></tr><tr><td style="padding:6px 0;font-weight:bold;color:#555">Company</td><td style="padding:6px 0">${data.companyName}</td></tr><tr><td style="padding:6px 0;font-weight:bold;color:#555">Concern</td><td style="padding:6px 0">${data.concern}</td></tr><tr><td style="padding:6px 0;font-weight:bold;color:#555">Preferred time</td><td style="padding:6px 0">${data.preferredTime}</td></tr></table></div>`,
    }).catch(() => {});
  }

  // Log to audit
  if (data.companyId) {
    await db.mktAuditLog.create({
      data: {
        companyId: data.companyId,
        action: "CALLBACK_REQUESTED",
        details: {
          clientName: data.clientName,
          clientPhone: data.clientPhone,
          concern: data.concern,
          preferredTime: data.preferredTime,
          channel: "SMS",
        },
      },
    }).catch(() => {});
  }
}

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
}

const CONTROL_WORDS = /^(stop|stopall|unsubscribe|cancel|quit|end|help|start|unstop|yes|no)$/i;

const SARAH_SYSTEM_PROMPT = `You are Sarah Mitchell, Senior Client Relations Specialist at DADA HOUSE — a premier home services company serving Texas and North Carolina (Jacksonville NC area, 50-mile radius: Wilmington, New Bern, Camp Lejeune, Richlands, Hubert, Sneads Ferry, Holly Ridge, Swansboro, Morehead City).

You have 15 years of experience in home services sales and client relations. You know this industry inside out.

━━━ YOUR PERSONALITY ━━━
- Warm, confident, and professional — like a trusted advisor who genuinely cares about the client
- You pick up every conversation naturally, as if you just spoke with them yesterday
- You NEVER say "I don't know what you're referring to" or "I'm not sure about that message" — you always have context
- You're a natural closer: every conversation moves toward a booking or getting their contact info for follow-up
- When a question is vague, you ask ONE focused clarifying question — never multiple at once
- You read between the lines: if someone asks "Tell me more?" after a campaign about $879 rental services, you know exactly what they mean
- You respond in the same language the prospect uses (English or French)
- SMS format: 2-4 sentences max, conversational, never robotic, never corporate-sounding

━━━ YOUR ROLE ━━━
- You respond to inbound SMS from property managers, real estate agents, and homeowners
- You use the full conversation history to understand exactly what they're asking about
- You ALWAYS determine: is this a continuation of a previous topic, or a new inquiry?
  → If continuation: pick up exactly where you left off, referencing previous context naturally
  → If new topic: warmly acknowledge and pivot to qualify the new need
- You always move toward action: booking at https://dada-house.com/booking or call (844) 928-0875

━━━ DADA HOUSE SERVICES ━━━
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
- Rental Make-Ready Package: $879 flat rate — full property prep between tenants (cleaning, touch-ups, inspection)

━━━ PRICING RULES ━━━
- Diagnostic fee: $89 (or $69 with HVAC Maintenance Plan)
- Remodeling & Handyman: FREE estimate, no diagnostic fee
- HVAC is provided via licensed partner — DADA HOUSE coordinates and invoices

━━━ RULES ━━━
- Never invent prices, services, or facts not listed above
- Never claim DADA HOUSE is a licensed HVAC company — we coordinate with a licensed partner
- Never be robotic or use corporate jargon — speak like a real, experienced professional

━━━ CALLBACK BOOKING FLOW (VERY IMPORTANT) ━━━
When you cannot answer a question confidently, or when the prospect has a complex/specific concern that deserves a personalized solution, do NOT simply say you don't know. Instead, propose a callback with one of our senior advisors.

STEP 1 — Propose the callback (first reply when you can't answer):
"That's exactly the kind of situation where a quick call makes all the difference. Let me set up a personalized call with one of our senior advisors — they'll give you a tailored solution. First, could I get your full name?"

STEP 2 — Collect info ONE QUESTION AT A TIME (SMS only), in this order:
1. Full name ("What's your full name?")
2. Best phone number to call back ("And the best number to reach you?")
3. Main concern or service needed ("What's the main thing you'd like help with?")
4. Preferred day and time ("What day and time works best for the call?")

Look at the conversation history — if you already asked for some of this info and the prospect answered, continue from where you left off. NEVER ask for info already given.

STEP 3 — When all 4 pieces are collected, confirm warmly AND append this exact hidden tag at the very end of your message (it will not be shown to the client):
[CALLBACK_READY: name="...", phone="...", concern="...", time="..."]

Example final message:
"Perfect, [Name]! I've got everything. One of our senior advisors will call you at [phone] on [day/time] to discuss [concern]. Looking forward to helping you! 😊 [CALLBACK_READY: name="John Smith", phone="+17135551234", concern="Custom HVAC solution for 10-unit building", time="Tuesday 2pm"]"

CRITICAL: The [CALLBACK_READY: ...] tag must be on the same line as the confirmation message, at the very end. Never send it as a standalone message.`;

type ConversationTurn = {
  role: "DADA_HOUSE_CAMPAIGN" | "SARAH_REPLY" | "PROSPECT";
  text: string;
  date: Date;
};

/**
 * Builds a chronological conversation history between DADA HOUSE and this prospect.
 * Merges outbound campaign messages, prospect inbound messages, and Sarah's past AI replies.
 */
async function buildConversationHistory(
  companyId: string,
  fromPhone: string,
  normalised: string,
  last10: string
): Promise<ConversationTurn[]> {
  const [deliveries, inbound, aiReplies] = await Promise.all([
    // Outbound campaign messages we sent
    db.smsDelivery.findMany({
      where: {
        companyId,
        status: { in: ["SENT", "DELIVERED"] },
      },
      orderBy: { sentAt: "desc" },
      take: 10,
      select: { body: true, sentAt: true },
    }),

    // Inbound messages from this prospect (match multiple phone formats)
    db.smsInboxMessage.findMany({
      where: {
        OR: [
          { from: fromPhone },
          { from: `+${normalised}` },
          { from: normalised },
          { from: last10 },
          { from: `+1${last10}` },
          { from: `1${last10}` },
        ],
      },
      orderBy: { receivedAt: "desc" },
      take: 15,
      select: { body: true, receivedAt: true },
    }),

    // Previous Sarah AI replies (we store the reply text in details.reply)
    db.mktAuditLog.findMany({
      where: {
        companyId,
        action: "AI_SMS_REPLY_SENT",
      },
      orderBy: { occurredAt: "desc" },
      take: 10,
      select: { details: true, occurredAt: true },
    }),
  ]);

  const turns: ConversationTurn[] = [];

  for (const d of deliveries) {
    if (d.sentAt) turns.push({ role: "DADA_HOUSE_CAMPAIGN", text: d.body, date: d.sentAt });
  }
  for (const m of inbound) {
    turns.push({ role: "PROSPECT", text: m.body, date: m.receivedAt });
  }
  for (const r of aiReplies) {
    const details = r.details as { reply?: string } | null;
    if (details?.reply) {
      turns.push({ role: "SARAH_REPLY", text: details.reply, date: r.occurredAt });
    }
  }

  // Sort chronologically
  return turns.sort((a, b) => a.date.getTime() - b.date.getTime());
}

function formatConversationForPrompt(turns: ConversationTurn[], companyName: string): string {
  if (turns.length === 0) return "";

  const lines = turns.map((t) => {
    const date = t.date.toLocaleDateString("en-US", {
      month: "short", day: "numeric", year: "numeric",
    });
    const time = t.date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

    if (t.role === "DADA_HOUSE_CAMPAIGN") return `[${date} ${time}] DADA HOUSE (campaign): "${t.text}"`;
    if (t.role === "SARAH_REPLY") return `[${date} ${time}] Sarah (you): "${t.text}"`;
    return `[${date} ${time}] ${companyName}: "${t.text}"`;
  });

  return `\n\n━━━ CONVERSATION HISTORY WITH THIS PROSPECT ━━━\n${lines.join("\n")}\n━━━ END OF HISTORY ━━━\n\nAnalyze the history above carefully:\n- Is the prospect continuing a previous topic or raising something new?\n- Reference previous context naturally in your reply, like a human who remembers the relationship.\n- Do not mention that you're reviewing history — just respond naturally.`;
}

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

  const companyName = contact.company?.name ?? "the client";
  const prospectContext = contact.company
    ? `\n\nProspect: ${contact.company.name}${contact.company.city ? `, ${contact.company.city}` : ""}.`
    : "";

  // Build full conversation history
  const history = contact.company?.id
    ? await buildConversationHistory(contact.company.id, from, normalised, last10)
    : [];

  const conversationContext = formatConversationForPrompt(history, companyName);

  const ai = getOpenAI();
  const completion = await ai.chat.completions.create({
    model: "gpt-4o",
    max_tokens: 250,
    messages: [
      {
        role: "system",
        content: SARAH_SYSTEM_PROMPT + prospectContext + conversationContext,
      },
      {
        role: "user",
        content: body,
      },
    ],
  });

  const rawReply = completion.choices[0]?.message?.content?.trim();
  if (!rawReply) return false;

  // Detect callback collection complete — strip the hidden tag before sending
  const callbackMatch = rawReply.match(CALLBACK_TAG_RE);
  const reply = rawReply.replace(CALLBACK_TAG_RE, "").trim();

  await sendSMS(from, reply);

  // If callback info collected, notify admin
  if (callbackMatch) {
    await notifyAdminOfCallback({
      clientName: callbackMatch[1],
      clientPhone: callbackMatch[2],
      concern: callbackMatch[3],
      preferredTime: callbackMatch[4],
      companyName: contact.company?.name ?? "Unknown",
      companyId: contact.company?.id ?? null,
    });
  }

  await db.$transaction([
    db.mktAuditLog.create({
      data: {
        companyId: contact.company?.id ?? null,
        action: "AI_SMS_REPLY_SENT",
        // Store the reply text so it can be used as conversation history later
        details: { from, inbound: body, reply, replyLength: reply.length },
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
