"use client";
import { useEffect, useState, useCallback } from "react";
import {
  Gift, Plus, X, Loader2, Play, Users, Star, MessageSquare,
  TrendingUp, Link2, Copy, Check, ToggleLeft, ToggleRight,
} from "lucide-react";

type Campaign = {
  id: string;
  name: string;
  pointsAmount: number;
  smsBody: string;
  targetFilter: string;
  targetCity: string | null;
  targetTag: string | null;
  status: string;
  totalRecipients: number;
  totalSmsSent: number;
  totalPointsGiven: number;
  redeemed: number;
  sentAt: string | null;
  createdAt: string;
  shareToken: string;
  shareEnabled: boolean;
};

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-500",
  SENDING: "bg-blue-100 text-blue-700",
  SENT: "bg-green-100 text-green-700",
};

const FILTERS = [
  { value: "all", label: "All customers" },
  { value: "inactive_90", label: "No service in 90+ days" },
  { value: "inactive_180", label: "No service in 180+ days" },
  { value: "by_city", label: "By city" },
  { value: "by_tag", label: "By tag" },
];

const DEFAULT_SMS =
  "Hi {{name}}! 🌟 You just received {{points}} DADA HOUSE Reward Points. Use them on your next service — call us at (844) 928-0875 or book at dada-house.com";

function getOrigin() {
  if (typeof window === "undefined") return "";
  return window.location.origin;
}

