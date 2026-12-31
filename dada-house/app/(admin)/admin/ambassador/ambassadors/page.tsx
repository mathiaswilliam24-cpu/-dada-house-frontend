"use client";
import { useEffect, useState, useCallback } from "react";
import {
  UserCheck, Plus, X, Loader2, Search, ChevronRight,
  Mail, Phone, DollarSign, Star, ToggleLeft, ToggleRight,
} from "lucide-react";
import Link from "next/link";

type Ambassador = {
  id: string; firstName: string; lastName: string;
  email: string; phone: string | null; ambassadorType: string;
  commissionRate: number; status: string; totalEarned: number;
  pendingBalance: number; createdAt: string;
  referralLinks: Array<{ code: string }>;
  _count: { attributions: number; commissions: number };
};

const TYPES = [
  "Individual","Influencer","ExistingCustomer","RealEstateAgent",
  "PropertyManager","BusinessPartner","CommunityAmbassador","Employee","Other",
];
const DURATIONS = [
  { value: "first_purchase", label: "First Purchase Only" },
  { value: "30d", label: "30 Days" },
  { value: "90d", label: "90 Days" },
  { value: "6m", label: "6 Months" },
  { value: "12m", label: "12 Months" },
  { value: "24m", label: "24 Months" },
  { value: "lifetime", label: "Lifetime (recommended)" },
];

const STATUS_COLOR: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  SUSPENDED: "bg-yellow-100 text-yellow-700",
  TERMINATED: "bg-red-100 text-red-700",
};

export default function AmbassadorsPage() {
  const [ambassadors, setAmbassadors] = useState<Ambassador[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    companyName: "", city: "", state: "TX", ambassadorType: "Individual",
    commissionRate: "5", commissionDuration: "lifetime",
    payoutMethod: "check", internalNotes: "", sendInvite: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/ambassador/ambassadors?q=${encodeURIComponent(q)}`);
      const d = await res.json();
      setAmbassadors(d.ambassadors ?? []);
    } finally { setLoading(false); }
  }, [q]);

  useEffect(() => { load(); }, [load]);

  const f = (k: keyof typeof form, v: string | boolean) => setForm(p => ({ ...p, [k]: v }));

  async function create() {
    if (!form.firstName.trim() || !form.email.trim()) { setErr("First name and email required."); return; }
    setCreating(true); setErr("");
    try {
      const res = await fetch("/api/admin/ambassador/ambassadors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          commissionRate: parseFloat(form.commissionRate) || 5,
          sendInvite: form.sendInvite,
        }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error ?? "Error"); }
      setShowCreate(false);
      setForm({ firstName: "", lastName: "", email: "", phone: "", companyName: "", city: "", state: "TX", ambassadorType: "Individual", commissionRate: "5", commissionDuration: "lifetime", payoutMethod: "check", internalNotes: "", sendInvite: true });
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
            <UserCheck className="w-5 h-5 text-[#1B3FA8]" /> Brand Ambassadors
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">{ambassadors.length} ambassador{ambassadors.length !== 1 ? "s" : ""}</p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setErr(""); }}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#1B3FA8] text-white rounded-lg text-sm font-semibold hover:bg-[#1535A0]"
        >
          <Plus className="w-4 h-4" /> New Ambassador
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          value={q} onChange={e => setQ(e.target.value)}
          placeholder="Search by name or email…"
          className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
        />
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#1B3FA8]" /></div>
      ) : ambassadors.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <UserCheck className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No ambassadors yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {ambassadors.map(a => (
            <div key={a.id} className="bg-white border border-gray-200 rounded-xl p-5 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-gray-900">{a.firstName} {a.lastName}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[a.status] ?? "bg-gray-100 text-gray-500"}`}>
                    {a.status}
                  </span>
                  <span className="text-xs text-gray-400">{a.ambassadorType}</span>
                </div>
                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{a.email}</span>
                  {a.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{a.phone}</span>}
                </div>
                {a.referralLinks[0] && (
                  <p className="text-xs text-[#1B3FA8] mt-1 font-mono">/rewards/{a.referralLinks[0].code}</p>
                )}
              </div>
              <div className="grid grid-cols-3 gap-6 text-center">
                <div>
                  <p className="text-lg font-black text-gray-900">{a._count.attributions}</p>
                  <p className="text-xs text-gray-400">Referrals</p>
                </div>
                <div>
                  <p className="text-lg font-black text-green-700">{fmt(a.totalEarned)}</p>
                  <p className="text-xs text-gray-400">Earned</p>
                </div>
                <div>
                  <p className="text-lg font-black text-[#1B3FA8]">{a.commissionRate}%</p>
                  <p className="text-xs text-gray-400">Rate</p>
                </div>
              </div>
              <Link href={`/admin/ambassador/ambassadors/${a.id}`}
                className="p-2 text-gray-400 hover:text-[#1B3FA8] hover:bg-blue-50 rounded-lg"
              >
                <ChevronRight className="w-5 h-5" />
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="font-bold text-gray-900 flex items-center gap-2"><UserCheck className="w-4 h-4" /> New Ambassador</h2>
              <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: "firstName", label: "First Name *" },
                  { key: "lastName", label: "Last Name *" },
                ].map(({ key, label }) => (
                  <div key={key}>
                    <label className="block text-xs font-medium text-gray-700 mb-1">{label}</label>
                    <input value={form[key as keyof typeof form] as string} onChange={e => f(key as keyof typeof form, e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Email *</label>
                <input type="email" value={form.email} onChange={e => f("email", e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Phone</label>
                  <input value={form.phone} onChange={e => f("phone", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Company</label>
                  <input value={form.companyName} onChange={e => f("companyName", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Ambassador Type</label>
                <select value={form.ambassadorType} onChange={e => f("ambassadorType", e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]">
                  {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Commission Rate (%)</label>
                  <input type="number" min="0" max="100" step="0.5" value={form.commissionRate} onChange={e => f("commissionRate", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Commission Duration</label>
                  <select value={form.commissionDuration} onChange={e => f("commissionDuration", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]">
                    {DURATIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Internal Notes</label>
                <textarea value={form.internalNotes} onChange={e => f("internalNotes", e.target.value)} rows={2}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8] resize-none" />
              </div>

              <label className="flex items-center gap-3 cursor-pointer">
                <div onClick={() => f("sendInvite", !form.sendInvite)}>
                  {form.sendInvite
                    ? <ToggleRight className="w-8 h-8 text-[#1B3FA8]" />
                    : <ToggleLeft className="w-8 h-8 text-gray-400" />}
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-800">Send invitation</span>
                  <p className="text-xs text-gray-500">Email + SMS with referral link and portal activation</p>
                </div>
              </label>

              {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}
            </div>

            <div className="flex gap-3 p-5 border-t">
              <button onClick={() => setShowCreate(false)}
                className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={create} disabled={creating}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#1B3FA8] text-white rounded-lg text-sm font-semibold hover:bg-[#1535A0]">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserCheck className="w-4 h-4" />}
                Create Ambassador
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
