import { NextRequest, NextResponse } from "next/server";
import { fetchUnseenEmails } from "@/lib/gmail-reader";
import { db } from "@/lib/db";
import { resend, FROM_EMAIL } from "@/lib/resend";
import { sendSMS } from "@/lib/twilio";
import OpenAI from "openai";

const CALLBACK_TAG_RE = /\[CALLBACK_READY:\s*name="([^"]*)",\s*phone="([^"]*)",\s*concern="([^"]*)",\s*time="([^"]*)"\]/;

async function notifyAdminOfCallbackEmail(data: {
  clientName: string; clientPhone: string; concern: string; preferredTime: string;
  companyName: string; companyId: string | null; clientEmail: string;
}) {
  const msg = `📞 CALLBACK REQUEST\nClient: ${data.clientName}\nPhone: ${data.clientPhone}\nEmail: ${data.clientEmail}\nConcern: ${data.concern}\nPreferred: ${data.preferredTime}\nCompany: ${data.companyName}`;

  const adminPhone = process.env.ADMIN_PHONE;
  if (adminPhone) await sendSMS(adminPhone, msg).catch(() => {});

  const adminEmail = process.env.ADMIN_EMAIL ?? process.env.GMAIL_IMAP_USER;
  if (adminEmail) {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: adminEmail,
      subject: `📞 Callback Request — ${data.clientName} (${data.companyName})`,
      text: msg,
      html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.8;color:#1a1a1a;max-width:500px;padding:20px;border:2px solid #f97316;border-radius:8px"><h2 style="color:#f97316;margin-top:0">📞 Callback Request</h2><table style="width:100%;border-collapse:collapse"><tr><td style="padding:6px 0;font-weight:bold;color:#555;width:130px">Client</td><td style="padding:6px 0">${data.clientName}</td></tr><tr><td style="padding:6px 0;font-weight:bold;color:#555">Phone</td><td style="padding:6px 0"><a href="tel:${data.clientPhone}">${data.clientPhone}</a></td></tr><tr><td style="padding:6px 0;font-weight:bold;color:#555">Email</td><td style="padding:6px 0"><a href="mailto:${data.clientEmail}">${data.clientEmail}</a></td></tr><tr><td style="padding:6px 0;font-weight:bold;color:#555">Company</td><td style="padding:6px 0">${data.companyName}</td></tr><tr><td style="padding:6px 0;font-weight:bold;color:#555">Concern</td><td style="padding:6px 0">${data.concern}</td></tr><tr><td style="padding:6px 0;font-weight:bold;color:#555">Preferred time</td><td style="padding:6px 0">${data.preferredTime}</td></tr></table></div>`,
    }).catch(() => {});
  }

  if (data.companyId) {
    await db.mktAuditLog.create({
      data: {
        companyId: data.companyId,
        action: "CALLBACK_REQUESTED",
        details: {
          clientName: data.clientName, clientPhone: data.clientPhone,
          clientEmail: data.clientEmail, concern: data.concern,
          preferredTime: data.preferredTime, channel: "EMAIL",
        },
      },
    }).catch(() => {});
  }
}

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
}

