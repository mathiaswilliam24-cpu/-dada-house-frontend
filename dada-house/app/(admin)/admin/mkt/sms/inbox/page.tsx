"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { Inbox, Send, Loader2, MessageSquare } from "lucide-react";

type Msg = {
  id: string; from: string; body: string; isOptOut: boolean; isRead: boolean;
  replyBody?: string | null; receivedAt: string;
  company?: { name: string } | null;
};

function groupByPhone(msgs: Msg[]): Map<string, Msg[]> {
  const map = new Map<string, Msg[]>();
  for (const m of msgs) {
    if (!map.has(m.from)) map.set(m.from, []);
    map.get(m.from)!.push(m);
  }
  return map;
}

function fmt(s: string) {
  return new Date(s).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function SmsInboxPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/admin/mkt/sms/inbox");
    const d = await r.json();
    setMessages(d.messages ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { threadRef.current?.scrollTo(0, threadRef.current.scrollHeight); }, [selected, messages]);

  const groups = groupByPhone(messages);
  const phones = Array.from(groups.keys());
  const thread = selected ? (groups.get(selected) ?? []) : [];
  const companyName = thread[0]?.company?.name ?? selected ?? "";
  const unread = (phone: string) => (groups.get(phone) ?? []).some(m => !m.isRead);

  async function markRead(phone: string) {
    const unreadIds = (groups.get(phone) ?? []).filter(m => !m.isRead).map(m => m.id);
    if (!unreadIds.length) return;
    await fetch("/api/admin/mkt/sms/inbox", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: unreadIds, action: "read" }),
    });
    setMessages(prev => prev.map(m => unreadIds.includes(m.id) ? { ...m, isRead: true } : m));
  }

  async function selectPhone(phone: string) {
    setSelected(phone); setReplyText("");
    await markRead(phone);
  }

  async function sendReply() {
    if (!replyText.trim() || !selected) return;
    setSending(true);
    const lastMsg = [...(groups.get(selected) ?? [])].sort((a, b) => a.receivedAt < b.receivedAt ? -1 : 1).pop();
    if (lastMsg) {
      const res = await fetch("/api/admin/mkt/sms/inbox", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reply", id: lastMsg.id, replyBody: replyText }),
      });
      if (res.ok) { setReplyText(""); await load(); }
    }
    setSending(false);
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black text-[#0A1628]">SMS Inbox</h1>
        <p className="text-slate-400 text-sm mt-0.5">Incoming messages from prospects</p>
      </div>

      {phones.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center">
          <Inbox className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="font-bold text-slate-500">No messages yet</p>
          <p className="text-sm text-slate-400 mt-1">Replies from your SMS campaigns will appear here</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex h-[70vh]">
          {/* Left panel */}
          <div className="w-64 shrink-0 border-r border-slate-100 overflow-y-auto">
            {phones.map(phone => {
              const msgs = groups.get(phone)!;
              const last = [...msgs].sort((a, b) => a.receivedAt < b.receivedAt ? -1 : 1).pop()!;
              const hasUnread = unread(phone);
              return (
                <button key={phone} onClick={() => selectPhone(phone)}
                  className={`w-full text-left px-4 py-3 border-b border-slate-50 hover:bg-slate-50 transition-colors ${selected === phone ? "bg-orange-50 border-l-2 border-l-[#F97316]" : ""}`}>
                  <div className="flex items-center justify-between">
                    <p className={`text-sm font-bold truncate ${hasUnread ? "text-[#0A1628]" : "text-slate-600"}`}>
                      {last.company?.name ?? phone}
                    </p>
                    {hasUnread && <span className="w-2 h-2 bg-[#F97316] rounded-full shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-400 truncate mt-0.5">{last.body.slice(0, 40)}</p>
                  <p className="text-xs text-slate-300 mt-0.5">{fmt(last.receivedAt)}</p>
                </button>
              );
            })}
          </div>

          {/* Right panel */}
          <div className="flex-1 flex flex-col min-w-0">
            {!selected ? (
              <div className="flex-1 flex items-center justify-center text-slate-300">
                <div className="text-center">
                  <MessageSquare size={40} className="mx-auto mb-2" />
                  <p className="text-sm">Select a conversation</p>
                </div>
              </div>
            ) : (
              <>
                <div className="px-5 py-3 border-b border-slate-100 shrink-0">
                  <p className="font-bold text-[#0A1628]">{companyName}</p>
                  <p className="text-xs text-slate-400">{selected}</p>
                </div>
                <div ref={threadRef} className="flex-1 overflow-y-auto p-5 space-y-3">
                  {[...thread].sort((a, b) => a.receivedAt < b.receivedAt ? -1 : 1).map(msg => (
                    <div key={msg.id} className="space-y-1">
                      <div className="flex items-start gap-2">
                        <div className="flex-1 bg-slate-100 rounded-2xl rounded-tl-sm px-4 py-3 max-w-xs">
                          <p className="text-sm text-slate-700">{msg.body}</p>
                          {msg.isOptOut && <span className="inline-block mt-1 text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold">STOP</span>}
                        </div>
                        <span className="text-xs text-slate-400 mt-2 shrink-0">{fmt(msg.receivedAt)}</span>
                      </div>
                      {msg.replyBody && (
                        <div className="flex justify-end">
                          <div className="bg-[#F97316] text-white rounded-2xl rounded-tr-sm px-4 py-3 max-w-xs">
                            <p className="text-sm">{msg.replyBody}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="p-4 border-t border-slate-100 flex gap-2 shrink-0">
                  <textarea value={replyText} onChange={e => setReplyText(e.target.value)} rows={2}
                    placeholder="Type a reply…"
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                    className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-sm resize-none focus:outline-none focus:border-[#F97316]" />
                  <button onClick={sendReply} disabled={sending || !replyText.trim()}
                    className="px-4 py-2 bg-[#F97316] text-white font-bold rounded-xl hover:bg-orange-600 disabled:opacity-50 flex items-center gap-1.5 self-end">
                    {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