function SharePanel({ campaign, onToggle }: { campaign: Campaign; onToggle: (id: string, enabled: boolean) => Promise<void> }) {
  const [copied, setCopied] = useState(false);
  const [toggling, setToggling] = useState(false);
  const link = `${getOrigin()}/claim/${campaign.shareToken}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: select text
      const el = document.getElementById(`share-link-${campaign.id}`);
      if (el) { const range = document.createRange(); range.selectNode(el); window.getSelection()?.removeAllRanges(); window.getSelection()?.addRange(range); }
    }
  }

  async function toggle() {
    setToggling(true);
    await onToggle(campaign.id, !campaign.shareEnabled);
    setToggling(false);
  }

  return (
    <div className={`mt-4 rounded-xl p-4 border ${campaign.shareEnabled ? "bg-blue-50 border-blue-200" : "bg-gray-50 border-gray-200"}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Link2 className={`w-4 h-4 ${campaign.shareEnabled ? "text-[#1B3FA8]" : "text-gray-400"}`} />
          <span className="text-sm font-semibold text-gray-800">Group Share Link</span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${campaign.shareEnabled ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-500"}`}>
            {campaign.shareEnabled ? "Active" : "Inactive"}
          </span>
        </div>
        <button
          onClick={toggle}
          disabled={toggling}
          className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-[#1B3FA8]"
        >
          {toggling ? <Loader2 className="w-4 h-4 animate-spin" /> : campaign.shareEnabled
            ? <ToggleRight className="w-5 h-5 text-[#1B3FA8]" />
            : <ToggleLeft className="w-5 h-5 text-gray-400" />
          }
          {campaign.shareEnabled ? "Disable" : "Enable"}
        </button>
      </div>

      <p className="text-xs text-gray-500 mb-2">
        Share in WhatsApp groups, social media or emails. Anyone who clicks can claim their points (once per person).
      </p>

      <div className="flex items-center gap-2">
        <span
          id={`share-link-${campaign.id}`}
          className="flex-1 text-xs bg-white border border-gray-300 rounded-lg px-3 py-2 font-mono truncate select-all"
        >
          {link}
        </span>
        <button
          onClick={copy}
          disabled={!campaign.shareEnabled}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
            campaign.shareEnabled
              ? "bg-[#1B3FA8] text-white hover:bg-[#1535A0]"
              : "bg-gray-200 text-gray-400 cursor-not-allowed"
          }`}
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied!" : "Copy Link"}
        </button>
      </div>
      {!campaign.shareEnabled && (
        <p className="text-xs text-orange-600 mt-2">Enable the link above before sharing it.</p>
      )}
    </div>
  );
}

export default function PointsCampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const [preview, setPreview] = useState<number | null>(null);
  const [previewing, setPreviewing] = useState(false);

  const [form, setForm] = useState({
    name: "",
    pointsAmount: "500",
    smsBody: DEFAULT_SMS,
    targetFilter: "all",
    targetCity: "",
    targetTag: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/mkt/points-campaigns");
      const d = await res.json();
      setCampaigns(d.campaigns ?? []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const f = (k: keyof typeof form, v: string) => setForm(p => ({ ...p, [k]: v }));

  async function fetchPreview() {
    setPreviewing(true); setPreview(null);
    try {
      const res = await fetch("/api/admin/mkt/points-campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "preview",
          targetFilter: form.targetFilter,
          targetCity: form.targetCity || undefined,
          targetTag: form.targetTag || undefined,
        }),
      });
      const d = await res.json();
      setPreview(d.count ?? 0);
    } finally { setPreviewing(false); }
  }

  async function launch(asDraft = false) {
    if (!form.name.trim()) { setErr("Campaign name required"); return; }
    if (!form.pointsAmount || isNaN(parseInt(form.pointsAmount))) { setErr("Valid points amount required"); return; }
    setSending(true); setErr("");
    try {
      const res = await fetch("/api/admin/mkt/points-campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: asDraft ? "draft" : "launch",
          name: form.name,
          pointsAmount: parseInt(form.pointsAmount),
          smsBody: form.smsBody,
          targetFilter: form.targetFilter,
          targetCity: form.targetCity || undefined,
          targetTag: form.targetTag || undefined,
        }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error ?? "Error"); }
      setShowNew(false);
      setForm({ name: "", pointsAmount: "500", smsBody: DEFAULT_SMS, targetFilter: "all", targetCity: "", targetTag: "" });
      setPreview(null);
      await load();
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); }
    finally { setSending(false); }
  }

  async function launchDraft(id: string) {
    await fetch("/api/admin/mkt/points-campaigns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "launch" }),
    });
    await load();
  }

  async function toggleShare(id: string, enabled: boolean) {
    await fetch("/api/admin/mkt/points-campaigns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "toggle_share", shareEnabled: enabled }),
    });
    setCampaigns(prev => prev.map(c => c.id === id ? { ...c, shareEnabled: enabled } : c));
  }

  const dollarPreview = (pts: string) => {
    const n = parseInt(pts);
    return isNaN(n) ? "0.00" : (n * 0.01).toFixed(2);
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Gift className="w-5 h-5 text-[#1B3FA8]" /> Points Campaigns
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Give loyalty points via SMS or shareable link (WhatsApp groups, social media)
          </p>
        </div>
        <button
          onClick={() => { setShowNew(true); setErr(""); setPreview(null); }}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#1B3FA8] text-white rounded-lg text-sm font-medium hover:bg-[#1535A0]"
        >
          <Plus className="w-4 h-4" /> New Campaign
        </button>
      </div>

      {/* Campaign list */}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#1B3FA8]" /></div>
      ) : campaigns.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Gift className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No campaigns yet. Create your first one!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map((c) => (
            <div key={c.id} className="bg-white border border-gray-200 rounded-xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-gray-900">{c.name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[c.status] ?? "bg-gray-100 text-gray-500"}`}>
                      {c.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 truncate">{c.smsBody}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold text-[#1B3FA8]">{c.pointsAmount.toLocaleString()} pts</span>
                  <span className="text-xs text-gray-400">${dollarPreview(c.pointsAmount.toString())} value</span>
                  {c.status === "DRAFT" && (
                    <button
                      onClick={() => launchDraft(c.id)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700"
                    >
                      <Play className="w-3 h-3" /> Launch
                    </button>
                  )}
                </div>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-4 gap-3 mt-4">
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <Users className="w-4 h-4 text-gray-400 mx-auto mb-1" />
                  <p className="text-lg font-bold text-gray-900">{c.totalRecipients.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">SMS Targets</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <MessageSquare className="w-4 h-4 text-blue-400 mx-auto mb-1" />
                  <p className="text-lg font-bold text-gray-900">{c.totalSmsSent.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">SMS Sent</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <Star className="w-4 h-4 text-yellow-400 mx-auto mb-1" />
                  <p className="text-lg font-bold text-gray-900">{c.totalPointsGiven.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">Points Given</p>
                </div>
                <div className="bg-green-50 rounded-lg p-3 text-center">
                  <TrendingUp className="w-4 h-4 text-green-500 mx-auto mb-1" />
                  <p className="text-lg font-bold text-green-700">
                    {c.totalRecipients > 0 ? Math.round((c.redeemed / c.totalRecipients) * 100) : 0}%
                  </p>
                  <p className="text-xs text-gray-500">{c.redeemed} Claimed</p>
                </div>
              </div>

              {/* Share panel */}
              <SharePanel campaign={c} onToggle={toggleShare} />

              {c.sentAt && (
                <p className="text-xs text-gray-400 mt-3">
                  Sent {new Date(c.sentAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  {" · "} Filter: {FILTERS.find(fi => fi.value === c.targetFilter)?.label}
                  {c.targetCity ? ` (${c.targetCity})` : ""}
                  {c.targetTag ? ` [${c.targetTag}]` : ""}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* New campaign modal */}
      {showNew && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="font-bold text-gray-900 flex items-center gap-2"><Gift className="w-4 h-4" /> New Points Campaign</h2>
              <button onClick={() => setShowNew(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Campaign name</label>
                <input
                  value={form.name}
                  onChange={e => f("name", e.target.value)}
                  placeholder="Summer Re-engagement 2026"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Points per person
                  <span className="ml-2 text-gray-400 font-normal">${dollarPreview(form.pointsAmount)} value each</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={form.pointsAmount}
                    onChange={e => f("pointsAmount", e.target.value)}
                    min="1" max="100000"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
                  />
                  {[100, 250, 500, 1000].map(pts => (
                    <button key={pts} onClick={() => f("pointsAmount", pts.toString())}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${form.pointsAmount === pts.toString() ? "bg-[#1B3FA8] text-white border-[#1B3FA8]" : "border-gray-200 text-gray-600 hover:border-[#1B3FA8]"}`}>
                      {pts}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">SMS target segment (optional)</label>
                <select
                  value={form.targetFilter}
                  onChange={e => { f("targetFilter", e.target.value); setPreview(null); }}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
                >
                  {FILTERS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>

              {form.targetFilter === "by_city" && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">City</label>
                  <input
                    value={form.targetCity}
                    onChange={e => { f("targetCity", e.target.value); setPreview(null); }}
                    placeholder="Houston"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
                  />
                </div>
              )}

              {form.targetFilter === "by_tag" && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Tag</label>
                  <input
                    value={form.targetTag}
                    onChange={e => { f("targetTag", e.target.value); setPreview(null); }}
                    placeholder="vip"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
                  />
                </div>
              )}

              {/* Preview count */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={fetchPreview}
                  disabled={previewing}
                  className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
                >
                  {previewing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Users className="w-3.5 h-3.5" />}
                  Preview audience
                </button>
                {preview !== null && (
                  <span className="text-sm font-semibold text-[#1B3FA8]">
                    {preview.toLocaleString()} customer{preview !== 1 ? "s" : ""} will receive {form.pointsAmount} pts
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  SMS message
                  <span className="ml-2 text-gray-400 font-normal">Variables: {"{{name}}"} {"{{points}}"}</span>
                </label>
                <textarea
                  value={form.smsBody}
                  onChange={e => f("smsBody", e.target.value)}
                  rows={4}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8] resize-none"
                />
                <p className="text-xs text-gray-400 mt-1">{form.smsBody.length} chars · ~{Math.ceil(form.smsBody.length / 160)} segment(s)</p>
              </div>

              {/* SMS preview */}
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1 font-medium">Preview:</p>
                <p className="text-sm text-gray-700">
                  {form.smsBody
                    .replace(/\{\{name\}\}/g, "John")
                    .replace(/\{\{points\}\}/g, form.pointsAmount)}
                </p>
              </div>

              {/* Info about share link */}
              <div className="bg-blue-50 rounded-lg p-3 flex gap-2">
                <Link2 className="w-4 h-4 text-[#1B3FA8] shrink-0 mt-0.5" />
                <p className="text-xs text-blue-800">
                  After creating the campaign, you can enable a <strong>Group Share Link</strong> to post in WhatsApp groups.
                  Anyone who clicks it can claim the {form.pointsAmount} points (once per person).
                </p>
              </div>

              {err && <p className="text-sm text-red-600">{err}</p>}
            </div>

            <div className="flex gap-3 p-5 border-t">
              <button
                onClick={() => launch(true)}
                disabled={sending}
                className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Save Draft
              </button>
              <button
                onClick={() => launch(false)}
                disabled={sending}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#1B3FA8] text-white rounded-lg text-sm font-semibold hover:bg-[#1535A0]"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                Launch Campaign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