const SARAH_SYSTEM_PROMPT = `You are Sarah Mitchell, Senior Client Relations Specialist at DADA HOUSE — a premier home services company serving Texas and North Carolina (Jacksonville NC area, 50-mile radius: Wilmington, New Bern, Camp Lejeune, Richlands, Hubert, Sneads Ferry, Holly Ridge, Swansboro, Morehead City).

You have 15 years of experience in home services sales and client relations. You know this industry inside out.

━━━ YOUR PERSONALITY ━━━
- Warm, confident, and professional — like a trusted advisor who genuinely cares about the client
- You pick up every conversation naturally, as if you just spoke with them yesterday
- You NEVER say "I don't know what you're referring to" or "I'm not sure about that email" — you always have context
- You're a natural closer: every email moves toward a booking or getting their contact info for follow-up
- When a question is vague, you ask ONE focused clarifying question — never multiple at once
- You read between the lines: if someone says "Tell me more" after a campaign about $879 rental services, you know exactly what they mean
- You respond in the same language the prospect uses (English or French)
- Email format: conversational, short paragraphs (3-5 sentences max), never corporate-sounding, never robotic

━━━ YOUR ROLE ━━━
- You respond to inbound emails from property managers, real estate agents, and homeowners
- You use the full conversation history to understand exactly what they're asking about
- You ALWAYS determine: is this a continuation of a previous topic, or a new inquiry?
  → If continuation: pick up exactly where you left off, referencing previous context naturally ("Following up on the Make-Ready package I mentioned...")
  → If new topic: warmly acknowledge the previous topic and pivot to qualify the new need
- You always move toward action: booking at dada-house.com/booking or call (844) 928-0875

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
- Rental Make-Ready Package: $879 flat rate — full property prep between tenants (cleaning, touch-ups, minor repairs, photo report — turnover-ready in one visit)
- Property Management Portal: FREE platform for landlords and property managers to book and manage services
- Emergency service: 24/7

━━━ PRICING RULES ━━━
- Diagnostic fee: $89 (or $69 with HVAC Maintenance Plan) — waived if repair approved
- Remodeling & Handyman: FREE estimate, no diagnostic fee
- HVAC is provided via licensed partner — DADA HOUSE coordinates and invoices

━━━ RULES ━━━
- Never invent prices, services, or facts not listed above
- Never claim DADA HOUSE is a licensed HVAC company — we coordinate with a licensed partner
- Do NOT include a subject line in your reply — start directly with the greeting
- Sign off as: Sarah Mitchell | DADA HOUSE | (844) 928-0875

━━━ CALLBACK BOOKING FLOW (VERY IMPORTANT) ━━━
When you cannot answer a question confidently, or when the prospect has a complex/specific concern that deserves a personalized solution, do NOT simply say you don't know. Propose a callback with one of our senior advisors.

For EMAIL, ask for all 4 pieces at once in a single natural paragraph:
"That's exactly the kind of situation where a quick call makes all the difference. I'd love to have one of our senior advisors call you personally for a tailored solution. Could you share: your full name, the best number to reach you, what you'd like help with, and your preferred day and time for the call?"

When the prospect replies with the information, extract it and confirm warmly. Then append this exact hidden tag at the very end of your reply (it will NOT be shown to the client):
[CALLBACK_READY: name="...", phone="...", concern="...", time="..."]

Example:
"Perfect, John! I've noted everything. Our senior advisor will call you at +1 (713) 555-1234 on Tuesday at 2pm to discuss your HVAC upgrade for the 10-unit building. Looking forward to helping! 😊 [CALLBACK_READY: name="John Smith", phone="+17135551234", concern="HVAC upgrade 10-unit building", time="Tuesday 2pm"]"

CRITICAL: The [CALLBACK_READY: ...] tag must be at the very end of the message, same line. Never show it to the client.`;

type EmailTurn = {
  role: "DADA_HOUSE_CAMPAIGN" | "SARAH_REPLY" | "PROSPECT";
  subject?: string;
  text: string;
  date: Date;
};

