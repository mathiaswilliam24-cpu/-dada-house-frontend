"use client";
import { useEffect, useState, useCallback } from "react";
import { MessageSquare, Plus, X, Loader2, Play, Pause, Square, ChevronDown, ChevronUp, Send, Gift } from "lucide-react";
import Link from "next/link";

type SmsCampaign = {
  id: string; name: string; body: string; status: string;
  totalSent: number; totalDelivered: number; totalClicked: number; totalConversions: number;
  totalFailed: number; totalRevenue: number; estimatedCost: number;
  targetList?: { name: string } | null; sentAt?: string; createdAt: string;
};
type List = { id: string; name: string };

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-500", SENDING: "bg-blue-100 text-blue-700",
  SENT: "bg-green-100 text-green-700", PAUSED: "bg-yellow-100 text-yellow-700",
  STOPPED: "bg-red-100 text-red-600",
};

const VARS = ["{{company_name}}", "{{city}}", "{{track_link}}"];

export default function SmsCampaignsPage() {
  const [campaigns, setCampaigns] = useState<SmsCampaign[]>([]);
  const [lists, setLists] = useState<List[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [testSent, setTestSent] = useState(false);
  const [err, setErr] = useState("");
  const [relaunchList, setRelaunchList] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    name: "", body: "", targetListId: "",
    ctaUrl: "https://dada-house.com/property-management",
    requireConsent: false, testPhone: "",
  });
  const [targetMode, setTargetMode] = useState<"list" | "all" | "individual">("list");
  const [prospectSearch, setProspectSearch] = useState("");
  const [prospectResults, setProspectResults] = useState<{ id: string; name: string; phone?: string }[]>([]);
  const [selectedProspects, setSelectedProspects] = useState<{ id: string; name: string }[]>([]);
  const [searchingProspects, setSearchingProspects] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cr, lr] = await Promise.all([
        fetch("/api/admin/mkt/sms/campaigns"),
        fetch("/api/admin/mkt/lists"),
      ]);
      const cd = await cr.json(); setCampaigns(cd.campaigns ?? []);
      const ld = await lr.json(); setLists(ld.lists ?? []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const f = (k: keyof typeof form, v: string | boolean) => setForm(p => ({ ...p, [k]: v }));
  const segments = Math.ceil((form.body.length || 1) / 160);

  async function searchProspects(q: string) {
    if (!q.trim()) { setProspectResults([]); return; }
    setSearchingProspects(true);
    try {
      const res = await fetch(`/api/admin/mkt/companies?q=${encodeURIComponent(q)}&limit=10`);
      const d = await res.json();
      setProspectResults((d.companies ?? []).map((c: { id: string; name: string; contacts?: { phone?: string }[] }) => ({
        id: c.id, name: c.name, phone: c.contacts?.[0]?.phone,
      })));
    } finally { setSearchingProspects(false); }
  }

  function toggleProspect(p: { id: string; name: string }) {
    setSelectedProspects(prev =>
      prev.find(x => x.id === p.id) ? prev.filter(x => x.id !== p.id) : [...prev, p]
    );
  }

  async function sendTest() {
    if (!form.testPhone) return;
    setSending(true); setErr(""); setTestSent(false);
    try {
      const res = await fetch("/api/admin/mkt/sms/campaigns", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, action: "send_test" }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setTestSent(true);
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); }
    finally { setSending(false); }
  }

  async function launch(action: "draft" | "launch") {
    setSending(true); setErr("");
    try {
      const res = await fetch("/api/admin/mkt/sms/campaigns", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          action,
          targetMode,
          targetCompanyIds: targetMode === "individual" ? selectedProspects.map(p => p.id) : [],
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setShowNew(false); setForm({ name: "", body: "", targetListId: "", ctaUrl: "https://dada-house.com/property-management", requireConsent: false, testPhone: "" });
      await load();
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); }
    finally { setSending(false); }
  }

  async function campaignAction(id: string, action: string, extra?: Record<string, string>) {
    await fetch("/api/admin/mkt/sms/campaigns", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, ...extra }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">SMS Campaigns</h1>
          <p className="text-slate-400 text-sm mt-0.5">{campaigns.length} campaigns</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/mkt/sms/points"
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#1B3FA8] text-[#1B3FA8] text-sm font-bold rounded-xl hover:bg-blue-50">
            <Gift size={16} /> Points Campaigns
          </Link>
          <button onClick={() => setShowNew(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F97316] text-white text-sm font-black rounded-xl hover:bg-orange-600">
            <Plus size={16} /> New SMS Campaign
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
      ) : campaigns.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center">
          <MessageSquare className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="font-bold text-slate-500">No SMS campaigns yet</p>
        </div>
      ) : campaigns.map(c => (
        <div key={c.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-black text-[#0A1628]">{c.name}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_COLOR[c.status] ?? "bg-slate-100 text-slate-500"}`}>{c.status}</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 truncate max-w-sm">{c.body.slice(0, 60)}… · {c.targetList?.name ?? "No list"}</p>
            </div>
            <div className="hidden md:flex items-center gap-6 text-center">
              {[["Sent", c.totalSent, ""], ["Delivered", c.totalDelivered, "text-blue-600"], ["Clicked", c.totalClicked, "text-purple-600"], ["Conversions", c.totalConversions, "text-green-600"]].map(([l, v, cls]) => (
                <div key={l as string}><p className={`text-sm font-bold ${cls}`}>{v as number}</p><p className="text-xs text-slate-400">{l as string}</p></div>
              ))}
            </div>
            <div className="flex items-center gap-1">
              {c.status === "SENDING" && <button onClick={() => campaignAction(c.id, "pause")} className="p-2 text-yellow-600 hover:bg-yellow-50 rounded-lg" title="Pause"><Pause size={16} /></button>}
              {["SENDING","PAUSED"].includes(c.status) && <button onClick={() => campaignAction(c.id, "stop")} className="p-2 text-red-500 hover:bg-red-50 rounded-lg" title="Stop"><Square size={16} /></button>}
              <button onClick={() => setExpanded(expanded === c.id ? null : c.id)} className="p-2 text-slate-400 hover:bg-slate-50 rounded-lg">
                {expanded === c.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            </div>
          </div>
          {expanded === c.id && (
            <div className="border-t border-slate-100 p-5 bg-slate-50 space-y-4">
              <div className="grid sm:grid-cols-4 gap-4 text-sm">
                {[["Recipients", c.totalSent + c.totalFailed], ["Delivered", c.totalDelivered], ["Failed", c.totalFailed], ["Est. Cost", `$${c.estimatedCost.toFixed(2)}`]].map(([l, v]) => (
                  <div key={l as string} className="bg-white rounded-xl border border-slate-100 p-4">
                    <p className="text-xs text-slate-400">{l as string}</p>
                    <p className="text-2xl font-black text-[#0A1628]">{v}</p>
                  </div>
                ))}
              </div>
              {c.totalSent === 0 && (
                <div className="flex items-center gap-3 bg-amber-50 border border-amber-100 rounded-xl p-4">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-amber-700 mb-2">No SMS sent — assign a list and relaunch</p>
                    <div className="flex gap-2">
                      <select value={relaunchList[c.id] ?? ""} onChange={e => setRelaunchList(p => ({ ...p, [c.id]: e.target.value }))}
                        className="flex-1 text-sm border border-amber-200 rounded-lg px-3 py-1.5 bg-white">
                        <option value="">— Select a list —</option>
                        {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                      </select>
                      <button onClick={() => { const lid = relaunchList[c.id]; if (lid) campaignAction(c.id, "relaunch", { targetListId: lid }); }}
                        className="flex items-center gap-1.5 px-4 py-1.5 bg-[#F97316] text-white text-sm font-black rounded-lg hover:bg-orange-600">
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

      {showNew && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 shrink-0">
              <h2 className="text-lg font-black text-[#0A1628]">New SMS Campaign</h2>
              <button onClick={() => setShowNew(false)} className="p-2 hover:bg-slate-100 rounded-lg"><X size={18} className="text-slate-400" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1 block">Campaign Name *</label>
                <input value={form.name} onChange={e => f("name", e.target.value)} placeholder="Make-Ready SMS Blast" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1 block">SMS Body * ({form.body.length} chars · {segments} segment{segments > 1 ? "s" : ""})</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {VARS.map(v => (
                    <button key={v} onClick={() => f("body", form.body + v)}
                      className="text-xs bg-slate-100 hover:bg-orange-100 text-slate-600 px-2 py-0.5 rounded-full font-mono">{v}</button>
                  ))}
                </div>
                <textarea value={form.body} onChange={e => f("body", e.target.value)} rows={5}
                  placeholder="Hi {{company_name}}, DADA HOUSE helps property managers in {{city}} get rental units move-in ready for $879 flat. Book now: {{track_link}}"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm resize-none focus:outline-none focus:border-[#F97316]" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Target Recipients</label>
                <div className="flex gap-1 mb-3">
                  {(["list", "all", "individual"] as const).map(mode => (
                    <button key={mode} type="button" onClick={() => setTargetMode(mode)}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-colors ${targetMode === mode ? "bg-[#F97316] text-white border-[#F97316]" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"}`}>
                      {mode === "list" ? "Contact List" : mode === "all" ? "All Prospects" : "Individual"}
                    </button>
                  ))}
                </div>
                {targetMode === "list" && (
                  <select value={form.targetListId} onChange={e => f("targetListId", e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm">
                    <option value="">— Select a list —</option>
                    {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                )}
                {targetMode === "all" && (
                  <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-sm text-blue-700 font-medium">
                    Will send to all prospects with a phone number in the database.
                  </div>
                )}
                {targetMode === "individual" && (
                  <div className="space-y-2">
                    <div className="relative">
                      <input value={prospectSearch}
                        onChange={e => { setProspectSearch(e.target.value); searchProspects(e.target.value); }}
                        placeholder="Search prospect by name…"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
                      {searchingProspects && <Loader2 size={14} className="absolute right-3 top-2.5 animate-spin text-slate-400" />}
                    </div>
                    {prospectResults.length > 0 && (
                      <div className="border border-slate-200 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
                        {prospectResults.map(p => (
                          <button key={p.id} type="button" onClick={() => { toggleProspect(p); setProspectSearch(""); setProspectResults([]); }}
                            className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 flex items-center justify-between border-b border-slate-100 last:border-0">
                            <span>{p.name}</span>
                            <span className="text-xs text-slate-400">{p.phone ?? "No phone"}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {selectedProspects.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedProspects.map(p => (
                          <span key={p.id} className="inline-flex items-center gap-1 bg-orange-50 text-orange-700 text-xs px-2 py-1 rounded-full font-medium">
                            {p.name}
                            <button type="button" onClick={() => toggleProspect(p)} className="hover:text-red-500"><X size={10} /></button>
                          </span>
                        ))}
                      </div>
                    )}
                    {selectedProspects.length === 0 && <p className="text-xs text-slate-400">Search and select prospects above.</p>}
                  </div>
                )}
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1 block">CTA URL (for tracking link)</label>
                <input value={form.ctaUrl} onChange={e => f("ctaUrl", e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm" />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={form.requireConsent} onChange={e => f("requireConsent", e.target.checked)} className="rounded" />
                Require SMS consent before sending (TCPA)
              </label>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Send Test SMS</p>
                <div className="flex gap-2">
                  <input value={form.testPhone} onChange={e => f("testPhone", e.target.value)} placeholder="+1 (555) 000-0000" className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-sm" />
                  <button onClick={sendTest} disabled={sending || !form.testPhone}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-700 text-white text-sm font-bold rounded-xl hover:bg-slate-800 disabled:opacity-50">
                    {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Send Test
                  </button>
                </div>
                {testSent && <p className="text-xs text-green-600 font-semibold">✓ Test SMS sent</p>}
              </div>
              {err && <p className="text-sm text-red-500">{err}</p>}
            </div>
            <div className="p-6 border-t border-slate-100 flex gap-3 shrink-0">
              <button onClick={() => launch("draft")} disabled={sending} className="flex-1 py-3 border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50">Save Draft</button>
              <button onClick={() => launch("launch")} disabled={sending || !form.name || !form.body}
                className="flex-1 py-3 bg-[#F97316] text-white font-black rounded-xl text-sm hover:bg-orange-600 disabled:opacity-50 flex items-center justify-center gap-2">
                {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Launch Campaign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
