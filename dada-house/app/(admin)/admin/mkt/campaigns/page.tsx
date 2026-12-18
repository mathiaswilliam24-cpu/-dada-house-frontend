"use client";
import { useEffect, useState, useCallback } from "react";
import {
  Megaphone, Plus, X, Loader2, CheckCircle, AlertCircle, Send,
  Eye, Pause, Square, Play, Copy, ChevronDown, ChevronUp,
} from "lucide-react";

type Campaign = {
  id: string; name: string; subject: string; status: string; product?: string;
  totalRecipients: number; totalSent: number; totalClicked: number;
  totalConversions: number; totalRevenue: number; sentAt?: string; createdAt: string;
  targetList?: { name: string } | null;
};

type List = { id: string; name: string };

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-500", SENDING: "bg-blue-100 text-blue-700",
  SENT: "bg-green-100 text-green-700", PAUSED: "bg-yellow-100 text-yellow-700",
  STOPPED: "bg-red-100 text-red-600", SCHEDULED: "bg-purple-100 text-purple-700",
};

const DEFAULT_STEPS = `Hello {{company_name}},

We help property managers and landlords in {{city}} get their rental units move-in ready fast.

Our Make-Ready Package covers everything — deep cleaning, touch-up painting, minor repairs, and an inspection-ready photo report — all for a flat rate of {{service_price}}.

No monthly fees. No coordination hassle. One invoice.

👉 {{tracked_offer_link}}

Questions? Reply to this email or call (844) 928-0875.

Best regards,
DADA HOUSE Property Services`;

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [lists, setLists] = useState<List[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [testSent, setTestSent] = useState(false);
  const [err, setErr] = useState("");
  const [relaunchList, setRelaunchList] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    name: "", product: "Make-Ready Package", subject: "",
    previewText: "", htmlContent: DEFAULT_STEPS,
    ctaText: "Get Your Property Move-In Ready →",
    ctaUrl: "https://dada-house.com/property-management",
    targetListId: "", conversionGoal: "REGISTER",
    senderName: "DADA HOUSE", senderEmail: "service@dada-house.com",
    testEmail: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cr, lr] = await Promise.all([
        fetch("/api/admin/mkt/campaigns"),
        fetch("/api/admin/mkt/lists"),
      ]);
      const cd = await cr.json(); setCampaigns(cd.campaigns ?? []);
      const ld = await lr.json(); setLists(ld.lists ?? []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function sendTest() {
    setSending(true); setErr(""); setTestSent(false);
    try {
      const res = await fetch("/api/admin/mkt/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, action: "send_test" }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setTestSent(true);
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); }
    finally { setSending(false); }
  }

  async function launchCampaign(action: "draft" | "launch" | "schedule") {
    setSending(true); setErr("");
    try {
      const res = await fetch("/api/admin/mkt/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, action }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setShowNew(false);
      await load();
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); }
    finally { setSending(false); }
  }

  async function campaignAction(id: string, action: string, extra?: Record<string, string>) {
    await fetch("/api/admin/mkt/campaigns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, ...extra }),
    });
    await load();
  }

  async function relaunch(id: string) {
    const listId = relaunchList[id];
    if (!listId) return alert("Select a list first");
    await campaignAction(id, "relaunch", { targetListId: listId });
  }

  const f = (k: keyof typeof form, v: string) => setForm(p => ({ ...p, [k]: v }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">Email Campaigns</h1>
          <p className="text-slate-400 text-sm mt-0.5">{campaigns.length} campaigns</p>
        </div>
        <button onClick={() => setShowNew(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F97316] text-white text-sm font-black rounded-xl hover:bg-orange-600">
          <Plus size={16} /> New Campaign
        </button>
      </div>

      {/* Campaign list */}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
      ) : campaigns.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center">
          <Megaphone className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="font-bold text-slate-500">No campaigns yet</p>
          <p className="text-sm text-slate-400 mt-1">Create your first PM marketing campaign above</p>
        </div>
      ) : campaigns.map(c => (
        <div key={c.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-black text-[#0A1628]">{c.name}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_COLOR[c.status] ?? "bg-slate-100 text-slate-500"}`}>{c.status}</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{c.subject} · {c.targetList?.name ?? "No list"}</p>
            </div>
            <div className="hidden md:flex items-center gap-6 text-center">
              <div><p className="text-sm font-bold">{c.totalSent}</p><p className="text-xs text-slate-400">Sent</p></div>
              <div><p className="text-sm font-bold text-purple-600">{c.totalClicked}</p><p className="text-xs text-slate-400">Clicked</p></div>
              <div><p className="text-sm font-bold text-green-600">{c.totalConversions}</p><p className="text-xs text-slate-400">Registered</p></div>
              <div><p className="text-sm font-black text-emerald-600">${c.totalRevenue}</p><p className="text-xs text-slate-400">Revenue</p></div>
            </div>
            <div className="flex items-center gap-1">
              {c.status === "DRAFT" && (
                <button onClick={() => campaignAction(c.id, "launch")}
                  className="p-2 text-green-600 hover:bg-green-50 rounded-lg" title="Launch">
                  <Play size={16} />
                </button>
              )}
              {c.status === "SENDING" && (
                <button onClick={() => campaignAction(c.id, "pause")}
                  className="p-2 text-yellow-600 hover:bg-yellow-50 rounded-lg" title="Pause">
                  <Pause size={16} />
                </button>
              )}
              {["SENDING","PAUSED"].includes(c.status) && (
                <button onClick={() => campaignAction(c.id, "stop")}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg" title="Stop">
                  <Square size={16} />
                </button>
              )}
              <button onClick={() => setExpanded(expanded === c.id ? null : c.id)}
                className="p-2 text-slate-400 hover:bg-slate-50 rounded-lg">
                {expanded === c.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            </div>
          </div>
          {expanded === c.id && (
            <div className="border-t border-slate-100 p-5 bg-slate-50 space-y-4">
              <div className="grid sm:grid-cols-4 gap-4 text-sm">
                {[
                  ["Recipients", c.totalRecipients],
                  ["Emails Sent", c.totalSent],
                  ["Clicks", c.totalClicked],
                  ["Conversions", c.totalConversions],
                ].map(([label, val]) => (
                  <div key={label as string} className="bg-white rounded-xl border border-slate-100 p-4">
                    <p className="text-xs text-slate-400">{label as string}</p>
                    <p className="text-2xl font-black text-[#0A1628]">{val as number}</p>
                  </div>
                ))}
              </div>
              {c.totalSent === 0 && (
                <div className="flex items-center gap-3 bg-amber-50 border border-amber-100 rounded-xl p-4">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-amber-700">No emails sent — assign a list and relaunch</p>
                    <div className="mt-2 flex gap-2">
                      <select
                        value={relaunchList[c.id] ?? ""}
                        onChange={e => setRelaunchList(p => ({ ...p, [c.id]: e.target.value }))}
                        className="flex-1 text-sm border border-amber-200 rounded-lg px-3 py-1.5 bg-white"
                      >
                        <option value="">— Select a list —</option>
                        {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                      </select>
                      <button
                        onClick={() => relaunch(c.id)}
                        className="flex items-center gap-1.5 px-4 py-1.5 bg-[#F97316] text-white text-sm font-black rounded-lg hover:bg-orange-600"
                      >
                        <Play size={14} /> Relaunch
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ))}

      {/* New campaign modal */}
      {showNew && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 shrink-0">
              <h2 className="text-lg font-black text-[#0A1628]">Create Email Campaign</h2>
              <button onClick={() => setShowNew(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X size={18} className="text-slate-400" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Meta */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Campaign Name *</label>
                  <input value={form.name} onChange={e => f("name", e.target.value)} required
                    placeholder="Make-Ready Outreach — Jacksonville NC"
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Product / Service</label>
                  <input value={form.product} onChange={e => f("product", e.target.value)}
                    placeholder="Make-Ready Package"
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]" />
                </div>
              </div>

              {/* Subject */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Email Subject *</label>
                  <input value={form.subject} onChange={e => f("subject", e.target.value)} required
                    placeholder="Tenant Out? Get Your Property Ready for $879"
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Preview Text</label>
                  <input value={form.previewText} onChange={e => f("previewText", e.target.value)}
                    placeholder="One package. One price. Move-in ready."
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]" />
                </div>
              </div>

              {/* Content */}
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Email Content *</label>
                <div className="text-xs text-slate-400 mb-2 space-x-2">
                  {["{{company_name}}", "{{contact_first_name}}", "{{city}}", "{{service_price}}", "{{tracked_offer_link}}", "{{registration_link}}", "{{unsubscribe_link}}"].map(v => (
                    <code key={v} className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">{v}</code>
                  ))}
                </div>
                <textarea value={form.htmlContent} onChange={e => f("htmlContent", e.target.value)} rows={12}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-[#F97316] resize-y" />
                <p className="text-xs text-slate-400 mt-1">Plain text or HTML. Variables above are replaced per recipient.</p>
              </div>

              {/* CTA */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">CTA Button Text</label>
                  <input value={form.ctaText} onChange={e => f("ctaText", e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">CTA URL</label>
                  <input value={form.ctaUrl} onChange={e => f("ctaUrl", e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]" />
                </div>
              </div>

              {/* Audience */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Target Contact List</label>
                  <select value={form.targetListId} onChange={e => f("targetListId", e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]">
                    <option value="">— Select a list —</option>
                    {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Conversion Goal</label>
                  <select value={form.conversionGoal} onChange={e => f("conversionGoal", e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]">
                    <option value="REGISTER">Account Registration</option>
                    <option value="BOOK">Service Booking</option>
                    <option value="PAY">Online Payment</option>
                    <option value="NONE">No specific goal</option>
                  </select>
                </div>
              </div>

              {/* Test email */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 space-y-3">
                <label className="text-xs font-semibold text-blue-700 uppercase tracking-wide block">Send Test Email</label>
                <div className="flex gap-2">
                  <input value={form.testEmail} onChange={e => f("testEmail", e.target.value)}
                    type="email" placeholder="your@email.com"
                    className="flex-1 border border-blue-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-400 bg-white" />
                  <button onClick={sendTest} disabled={sending || !form.testEmail || !form.subject || !form.htmlContent}
                    className="px-4 py-2 bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2">
                    {sending ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} />} Send Test
                  </button>
                </div>
                {testSent && <p className="text-xs text-green-600 font-semibold flex items-center gap-1"><CheckCircle size={12} /> Test email sent!</p>}
              </div>

              {err && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
                  <AlertCircle size={14} /> {err}
                </div>
              )}
            </div>

            <div className="p-6 border-t border-slate-100 flex gap-3 shrink-0">
              <button onClick={() => launchCampaign("draft")} disabled={sending}
                className="px-5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">
                Save Draft
              </button>
              <button onClick={() => launchCampaign("launch")} disabled={sending || !form.name || !form.subject || !form.htmlContent}
                className="flex-1 py-2.5 bg-[#F97316] text-white rounded-xl text-sm font-black hover:bg-orange-600 disabled:opacity-50 flex items-center justify-center gap-2">
                {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                Launch Campaign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
