"use client";
import { useEffect, useState, useCallback } from "react";
import { ShieldOff, Plus, X, Loader2, AlertCircle } from "lucide-react";

type Item = { id: string; email: string; reason: string; suppressedAt: string };

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function SuppressionPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("ADMIN");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/mkt/suppression");
    const d = await res.json();
    setItems(d.items ?? []);
    setTotal(d.total ?? 0);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function add() {
    if (!email.trim()) return;
    setSaving(true); setErr("");
    try {
      const res = await fetch("/api/admin/mkt/suppression", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, reason }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      setEmail(""); setShowAdd(false);
      await load();
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); }
    finally { setSaving(false); }
  }

  const REASON_LABELS: Record<string, string> = {
    UNSUBSCRIBED: "Unsubscribed", BOUNCED: "Hard Bounce", COMPLAINED: "Spam Complaint",
    ADMIN: "Admin Block", INVALID: "Invalid Email",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">Suppression List</h1>
          <p className="text-slate-400 text-sm mt-0.5">{total.toLocaleString()} suppressed addresses — never receive marketing emails</p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 text-white text-sm font-bold rounded-xl hover:bg-slate-900">
          <Plus size={16} /> Add Address
        </button>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
        <strong>Global suppression:</strong> addresses on this list will never receive any marketing email, even if re-imported from a new file.
        Transactional emails (booking confirmations, invoices) are not affected.
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center">
          <ShieldOff className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="font-bold text-slate-500">No suppressed addresses</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 bg-slate-50">
              <tr>
                {["Email", "Reason", "Date Added"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs text-slate-400 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id} className="border-b border-slate-50">
                  <td className="px-4 py-3 font-mono text-sm text-slate-700">{item.email}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      item.reason === "BOUNCED" ? "bg-red-100 text-red-700" :
                      item.reason === "COMPLAINED" ? "bg-orange-100 text-orange-700" :
                      item.reason === "UNSUBSCRIBED" ? "bg-gray-100 text-gray-600" :
                      "bg-slate-100 text-slate-500"
                    }`}>
                      {REASON_LABELS[item.reason] ?? item.reason}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-400 text-xs">{fmtDate(item.suppressedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-black text-[#0A1628]">Add to Suppression List</h2>
              <button onClick={() => setShowAdd(false)} className="p-2 hover:bg-slate-100 rounded-lg"><X size={18} className="text-slate-400" /></button>
            </div>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email@example.com"
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]" />
            <select value={reason} onChange={e => setReason(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]">
              <option value="ADMIN">Admin Block</option>
              <option value="UNSUBSCRIBED">Unsubscribed</option>
              <option value="BOUNCED">Hard Bounce</option>
              <option value="COMPLAINED">Spam Complaint</option>
              <option value="INVALID">Invalid Email</option>
            </select>
            {err && <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700"><AlertCircle size={14} /> {err}</div>}
            <div className="flex gap-3">
              <button onClick={() => setShowAdd(false)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
              <button onClick={add} disabled={saving || !email.trim()}
                className="flex-1 py-2.5 bg-slate-800 text-white rounded-xl text-sm font-black hover:bg-slate-900 disabled:opacity-50">
                {saving ? <Loader2 size={15} className="animate-spin mx-auto" /> : "Add to Suppression"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
