"use client";
import { useEffect, useState } from "react";
import { Link2, MousePointer, Plus, Loader2, Copy, Check, X } from "lucide-react";

type TrackingLink = {
  id: string;
  token: string;
  destinationUrl: string;
  label?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  totalClicks: number;
  uniqueClicks: number;
  createdAt: string;
};

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const BASE_URL = typeof window !== "undefined" ? window.location.origin : "";

export default function TrackingPage() {
  const [links, setLinks] = useState<TrackingLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [form, setForm] = useState({ destinationUrl: "", label: "", utmSource: "email", utmMedium: "email", utmCampaign: "" });
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    fetch("/api/admin/mkt/tracking")
      .then(r => r.json())
      .then(d => setLinks(d.links ?? []))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function copy(token: string) {
    const url = `${BASE_URL}/api/mkt/track/${token}`;
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopied(token);
    setTimeout(() => setCopied(null), 2000);
  }

  async function create() {
    setSaving(true);
    await fetch("/api/admin/mkt/tracking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    setModal(false);
    setForm({ destinationUrl: "", label: "", utmSource: "email", utmMedium: "email", utmCampaign: "" });
    load();
  }

  const totalClicks = links.reduce((s, l) => s + l.totalClicks, 0);
  const uniqueClicks = links.reduce((s, l) => s + l.uniqueClicks, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">Link Tracking</h1>
          <p className="text-sm text-slate-400 mt-1">Track clicks on marketing links and boost lead scores automatically</p>
        </div>
        <button onClick={() => setModal(true)} className="flex items-center gap-2 bg-[#F97316] hover:bg-orange-600 text-white font-bold px-4 py-2 rounded-xl text-sm">
          <Plus size={15} /> New Link
        </button>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { label: "Tracking Links", value: String(links.length), icon: Link2 },
          { label: "Total Clicks", value: String(totalClicks), icon: MousePointer },
          { label: "Unique Clicks", value: String(uniqueClicks), icon: MousePointer },
        ].map(k => (
          <div key={k.label} className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-3">
            <div className="w-9 h-9 bg-orange-50 rounded-xl flex items-center justify-center">
              <k.icon size={16} className="text-orange-500" />
            </div>
            <div>
              <p className="text-xs text-slate-400">{k.label}</p>
              <p className="text-2xl font-black text-[#0A1628]">{k.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
        ) : links.length === 0 ? (
          <div className="text-center py-16">
            <Link2 size={32} className="mx-auto text-slate-200 mb-3" />
            <p className="text-slate-400 font-bold">No tracking links yet</p>
            <p className="text-xs text-slate-300 mt-1">Create links to embed in emails — each click boosts lead score +10</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-400 border-b border-slate-100 bg-slate-50/50">
                  <th className="text-left px-5 py-3">Label / Destination</th>
                  <th className="text-left px-5 py-3">Tracking URL</th>
                  <th className="text-center px-5 py-3">Total Clicks</th>
                  <th className="text-center px-5 py-3">Unique</th>
                  <th className="text-left px-5 py-3">Created</th>
                </tr>
              </thead>
              <tbody>
                {links.map(l => (
                  <tr key={l.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#0A1628]">{l.label || "Untitled"}</p>
                      <p className="text-xs text-slate-400 truncate max-w-xs">{l.destinationUrl}</p>
                      {l.utmCampaign && <span className="text-xs bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-full">{l.utmCampaign}</span>}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <code className="text-xs text-slate-500 font-mono">/api/mkt/track/{l.token.slice(0, 8)}…</code>
                        <button onClick={() => copy(l.token)} className="text-slate-400 hover:text-orange-500">
                          {copied === l.token ? <Check size={13} className="text-green-500" /> : <Copy size={13} />}
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-center font-bold text-[#0A1628]">{l.totalClicks}</td>
                    <td className="px-5 py-3 text-center text-slate-500">{l.uniqueClicks}</td>
                    <td className="px-5 py-3 text-xs text-slate-400">{fmtDate(l.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="font-black text-[#0A1628]">New Tracking Link</h2>
              <button onClick={() => setModal(false)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Label (optional)</label>
                <input value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
                  placeholder="Register CTA — Welcome Sequence"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Destination URL *</label>
                <input value={form.destinationUrl} onChange={e => setForm(f => ({ ...f, destinationUrl: e.target.value }))}
                  placeholder="https://dada-house.com/pm/register"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                {(["utmSource", "utmMedium", "utmCampaign"] as const).map(k => (
                  <div key={k}>
                    <label className="block text-xs font-bold text-slate-500 mb-1">{k.replace("utm", "UTM ").replace(/([A-Z])/g, " $1").trim()}</label>
                    <input value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-400">Each click on this link will +10 lead score for the matched company and record a click event.</p>
            </div>
            <div className="flex justify-end gap-2 p-5 border-t border-slate-100">
              <button onClick={() => setModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-xl hover:bg-slate-50">Cancel</button>
              <button onClick={create} disabled={saving || !form.destinationUrl}
                className="flex items-center gap-2 bg-[#F97316] hover:bg-orange-600 disabled:opacity-40 text-white font-bold px-4 py-2 rounded-xl text-sm">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />} Create Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
