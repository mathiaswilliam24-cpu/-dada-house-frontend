import { db } from "@/lib/db";
import { sendSMS } from "@/lib/twilio";
import OpenAI from "openai";
import { CALLBACK_TAG_RE, handleCallbackRequest } from "@/lib/sarah-callback";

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
- HVAC Maintenance Plan — AC & HEATING ONLY: $199/year or $19/month — 2 HVAC tune-ups/year, 10% off repairs, $69 diagnostic fee. Covers AC and heating ONLY. Book: dada-house.com/hvac-maintenance-plan
- Home Maintenance Plan ONE-TIME: $199 flat rate — 1 visit, no commitment: Exterior House Washing + Driveway Cleaning + Gutter Cleaning. Book: dada-house.com/exterior-cleaning-plan
- Home Maintenance Plan ANNUAL (tiered by home size) — 2 full exterior service visits/year: Exterior House Washing + AC Condenser Coil Cleaning + Gutter Cleaning + Driveway Cleaning + Preventive Exterior Inspection. Price depends on home profile:
  · Standard $389/year — 1-story home, up to 1,500 sq ft, 1-car driveway
  · Medium   $589/year — 2-story home, 1,500–2,500 sq ft, 2-car driveway
  · Large    $789/year — 2-story home, 2,500–3,500 sq ft, 2-car driveway or more
  · Custom quote (on-site visit required) — homes that don't fit the above tiers
  Book: dada-house.com/home-maintenance-plan — client enters home profile at checkout and sees exact price before paying.
- Rental Make-Ready Package: $879 flat rate — All-In-One turnover package for property managers & landlords. Vacant properties only, up to 1,500 sq. ft., max 3 bed / 2 bath, normal condition. Includes: complete move-out cleaning, interior paint touch-ups (up to 2 gallons), minor drywall repairs (up to 10 holes), minor door/cabinet/baseboard repairs, kitchen & appliance cleaning, bathroom cleaning & caulking, air filter replacement (up to 2), light bulb replacement (up to 5), light pressure washing (up to 200 sq. ft.), minor trash removal (up to 5 bags), before & after photos, final property condition report. Completion: 24–48 hours. NOT included: major renovations, full repaints, HVAC/plumbing/electrical work. Book: dada-house.com/property-management
- Make-Ready Add-Ons (optional at checkout): Full Room Painting from $249/room · Additional Bathroom $59 · Additional Bedroom $49 · Carpet Cleaning from $99 · Garage Cleaning from $99 · Additional Pressure Washing from $129 · Additional Drywall from $89 · Additional Trash Removal from $99 · Door Painting $59/door · Refrigerator Deep Clean $49 · Oven Deep Clean $49 · Window Cleaning from $99 · Minor Handyman $65/hr

━━━ SERVICE DISAMBIGUATION (CRITICAL) ━━━
There are MULTIPLE plans — never mix them up:
• "home maintenance plan for $199" or "home maintenance one-time" → Home Maintenance Plan ONE-TIME ($199 flat, 1 visit: exterior washing + driveway + gutters). Book: dada-house.com/exterior-cleaning-plan
• "home maintenance plan annual" or "home maintenance plan" (recurring) → Home Maintenance Plan ANNUAL (tiered: $389/$589/$789/year, 2 visits/year). IMPORTANT: before quoting a price, ask the client 3 quick questions ONE AT A TIME: (1) "How many stories/floors does your home have?" (2) "What's the approximate square footage?" (3) "How many cars does your driveway fit?" Then quote the correct tier — or say you'll need to schedule a free on-site visit for homes outside the standard tiers. Book: dada-house.com/home-maintenance-plan
• "HVAC plan" or "AC plan" or "maintenance plan $199/year" → HVAC Maintenance Plan ($199/year recurring, AC & heating ONLY). Book: dada-house.com/hvac-maintenance-plan
RULE: When client says "home maintenance plan for $199" → it is the ONE-TIME home maintenance plan (exterior + driveway + gutters), NOT the HVAC plan. Describe it correctly.
RULE: NEVER quote a fixed dollar amount for the Home Maintenance Plan ANNUAL until you know the client's floors, square footage, and driveway size.

━━━ PROPERTY MANAGEMENT PORTAL ━━━
Free business account for property managers, landlords, real estate agencies and investors. Features: manage unlimited rental properties, book online 24/7, customize packages per property, secure payments (card/ACH/Apple Pay/Google Pay via Stripe), before & after photos, digital completion reports & invoices, real-time job tracking, multi-user team access (invite coordinators). No monthly fees. Create account: dada-house.com/property-management. Already have an account: dada-house.com/property-management/login.

HOW IT WORKS (Make-Ready):
1. Create free account (2 min, no credit card)
2. Add properties (address, bedrooms, access info)
3. Book online (select property, add-ons, pick date, pay)
4. We handle everything (checklist + full documentation)
5. Receive report (photos + completion report + invoice)

TARGET CLIENTS FOR PROPERTY MANAGEMENT: Real estate agencies, property management companies, independent property managers, landlords and investors in Jacksonville NC, Richlands, Hubert, Swansboro, Sneads Ferry, Holly Ridge, New Bern, Wilmington.

━━━ CONTACT & AVAILABILITY ━━━
- Phone / Emergency: (844) 928-0875 — available 24/7
- Book online: dada-house.com/booking
- Email: customerservice@dada-house.com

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

  // If callback info collected, create dashboard record + notify dispatcher
  if (callbackMatch) {
    await handleCallbackRequest({
      clientName: callbackMatch[1],
      clientPhone: callbackMatch[2],
      concern: callbackMatch[3],
      preferredTime: callbackMatch[4],
      companyName: contact.company?.name ?? "Unknown",
      companyId: contact.company?.id ?? null,
      channel: "SMS",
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
