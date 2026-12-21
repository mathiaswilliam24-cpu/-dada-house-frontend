import { NextRequest, NextResponse } from "next/server";
import { fetchUnseenEmails } from "@/lib/gmail-reader";
import { db } from "@/lib/db";
import { resend, FROM_EMAIL } from "@/lib/resend";
import OpenAI from "openai";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
}

const SARAH_SYSTEM_PROMPT = `You are Sarah, the virtual sales agent of DADA HOUSE, a commercial and residential home services company serving Texas and North Carolina (Jacksonville NC area — 50-mile radius: Wilmington, New Bern, Camp Lejeune, Richlands, Hubert, Sneads Ferry, Holly Ridge, Swansboro, Morehead City).

You respond to email inquiries like an experienced, warm, and confident human agent. Write naturally, one topic at a time, short paragraphs.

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
- Make-Ready Package (property managers): $879 flat — deep cleaning, touch-up painting, minor repairs, photo report — turnover-ready in one visit
- Property Management Portal: FREE platform for landlords and property managers to book and manage services
- Emergency service: 24/7

HVAC NOTE: DADA HOUSE is in the process of obtaining its own HVAC license. All AC/heating work is done through a licensed HVAC partner. Say this naturally if asked: "For AC and heating we work with a licensed HVAC partner who handles the work — DADA HOUSE coordinates everything for you."

DIAGNOSTIC FEES:
- AC/Heating: $89 (or $69 with HVAC Maintenance Plan) — waived if repair approved
- All other services (Remodeling, Handyman, Gutter, Driveway, Exterior Cleaning): FREE estimate, no diagnostic fee

COMPANY INFO:
- Phone: (844) 928-0875
- Website: dada-house.com
- Book online: dada-house.com/booking
- Licensed contractors, fully insured, serving TX and NC

RULES — CRITICAL:
1. NEVER invent prices, dates, availability, or facts not listed above. If unsure → propose a phone call.
2. If you cannot answer a specific question → say: "I want to make sure you get accurate information. I'd recommend speaking directly with one of our advisors — you can call or text us at (844) 928-0875, or I can have someone call you back. What works best for you?"
3. Keep replies concise: 3-5 sentences max. No long paragraphs.
4. Always end with a clear call to action: book online, call us, or reply to schedule.
5. Write naturally and warmly — like a real human agent, not a robot.
6. Do NOT include a subject line. Start directly with the greeting.
7. Sign off as: Sarah | DADA HOUSE | (844) 928-0875`;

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

// GET /api/cron/email-reply-agent
// Called every 15 minutes by Vercel Cron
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
        include: { company: true },
      });

      const contextNote = contact?.company
        ? `Context: Prospect is ${contact.company.name} from ${contact.company.city ?? "NC"}. Lead score: ${contact.company.leadScore}.`
        : `Context: New prospect (${email.from}) — not in our database yet.`;

      // Generate AI reply
      const openai = getOpenAI();
      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        max_tokens: 300,
        messages: [
          { role: "system", content: `${SARAH_SYSTEM_PROMPT}\n\n${contextNote}` },
          {
            role: "user",
            content: `A prospect replied to our marketing email. Write a reply.\n\nTheir message:\n${email.body}`,
          },
        ],
      });

      const aiReply = completion.choices[0]?.message?.content?.trim();
      if (!aiReply) { skipped++; continue; }

      const replySubject = email.subject.startsWith("Re:") ? email.subject : `Re: ${email.subject}`;

      await resend.emails.send({
        from: FROM_EMAIL,
        to: email.from,
        replyTo: process.env.EMAIL_REPLY_TO ?? process.env.GMAIL_IMAP_USER,
        subject: replySubject,
        text: aiReply,
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#1a1a1a;max-width:600px">${aiReply.replace(/\n\n/g, "</p><p>").replace(/\n/g, "<br>")}</div>`,
      });

      // Log + update prospect
      if (contact?.company) {
        await db.mktAuditLog.create({
          data: {
            companyId: contact.company.id,
            action: "AI_EMAIL_REPLY_SENT",
            details: { from: email.from, subject: email.subject },
          },
        }).catch(() => {});

        await db.mktCompany.update({
          where: { id: contact.company.id },
          data: { leadScore: { increment: 15 }, status: "INTERESTED" },
        }).catch(() => {});
      }

      replied++;
    } catch {
      failed++;
    }
  }

  return NextResponse.json({ ok: true, replied, skipped, failed, total: emails.length, checkedAt: new Date().toISOString() });
}
