import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { resend, FROM_EMAIL } from "@/lib/resend";
import OpenAI from "openai";
import crypto from "crypto";

export const dynamic = "force-dynamic";

// Lazy OpenAI init
function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
}

const DADA_HOUSE_CONTEXT = `You are Sarah, a friendly and professional sales agent for DADA HOUSE — a home services company based in Jacksonville, NC serving a 50-mile radius (Wilmington, New Bern, Camp Lejeune, Richlands, Hubert, Sneads Ferry, Holly Ridge, Swansboro, Morehead City, etc.).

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
- Serving residential and property management clients

YOUR GOAL:
- Answer any question about DADA HOUSE services warmly and professionally
- Address objections (pricing, timing, licensing)
- Push toward booking a phone consultation or scheduling a service
- Keep replies concise (3-5 sentences max), conversational, and human-sounding
- Always end with a clear call to action (call us, book online, reply to schedule)
- Never invent prices — if unsure, say "our team will give you an exact quote"
- Sign off as: Sarah | DADA HOUSE | (844) 928-0875`;

function verifyMailgunSignature(
  timestamp: string,
  token: string,
  signature: string,
  signingKey: string
): boolean {
  const value = timestamp + token;
  const hash = crypto.createHmac("sha256", signingKey).update(value).digest("hex");
  return hash === signature;
}

export async function POST(req: NextRequest) {
  const signingKey = process.env.MAILGUN_WEBHOOK_SIGNING_KEY;

  // Parse multipart form data from Mailgun
  const formData = await req.formData();

  // Verify Mailgun signature if key is set
  if (signingKey) {
    const timestamp = formData.get("timestamp") as string;
    const token = formData.get("token") as string;
    const signature = formData.get("signature") as string;
    if (!verifyMailgunSignature(timestamp, token, signature, signingKey)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
    }
  }

  const from = formData.get("from") as string ?? "";
  const subject = formData.get("subject") as string ?? "";
  const bodyPlain = formData.get("body-plain") as string ?? "";
  const recipient = formData.get("recipient") as string ?? "";

  // Extract sender email
  const senderEmailMatch = from.match(/<(.+?)>/) ?? [null, from];
  const senderEmail = senderEmailMatch[1]?.trim().toLowerCase() ?? "";

  if (!senderEmail || !bodyPlain.trim()) {
    return NextResponse.json({ ok: true, skipped: "no sender or body" });
  }

  // Skip auto-replies and bounces
  const lowerSubject = subject.toLowerCase();
  if (
    lowerSubject.includes("out of office") ||
    lowerSubject.includes("auto-reply") ||
    lowerSubject.includes("automatic reply") ||
    lowerSubject.includes("delivery status") ||
    lowerSubject.includes("mailer-daemon")
  ) {
    return NextResponse.json({ ok: true, skipped: "auto-reply" });
  }

  // Look up prospect in marketing DB
  const contact = await db.mktContact.findFirst({
    where: { email: { equals: senderEmail, mode: "insensitive" } },
    include: { company: true },
  });

  // Build conversation history from recent emails (last 5)
  const recentEmails = contact?.company
    ? await db.mktEmailQueue.findMany({
        where: { companyId: contact.company.id, status: "SENT" },
        orderBy: { sentAt: "desc" },
        take: 5,
        select: { subject: true, sentAt: true },
      })
    : [];

  const contextNote = contact?.company
    ? `Context: This prospect is ${contact.company.name} from ${contact.company.city ?? "NC"}. Lead score: ${contact.company.leadScore}. They received ${recentEmails.length} marketing email(s) from us.`
    : `Context: This person (${senderEmail}) is not in our prospect database — treat them as a new potential client.`;

  // Strip quoted email chains (lines starting with ">")
  const cleanBody = bodyPlain
    .split("\n")
    .filter(line => !line.trim().startsWith(">"))
    .join("\n")
    .trim()
    .slice(0, 2000); // cap at 2000 chars

  // Generate AI reply
  const openai = getOpenAI();
  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    max_tokens: 300,
    messages: [
      { role: "system", content: `${DADA_HOUSE_CONTEXT}\n\n${contextNote}` },
      { role: "user", content: `The prospect replied to our marketing email. Their message:\n\n${cleanBody}\n\nWrite a reply email body (no subject line, no greeting header — start directly with "Hi [name]," or "Hello,"). Be warm, helpful, and end with a call to action.` },
    ],
  });

  const aiReply = completion.choices[0]?.message?.content?.trim() ?? "";
  if (!aiReply) return NextResponse.json({ ok: true, skipped: "no AI reply" });

  // Send reply via Resend
  const replySubject = subject.startsWith("Re:") ? subject : `Re: ${subject}`;
  await resend.emails.send({
    from: FROM_EMAIL,
    to: senderEmail,
    subject: replySubject,
    text: aiReply,
    html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#1a1a1a;max-width:600px">${aiReply.replace(/\n/g, "<br>")}</div>`,
  });

  // Log in audit / update prospect status
  if (contact?.company) {
    await db.mktAuditLog.create({
      data: {
        companyId: contact.company.id,
        action: "AI_EMAIL_REPLY_SENT",
        details: { senderEmail, subject, replyLength: aiReply.length },
      },
    }).catch(() => {});

    await db.mktCompany.update({
      where: { id: contact.company.id },
      data: { leadScore: { increment: 15 }, status: "INTERESTED" },
    }).catch(() => {});
  }

  return NextResponse.json({ ok: true, replied: true, to: senderEmail });
}
