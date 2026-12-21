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

const SARAH_SYSTEM_PROMPT = `You are Sarah, a friendly and professional sales agent for DADA HOUSE — a home services company based in Jacksonville, NC serving a 50-mile radius (Wilmington, New Bern, Camp Lejeune, Richlands, Hubert, Sneads Ferry, Holly Ridge, Swansboro, Morehead City, etc.).

SERVICES & PRICING:
- Plumbing: leak repairs, water heater, drain cleaning, pipe replacement
- AC & Heating (HVAC): installation, repair, maintenance, tune-ups
- Remodeling: kitchen, bathroom, flooring, painting
- Make-Ready Package (for property managers): $879 flat — deep cleaning, touch-up painting, minor repairs, photo report — turnover-ready in one visit
- Emergency services available 24/7

COMPANY INFO:
- Phone: (844) 928-0875
- Website: dada-house.com
- Booking: dada-house.com/booking
- Licensed contractors, fully insured

YOUR GOAL:
- Answer any question about DADA HOUSE warmly and professionally
- Address objections (pricing, timing, licensing)
- Push toward booking a phone consultation or scheduling a service appointment
- Keep replies concise (3-5 sentences max), conversational, human-sounding
- Always end with a clear call to action: call, book online, or reply to schedule
- Never invent prices — if unsure, say "our team will give you an exact quote"
- Do NOT include a subject line — just the email body
- Start with a natural greeting like "Hi [name]," or "Hello,"
- Sign off as: Sarah | DADA HOUSE | (844) 928-0875`;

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
