"use client";
import { useEffect, useState, useCallback } from "react";
import {
  Building2, Search, Flame, Mail, MousePointer, UserCheck,
  Loader2, ChevronDown, ExternalLink, Filter, Plus, X,
} from "lucide-react";

type Contact = { id: string; firstName?: string; lastName?: string; email?: string; phone?: string };
type Company = {
  id: string; name: string; city?: string; state?: string; website?: string;
  status: string; leadScore: number; totalRevenue: number; totalBookings: number;
  registeredAt?: string; createdAt: string;
  contacts: Contact[];
  _count: { conversions: number; clickEvents: number };
};

const STATUS_LABELS: Record<string, string> = {
  NEW_PROSPECT: "New Prospect", EMAIL_SENT: "Email Sent", EMAIL_DELIVERED: "Delivered",
  EMAIL_OPENED: "Opened", LINK_CLICKED: "Link Clicked", INTERESTED: "Interested",
  REGISTRATION_STARTED: "Reg. Started", REGISTERED: "Registered",
  FIRST_BOOKING: "First Booking", ACTIVE_CUSTOMER: "Active", REPEAT_CUSTOMER: "Repeat",
  UNSUBSCRIBED: "Unsubscribed", BOUNCED: "Bounced", SUPPRESSED: "Suppressed",
};
const STATUS_COLOR: Record<string, string> = {
  REGISTERED: "bg-green-100 text-green-700", ACTIVE_CUSTOMER: "bg-emerald-100 text-emerald-700",
  FIRST_BOOKING: "bg-teal-100 text-teal-700", LINK_CLICKED: "bg-orange-100 text-orange-700",
  EMAIL_OPENED: "bg-blue-100 text-blue-700", INTERESTED: "bg-amber-100 text-amber-700",
  NEW_PROSPECT: "bg-slate-100 text-slate-500", BOUNCED: "bg-red-100 text-red-600",
  UNSUBSCRIBED: "bg-gray-100 text-gray-500",
};

function scoreColor(s: number) {
  if (s >= 40) return "text-red-600 font-black";
  if (s >= 20) return "text-orange-500 font-bold";
  return "text-slate-400";
}

const STATUSES = ["", "NEW_PROSPECT", "EMAIL_SENT", "LINK_CLICKED", "INTERESTED", "REGISTRATION_STARTED", "REGISTERED", "FIRST_BOOKING", "ACTIVE_CUSTOMER", "UNSUBSCRIBED", "BOUNCED"];

function NewProspectModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", firstName: "", lastName: "", email: "", phone: "", city: "", state: "" });
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/mkt/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) { onCreated(); onClose(); }
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-black text-[#0A1628]">New Prospect</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100"><X size={16} /></button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-500 mb-1 block">Company Name *</label>
            <input required value={form.name} onChange={e => set("name", e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">First Name</label>
              <input value={form.firstName} onChange={e => set("firstName", e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">Last Name</label>
              <input value={form.lastName} onChange={e => set("lastName", e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 mb-1 block">Email</label>
            <input type="email" value={form.email} onChange={e => set("email", e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 mb-1 block">Phone (for SMS)</label>
            <input value={form.phone} onChange={e => set("phone", e.target.value)}
              placeholder="+12815551234"
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">City</label>
              <input value={form.city} onChange={e => set("city", e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">State</label>
              <input value={form.state} onChange={e => set("state", e.target.value)}
                placeholder="NC"
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-slate-200 text-sm font-semibold rounded-xl hover:bg-slate-50">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 px-4 py-2.5 bg-[#F97316] text-white text-sm font-bold rounded-xl hover:bg-orange-600 disabled:opacity-50 flex items-center justify-center gap-2">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ProspectsPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [minScore, setMinScore] = useState("");
  const [page, setPage] = useState(1);
  const [showNew, setShowNew] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "50" });
      if (q) params.set("q", q);
      if (status) params.set("status", status);
      if (minScore) params.set("minScore", minScore);
      const res = await fetch(`/api/admin/mkt/companies?${params}`);
      const d = await res.json();
      setCompanies(d.companies ?? []);
      setTotal(d.total ?? 0);
    } finally { setLoading(false); }
  }, [q, status, minScore, page]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      {showNew && <NewProspectModal onClose={() => setShowNew(false)} onCreated={load} />}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">Prospect Database</h1>
          <p className="text-slate-400 text-sm mt-0.5">{total.toLocaleString()} companies</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowNew(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-[#0A1628] text-sm font-bold rounded-xl hover:bg-slate-50">
            <Plus size={15} /> New Prospect
          </button>
          <a href="/admin/mkt/import"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F97316] text-white text-sm font-bold rounded-xl hover:bg-orange-600">
            Import Contacts
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-48 border border-slate-200 rounded-xl px-3 py-2">
          <Search size={14} className="text-slate-400" />
          <input value={q} onChange={e => { setQ(e.target.value); setPage(1); }}
            placeholder="Search company, email, city…"
            className="flex-1 text-sm outline-none bg-transparent" />
        </div>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
          className="border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-600 focus:outline-none">
          <option value="">All Statuses</option>
          {STATUSES.filter(Boolean).map(s => (
            <option key={s} value={s}>{STATUS_LABELS[s] ?? s}</option>
          ))}
        </select>
        <select value={minScore} onChange={e => { setMinScore(e.target.value); setPage(1); }}
          className="border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-600 focus:outline-none">
          <option value="">All Scores</option>
          <option value="40">Hot Leads (40+)</option>
          <option value="20">Warm Leads (20+)</option>
          <option value="1">Any Activity (1+)</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-5 h-5 animate-spin text-[#F97316]" />
          </div>
        ) : companies.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Building2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-semibold">No prospects found</p>
            <p className="text-sm mt-1">Try importing contacts or adjusting your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-100 bg-slate-50">
                <tr>
                  {["Company", "Contact / Email", "City", "Status", "Score", "Clicks", "Revenue", ""].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs text-slate-400 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {companies.map(c => {
                  const primary = c.contacts[0];
                  return (
                    <tr key={c.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0A1628]">{c.name}</p>
                        {c.website && (
                          <a href={c.website} target="_blank" rel="noopener noreferrer"
                            className="text-xs text-slate-400 hover:text-[#F97316] flex items-center gap-0.5">
                            {c.website.replace(/^https?:\/\//, "")} <ExternalLink size={10} />
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {primary ? (
                          <>
                            <p className="text-slate-700">{[primary.firstName, primary.lastName].filter(Boolean).join(" ") || "—"}</p>
                            <p className="text-xs text-slate-400">{primary.email ?? "No email"}</p>
                          </>
                        ) : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{c.city ?? "—"}{c.state ? `, ${c.state}` : ""}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLOR[c.status] ?? "bg-slate-100 text-slate-500"}`}>
                          {STATUS_LABELS[c.status] ?? c.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={scoreColor(c.leadScore)}>{c.leadScore}</span>
                        {c.leadScore >= 40 && <Flame size={12} className="inline ml-0.5 text-red-500" />}
                      </td>
                      <td className="px-4 py-3 text-purple-600 font-semibold">{c._count.clickEvents}</td>
                      <td className="px-4 py-3 text-emerald-600 font-semibold">
                        {c.totalRevenue > 0 ? `$${c.totalRevenue.toLocaleString()}` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <a href={`/admin/mkt/prospects/${c.id}`}
                          className="text-xs text-[#F97316] font-bold hover:underline">View</a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {total > 50 && (
        <div className="flex justify-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
            className="px-4 py-2 border rounded-xl text-sm disabled:opacity-40">Previous</button>
          <span className="px-4 py-2 text-sm text-slate-500">Page {page} of {Math.ceil(total / 50)}</span>
          <button disabled={page >= Math.ceil(total / 50)} onClick={() => setPage(p => p + 1)}
            className="px-4 py-2 border rounded-xl text-sm disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
}
