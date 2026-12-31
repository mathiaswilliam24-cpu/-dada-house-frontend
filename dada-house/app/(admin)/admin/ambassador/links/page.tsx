"use client";
import { useEffect, useState, useCallback } from "react";
import { Link2, Plus, X, Loader2, Copy, Check, QrCode } from "lucide-react";

type ReferralLink = {
  id: string; code: string; label: string | null; status: string;
  totalClicks: number; uniqueClicks: number; totalRegistrations: number;
  revenueGenerated: number; commissionGenerated: number; createdAt: string;
  expiresAt: string | null;
  ambassador: { firstName: string; lastName: string } | null;
  campaign: { name: string; rewardType: string; rewardAmount: number } | null;
  _count: { clicks: number; attributions: number };
};

const BASE_URL = typeof window !== "undefined" ? window.location.origin : "https://dada-house.com";

export default function ReferralLinksPage() {
  const [links, setLinks] = useState<ReferralLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [form, setForm] = useState({ ambassadorId: "", campaignId: "", code: "", label: "" });
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ambassador/links");
      const d = await res.json();
      setLinks(d.links ?? []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function copy(code: string, id: string) {
    try {
      await navigator.clipboard.writeText(`${BASE_URL}/rewards/${code}`);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {}
  }

  async function create() {
    setCreating(true); setErr("");
    try {
      const res = await fetch("/api/admin/ambassador/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error ?? "Error"); }
      setShowCreate(false);
      setForm({ ambassadorId: "", campaignId: "", code: "", label: "" });
      await load();
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); }
    finally { setCreating(false); }
  }

  const fmt = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Link2 className="w-5 h-5 text-[#1B3FA8]" /> Referral Links
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">{links.length} link{links.length !== 1 ? "s" : ""} · Track clicks, registrations & revenue</p>
        </div>
        <button onClick={() => { setShowCreate(true); setErr(""); }}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#1B3FA8] text-white rounded-lg text-sm font-semibold hover:bg-[#1535A0]">
          <Plus className="w-4 h-4" /> New Link
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#1B3FA8]" /></div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3 text-left">Code / Link</th>
                <th className="px-4 py-3 text-left">Ambassador</th>
                <th className="px-4 py-3 text-left">Campaign</th>
                <th className="px-4 py-3 text-right">Clicks</th>
                <th className="px-4 py-3 text-right">Registrations</th>
                <th className="px-4 py-3 text-right">Revenue</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {links.map(l => (
                <tr key={l.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <p className="font-mono text-xs font-bold text-[#1B3FA8]">/rewards/{l.code}</p>
                    {l.label && <p className="text-xs text-gray-400">{l.label}</p>}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {l.ambassador ? `${l.ambassador.firstName} ${l.ambassador.lastName}` : <span className="text-gray-400">Standalone</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">{l.campaign?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-right">{l.totalClicks}<span className="text-gray-400"> / {l.uniqueClicks} unique</span></td>
                  <td className="px-4 py-3 text-right">{l.totalRegistrations}</td>
                  <td className="px-4 py-3 text-right font-semibold text-green-700">{fmt(l.revenueGenerated)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => copy(l.code, l.id)}
                      className="flex items-center gap-1 px-2.5 py-1 border border-gray-200 rounded-lg text-xs text-gray-600 hover:border-[#1B3FA8] hover:text-[#1B3FA8]">
                      {copiedId === l.id ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                      Copy
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {links.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <Link2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No referral links yet.</p>
            </div>
          )}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="font-bold text-gray-900">New Referral Link</h2>
              <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Custom Code (optional)</label>
                <input value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))}
                  placeholder="Auto-generated if blank"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Label (internal)</label>
                <input value={form.label} onChange={e => setForm(p => ({ ...p, label: e.target.value }))} placeholder="e.g. Houston Spring Promo"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
              </div>
              {err && <p className="text-sm text-red-600">{err}</p>}
            </div>
            <div className="flex gap-3 p-5 border-t">
              <button onClick={() => setShowCreate(false)}
                className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={create} disabled={creating}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#1B3FA8] text-white rounded-lg text-sm font-semibold hover:bg-[#1535A0]">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
                Create Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
