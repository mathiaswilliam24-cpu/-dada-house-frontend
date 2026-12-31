"use client";

export const dynamic = "force-dynamic";

import { useState } from "react";

type Template = {
  id: string;
  category: "sms" | "social" | "email" | "script";
  title: string;
  body: string;
  note?: string;
};

const TEMPLATES: Template[] = [
  {
    id: "sms-1",
    category: "sms",
    title: "SMS — Personal referral",
    body: `Hey [Name]! I use DADA HOUSE for plumbing & AC in Houston — they're really reliable. Use my link to book and you'll get [reward]. 🔧 [YOUR_LINK]`,
    note: "Replace [Name], [reward], and [YOUR_LINK] with your ambassador referral link.",
  },
  {
    id: "sms-2",
    category: "sms",
    title: "SMS — Follow-up after mention",
    body: `Hey, I just sent you my DADA HOUSE referral link. Book any service and get [reward] off your first visit. Houston-based, great team. [YOUR_LINK]`,
  },
  {
    id: "sms-3",
    category: "sms",
    title: "SMS — Season/Urgency",
    body: `Summer heat is here! Get your AC checked before it breaks. I use DADA HOUSE — book through my link: [YOUR_LINK] and get [reward].`,
  },
  {
    id: "social-1",
    category: "social",
    title: "Facebook / Instagram caption",
    body: `Living in Houston means your AC and plumbing have to be on point year-round. 🏠

I've been using @DADA HOUSE for all my home services and I couldn't be happier with the team.

If you need plumbing, AC, heating, or remodeling — book through my personal link and get [reward] on your first service!

👉 [YOUR_LINK]

#HoustonHomes #HVAC #Plumbing #HomeServices #DadaHouse`,
    note: "Works best with a photo of your home or a before/after project.",
  },
  {
    id: "social-2",
    category: "social",
    title: "Short social post (Twitter/X)",
    body: `Houston homeowners — stop guessing and call a pro. DADA HOUSE handles plumbing, AC & remodeling. Book through my link, get [reward]: [YOUR_LINK]`,
  },
  {
    id: "social-3",
    category: "social",
    title: "WhatsApp group message",
    body: `Hey everyone! Quick recommendation for anyone needing home services in Houston. DADA HOUSE does plumbing, AC, heating, electrical — really professional team.

Use my referral link and get [reward] when you book: [YOUR_LINK]

Feel free to DM me if you have questions!`,
  },
  {
    id: "email-1",
    category: "email",
    title: "Email to neighbors / HOA",
    body: `Subject: Houston Home Service Recommendation

Hi [Name],

I wanted to pass along a recommendation for home services in the Houston area.

I've been using DADA HOUSE for plumbing, AC maintenance, and other work around the house. The team is licensed, punctual, and always cleans up after the job.

If you ever need help, you can book through my referral link and get [reward] on your first service:
[YOUR_LINK]

Feel free to reach out if you have any questions about my experience with them.

[Your Name]`,
  },
  {
    id: "email-2",
    category: "email",
    title: "Email subject lines (pick one)",
    body: `• I finally found a reliable plumber in Houston
• My go-to home service team (and a deal for you)
• [Your name]'s recommendation: AC/Plumbing in Houston
• Before summer hits — AC checkup recommendation`,
    note: "Pair with the email body template above.",
  },
  {
    id: "script-1",
    category: "script",
    title: "In-person conversation script",
    body: `"Are you happy with your plumber / AC company?"

[They say no / complain]:
"I actually just switched to DADA HOUSE. They cover plumbing, AC, heating — all in Houston. Really solid team, they always show up. I can send you my referral link, you'll get [reward] off your first booking."

[They say yes]:
"Good to know. If anything changes or you need a second opinion, I can send you a link — a friend of mine referred me and I saved on my first visit."`,
    note: "Keep it conversational. The goal is to offer the link, not to sell.",
  },
  {
    id: "script-2",
    category: "script",
    title: "Video / reel talking points",
    body: `Opening hook (5 sec): "If you're a Houston homeowner, you need to hear this."

Problem (10 sec): "Finding a reliable home service company is a nightmare. I've been burned before."

Solution (15 sec): "I discovered DADA HOUSE — they handle plumbing, AC, heating, remodeling. Licensed, insured, they actually show up."

CTA (10 sec): "Book through my link in bio — you get [reward] off your first service. Link below."`,
  },
];

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "sms", label: "SMS" },
  { id: "social", label: "Social Media" },
  { id: "email", label: "Email" },
  { id: "script", label: "Scripts" },
];

const BADGE_COLORS: Record<string, string> = {
  sms: "bg-purple-100 text-purple-700",
  social: "bg-blue-100 text-blue-700",
  email: "bg-orange-100 text-orange-700",
  script: "bg-green-100 text-green-700",
};

export default function MarketingMaterialsPage() {
  const [category, setCategory] = useState("all");
  const [copied, setCopied] = useState<string | null>(null);

  const filtered = category === "all"
    ? TEMPLATES
    : TEMPLATES.filter((t) => t.category === category);

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // fallback: select textarea
    }
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Marketing Materials</h1>
        <p className="text-sm text-gray-500 mt-1">
          Ready-to-use templates for ambassadors. Share these in the ambassador portal.
        </p>
      </div>

      {/* Info banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 text-sm text-amber-800">
        <strong>How to use:</strong> These templates are shown to ambassadors in their portal.
        They should replace <code className="bg-amber-100 px-1 rounded">[YOUR_LINK]</code> with their
        personal referral link, and <code className="bg-amber-100 px-1 rounded">[reward]</code> with
        the reward shown in the active campaign. Each ambassador can find their link on the
        &ldquo;My Links&rdquo; page.
      </div>

      {/* Category filter */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              category === c.id
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Templates */}
      <div className="space-y-4">
        {filtered.map((t) => (
          <div key={t.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${BADGE_COLORS[t.category]}`}>
                  {t.category.toUpperCase()}
                </span>
                <span className="text-sm font-medium text-gray-900">{t.title}</span>
              </div>
              <button
                onClick={() => copyText(t.id, t.body)}
                className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                  copied === t.id
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {copied === t.id ? "Copied!" : "Copy"}
              </button>
            </div>
            <div className="px-5 py-4">
              <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
                {t.body}
              </pre>
              {t.note && (
                <p className="text-xs text-gray-400 mt-3 italic">{t.note}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Customization tip */}
      <div className="mt-8 bg-gray-50 border border-gray-200 rounded-xl p-5 text-sm text-gray-600">
        <p className="font-medium text-gray-800 mb-1">Want to add custom templates?</p>
        <p>
          These templates are defined in the codebase. To add or edit templates specific to a campaign
          or season, update the template list in <code className="bg-gray-100 px-1 rounded text-xs">
          app/(admin)/admin/ambassador/materials/page.tsx</code>.
        </p>
      </div>
    </div>
  );
}
