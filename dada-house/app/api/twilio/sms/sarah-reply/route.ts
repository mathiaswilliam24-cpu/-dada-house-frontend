import { NextRequest, NextResponse } from "next/server";
import { validateTwilioRequest } from "@/lib/twilio-validate";
import { db } from "@/lib/db";
import { sendSMS } from "@/lib/twilio";
import OpenAI from "openai";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
}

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

function twimlOk() {
  return new NextResponse(
    "<?xml version='1.0' encoding='UTF-8'?><Response></Response>",
    { headers: { "Content-Type": "text/xml" } }
  );
}

export async function POST(req: NextRequest) {
  const invalid = await validateTwilioRequest(req);
  if (invalid) return invalid;

  const formData = await req.formData();
  const from = String(formData.get("From") ?? "").trim();
  const body = String(formData.get("Body") ?? "").trim();

  if (!from || !body) return twimlOk();

  // Skip STOP/HELP/UNSTOP — handled by Twilio automatically
  const controlWords = /^(stop|stopall|unsubscribe|cancel|quit|end|help|start|unstop|yes|no)$/i;
  if (controlWords.test(body.trim())) return twimlOk();

  // Look up prospect by phone
  const normalised = from.replace(/\D/g, "");
  const contact = await db.mktContact.findFirst({
    where: {
      OR: [
        { phone: from },
        { phone: `+${normalised}` },
        { phone: normalised },
      ],
      suppressedAt: null,
    },
    include: {
      company: { select: { id: true, name: true, city: true, leadScore: true } },
    },
  });

  if (!process.env.OPENAI_API_KEY) {
    console.warn("Sarah SMS: OPENAI_API_KEY not set — skipping reply");
    return twimlOk();
  }

  const prospectContext = contact?.company
    ? `The prospect is ${contact.company.name}${contact.company.city ? ` from ${contact.company.city}` : ""}.`
    : "";

  try {
    const ai = getOpenAI();
    const completion = await ai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 200,
      messages: [
        { role: "system", content: SARAH_SYSTEM_PROMPT + (prospectContext ? `\n\n${prospectContext}` : "") },
        { role: "user", content: body },
      ],
    });

    const reply = completion.choices[0]?.message?.content?.trim();
    if (!reply) return twimlOk();

    // Send SMS reply
    await sendSMS(from, reply);

    // Log + update lead score
    await db.$transaction([
      db.mktAuditLog.create({
        data: {
          companyId: contact?.company?.id ?? null,
          action: "AI_SMS_REPLY_SENT",
          details: { from, inbound: body, replyLength: reply.length },
        },
      }),
      ...(contact?.company
        ? [
            db.mktCompany.update({
              where: { id: contact.company.id },
              data: { leadScore: { increment: 15 }, status: "INTERESTED" },
            }),
          ]
        : []),
    ]);
  } catch (err) {
    console.error("Sarah SMS reply error:", err);
  }

  return twimlOk();
}
