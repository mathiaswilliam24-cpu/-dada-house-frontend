import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// POST /api/admin/mkt/sequences/seed-link-clicked
// Creates the default "Link Clicked Follow-up" sequence if it doesn't exist yet.
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const forceUpdate = searchParams.get("update") === "1";

  const existing = await db.mktSequence.findFirst({
    where: { triggerType: "LINK_CLICKED" },
    include: { steps: true },
  });

  if (existing && !forceUpdate) {
    return NextResponse.json({ message: "Already exists", sequence: existing });
  }

  // If updating: delete existing steps and recreate
  if (existing) {
    await db.mktSequenceStep.deleteMany({ where: { sequenceId: existing.id } });
  }

  const baseUrl = (process.env.NEXTAUTH_URL ?? "https://dada-house.com").replace("localhost:3000", "dada-house.com");

  const stepsData = [
          {
            stepNumber: 1,
            stepType: "EMAIL",
            delayDays: 2,
            sendHour: 9,
            subject: "Still thinking it over? We're here to help.",
            htmlContent: `<p>Hi {{contact_first_name}},</p>
<p>We noticed you checked out our Make-Ready package for property managers in {{city}}. We'd love to answer any questions you have.</p>
<p>Our all-inclusive Make-Ready service starts at <strong>$879</strong> and covers cleaning, painting touch-ups, minor repairs, and a final walk-through — so your unit is move-in ready fast.</p>
<p>{{tracked_offer_link}}</p>
<p>Or just reply to this email and we'll be in touch within the hour.</p>
<p>— The DADA HOUSE Team<br>{{phone_link}}</p>
<p style="font-size:12px;color:#94a3b8"><a href="{{unsubscribe_link}}">Unsubscribe</a></p>`,
          },
          {
            stepNumber: 2,
            stepType: "SMS",
            delayDays: 4,
            sendHour: 10,
            subject: "",
            htmlContent: "",
            smsContent: `Hi {{contact_first_name}}, DADA HOUSE here! You checked out our Make-Ready package. Any questions? We cover {{city}} — cleaning, painting & repairs in one visit for $879 flat. Call (844) 928-0875 or visit dada-house.com. Reply STOP to opt out.`,
          },
          {
            stepNumber: 3,
            stepType: "EMAIL",
            delayDays: 6,
            sendHour: 10,
            subject: "Quick question about your property in {{city}}",
            htmlContent: `<p>Hi {{contact_first_name}},</p>
<p>I wanted to follow up one more time. Many property managers in Jacksonville NC use our Make-Ready service between tenants to cut vacancy time in half.</p>
<p>If pricing or timing is an issue, we're flexible — let's talk.</p>
<p>{{tracked_offer_link}}</p>
<p>Call or text us anytime: {{phone_link}}</p>
<p>— DADA HOUSE<br><em>Licensed contractor work, fully insured.</em></p>
<p style="font-size:12px;color:#94a3b8"><a href="{{unsubscribe_link}}">Unsubscribe</a></p>`,
          },
          {
            stepNumber: 4,
            stepType: "EMAIL",
            delayDays: 10,
            sendHour: 9,
            subject: "Last note from DADA HOUSE — Jacksonville NC",
            htmlContent: `<p>Hi {{contact_first_name}},</p>
<p>This is my last follow-up. If the timing isn't right, no problem — keep us in mind for your next turn.</p>
<p>When you're ready, our Make-Ready teams are booking fast in {{city}}. Reserve your slot: {{tracked_offer_link}}</p>
<p>Thank you for your time.</p>
<p>— DADA HOUSE<br>{{phone_link}}</p>
<p style="font-size:12px;color:#94a3b8"><a href="{{unsubscribe_link}}">Unsubscribe</a></p>`,
          },
  ];

  const sequence = existing
    ? await db.mktSequence.update({
        where: { id: existing.id },
        data: { steps: { create: stepsData } },
        include: { steps: true },
      })
    : await db.mktSequence.create({
        data: {
          name: "Link Clicked — Follow-up",
          description: "Auto-sent to prospects who clicked a tracked link but haven't registered yet.",
          triggerType: "LINK_CLICKED",
          conversionGoal: "REGISTER",
          restDaysBefore: 60,
          isActive: true,
          steps: { create: stepsData },
        },
        include: { steps: true },
      });

  return NextResponse.json({ created: true, sequence }, { status: 201 });
}
