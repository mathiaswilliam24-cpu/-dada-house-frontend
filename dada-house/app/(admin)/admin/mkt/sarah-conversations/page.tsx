"use client";
import { useEffect, useState } from "react";
import { Mail, Bot, Loader2, Building2, MessageSquare, ExternalLink, Smartphone } from "lucide-react";
import Link from "next/link";

type Conversation = {
  id: string;
  occurredAt: string;
  action: string;
  company: { id: string; name: string; city?: string; leadScore: number } | null;
  details: { from?: string; subject?: string; replyLength?: number } | null;
};

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export default function SarahConversationsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/mkt/sarah-conversations")
      .then(r => r.json())
      .then(d => setConversations(d.conversations ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628] flex items-center gap-2">
            <Bot size={22} className="text-[#F97316]" /> Sarah — Email Conversations
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Automatic AI replies sent to prospects who replied to marketing emails
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          Active — checks every 15 min
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[
          { label: "Total Replies Sent", value: conversations.length, icon: MessageSquare, color: "text-[#F97316]" },
          { label: "Unique Prospects", value: new Set(conversations.map(c => c.details?.from).filter(Boolean)).size, icon: Building2, color: "text-blue-500" },
          { label: "This Week", value: conversations.filter(c => new Date(c.occurredAt) > new Date(Date.now() - 7 * 86400000)).length, icon: Mail, color: "text-green-500" },
        ].map(s => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-4">
            <s.icon size={16} className={`${s.color} mb-2`} />
            <p className="text-2xl font-black text-[#0A1628]">{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-5 h-5 animate-spin text-[#F97316]" />
        </div>
      ) : conversations.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center">
          <Bot className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="font-bold text-slate-500 mb-1">No conversations yet</p>
          <p className="text-sm text-slate-400">
            Sarah will reply here when a prospect responds to a marketing email
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {conversations.map(c => (
            <div key={c.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex items-start gap-4">
              {/* Avatar */}
              <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                <Bot size={16} className="text-[#F97316]" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    {c.company ? (
                      <Link href={`/admin/mkt/prospects/${c.company.id}`}
                        className="font-bold text-[#0A1628] hover:text-[#F97316] flex items-center gap-1 text-sm">
                        {c.company.name}
                        <ExternalLink size={11} />
                      </Link>
                    ) : (
                      <p className="font-bold text-sm text-slate-500">{c.details?.from ?? "Unknown"}</p>
                    )}
                    {c.details?.from && (
                      <p className="text-xs text-slate-400">{c.details.from}</p>
                    )}
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">{fmtDate(c.occurredAt)}</span>
                </div>

                <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                  {c.action === "AI_SMS_REPLY_SENT" ? (
                    <span className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium">
                      <Smartphone size={10} /> SMS
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full font-medium">
                      <Mail size={10} /> {c.details?.subject ?? "Email"}
                    </span>
                  )}
                  {c.company && (
                    <span className="text-xs text-slate-400">
                      Lead score: <span className="font-semibold text-[#0A1628]">{c.company.leadScore}</span>
                    </span>
                  )}
                  {c.details?.replyLength && (
                    <span className="text-xs text-slate-400">{c.details.replyLength} chars replied</span>
                  )}
                </div>
              </div>

              <div className="shrink-0">
                <span className="inline-flex items-center gap-1 text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full font-semibold">
                  ✓ Replied
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