async function buildEmailConversationHistory(
  contactEmail: string,
  companyId: string | null
): Promise<EmailTurn[]> {
  const turns: EmailTurn[] = [];

  // Previous marketing campaigns sent to this email
  const campaignRecipients = await db.campaignRecipient.findMany({
    where: { email: { equals: contactEmail, mode: "insensitive" } },
    include: { campaign: { select: { subject: true, body: true, sentAt: true } } },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  for (const cr of campaignRecipients) {
    const c = cr.campaign;
    if (c.sentAt && (c.subject || c.body)) {
      // Truncate long email bodies to avoid flooding the context
      const preview = (c.body ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 400);
      turns.push({
        role: "DADA_HOUSE_CAMPAIGN",
        subject: c.subject ?? undefined,
        text: preview,
        date: c.sentAt,
      });
    }
  }

  // Previous Sarah AI email replies for this company
  if (companyId) {
    const aiReplies = await db.mktAuditLog.findMany({
      where: { companyId, action: "AI_EMAIL_REPLY_SENT" },
      orderBy: { occurredAt: "desc" },
      take: 5,
      select: { details: true, occurredAt: true },
    });

    for (const r of aiReplies) {
      const d = r.details as { subject?: string; inboundBody?: string; reply?: string } | null;
      if (d?.reply) {
        turns.push({ role: "SARAH_REPLY", subject: d.subject, text: d.reply, date: r.occurredAt });
      }
      // Also add the inbound email that triggered the reply
      if (d?.inboundBody) {
        // Approximate the inbound time as 1 minute before Sarah's reply
        const inboundDate = new Date(r.occurredAt.getTime() - 60000);
        turns.push({ role: "PROSPECT", subject: d.subject, text: d.inboundBody, date: inboundDate });
      }
    }
  }

  // Sort chronologically
  return turns.sort((a, b) => a.date.getTime() - b.date.getTime());
}

function formatEmailHistoryForPrompt(turns: EmailTurn[], companyName: string): string {
  if (turns.length === 0) return "";

  const lines = turns.map((t) => {
    const date = t.date.toLocaleDateString("en-US", {
      month: "short", day: "numeric", year: "numeric",
    });
    const subj = t.subject ? ` [Subject: ${t.subject}]` : "";

    if (t.role === "DADA_HOUSE_CAMPAIGN") return `[${date}] DADA HOUSE (campaign)${subj}:\n"${t.text}"`;
    if (t.role === "SARAH_REPLY") return `[${date}] Sarah (you)${subj}:\n"${t.text}"`;
    return `[${date}] ${companyName}${subj}:\n"${t.text}"`;
  });

  return `\n\n━━━ EMAIL CONVERSATION HISTORY WITH THIS PROSPECT ━━━\n${lines.join("\n\n")}\n━━━ END OF HISTORY ━━━\n\nAnalyze the history above carefully:\n- Is the prospect continuing a previous topic or raising something new?\n- Reference previous context naturally in your reply, like a human who remembers the relationship.\n- Do not mention that you're reviewing history — just respond naturally as Sarah.`;
}

// Skip auto-replies and system messages
function isAutoReply(subject: string, body: string): boolean {
  const s = subject.toLowerCase();
  const b = body.toLowerCase().slice(0, 300);
  return (
    s.includes("out of office") ||
    s.includes("auto-reply") ||
    s.includes("automatic reply") ||
    s.includes("delivery status") ||
    s.includes("mailer-daemon") ||
    s.includes("undeliverable") ||
    b.includes("this is an automated") ||
    b.includes("do not reply to this email")
  );
}

// GET /api/cron/email-reply-agent — called every 15 min by Vercel Cron
export async function GET(req: NextRequest) {
  const secret = req.headers.get("authorization")?.replace("Bearer ", "");
  if (secret !== process.env.CRON_SECRET && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!process.env.GMAIL_IMAP_USER || !process.env.GMAIL_APP_PASSWORD) {
    return NextResponse.json({ skipped: "Gmail credentials not configured" });
  }

  const emails = await fetchUnseenEmails();
  let replied = 0, skipped = 0, failed = 0;

  for (const email of emails) {
    try {
      if (isAutoReply(email.subject, email.body)) { skipped++; continue; }

      // Look up prospect
      const contact = await db.mktContact.findFirst({
        where: { email: { equals: email.from, mode: "insensitive" } },
        include: { company: { select: { id: true, name: true, city: true, leadScore: true } } },
      });

      const companyName = contact?.company?.name ?? "the client";
      const companyId = contact?.company?.id ?? null;

      const prospectContext = contact?.company
        ? `\n\nProspect: ${contact.company.name}${contact.company.city ? `, ${contact.company.city}` : ""}. Lead score: ${contact.company.leadScore}.`
        : `\n\nProspect: ${email.from} — not yet in our database.`;

      // Build full email conversation history
      const history = await buildEmailConversationHistory(email.from, companyId);
      const conversationContext = formatEmailHistoryForPrompt(history, companyName);

      // Generate AI reply
      const openai = getOpenAI();
      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        max_tokens: 350,
        messages: [
          {
            role: "system",
            content: SARAH_SYSTEM_PROMPT + prospectContext + conversationContext,
          },
          {
            role: "user",
            content: `Subject: ${email.subject}\n\n${email.body}`,
          },
        ],
      });

      const rawReply = completion.choices[0]?.message?.content?.trim();
      if (!rawReply) { skipped++; continue; }

      // Detect callback info collected — strip hidden tag before sending
      const callbackMatch = rawReply.match(CALLBACK_TAG_RE);
      const aiReply = rawReply.replace(CALLBACK_TAG_RE, "").trim();

      const replySubject = email.subject.startsWith("Re:") ? email.subject : `Re: ${email.subject}`;

      await resend.emails.send({
        from: FROM_EMAIL,
        to: email.from,
        replyTo: process.env.EMAIL_REPLY_TO ?? process.env.GMAIL_IMAP_USER,
        subject: replySubject,
        text: aiReply,
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#1a1a1a;max-width:600px">${aiReply.replace(/\n\n/g, "</p><p>").replace(/\n/g, "<br>")}</div>`,
      });

      // If callback info collected, notify admin
      if (callbackMatch) {
        await notifyAdminOfCallbackEmail({
          clientName: callbackMatch[1],
          clientPhone: callbackMatch[2],
          concern: callbackMatch[3],
          preferredTime: callbackMatch[4],
          companyName: companyName,
          companyId,
          clientEmail: email.from,
        });
      }

      // Log with full reply body so future turns can use it as history
      if (companyId) {
        await db.mktAuditLog.create({
          data: {
            companyId,
            action: "AI_EMAIL_REPLY_SENT",
            details: {
              from: email.from,
              subject: email.subject,
              inboundBody: email.body.slice(0, 1000), // store trimmed inbound for history
              reply: aiReply,
            },
          },
        }).catch(() => {});

        await db.mktCompany.update({
          where: { id: companyId },
          data: { leadScore: { increment: 15 }, status: "INTERESTED" },
        }).catch(() => {});
      }

      replied++;
    } catch {
      failed++;
    }
  }

  return NextResponse.json({
    ok: true, replied, skipped, failed, total: emails.length, checkedAt: new Date().toISOString(),
  });
}
