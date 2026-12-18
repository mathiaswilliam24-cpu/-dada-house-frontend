"use client";
import { useEffect, useState } from "react";
import { ShieldCheck, Loader2, Search } from "lucide-react";

type Consent = {
  id: string; phone: string; status: string; source: string;
  consentDate: string | null; optOutDate: string | null; optOutKeyword: string | null;
  consentText: string | null;
  company: { name: string } | null;
};

const STATUS_COLORS: Record<string, string> = {
  GRANTED: "bg-green-100 text-green-700",
  REVOKED: "bg-red-100 text-red-700",
  PENDING: "bg-yellow-100 text-yellow-700",
};

function fmt(s: string | null) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function SmsConsentPage() {
  const [consents, setConsents] = useState<Consent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    fetch("/api/admin/mkt/sms/consent").then(r => r.json()).then(d => {
      setConsents(d.consents ?? []);
      setLoading(false);
    });
  }, []);

  const filtered = consents.filter(c => {
    if (filter !== "ALL" && c.status !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return c.phone.includes(q) || (c.company?.name ?? "").toLowerCase().includes(q);
    }
    return true;
  });

  const counts = {
    ALL: consents.length,
    GRANTED: consents.filter(c => c.status === "GRANTED").length,
    REVOKED: consents.filter(c => c.status === "REVOKED").length,
    PENDING: consents.filter(c => c.status === "PENDING").length,
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">SMS Consent Registry</h1>
          <p className="text-slate-400 text-sm mt-0.5">TCPA compliance — opt-in/opt-out records</p>
        </div>
        <div className="flex items-center gap-1.5 bg-green-50 text-green-700 px-3 py-2 rounded-xl text-sm font-bold">
          <ShieldCheck size={15} />
          TCPA Compliant
        </div>
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-4 gap-3">
        {(["ALL", "GRANTED", "REVOKED", "PENDING"] as const).map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`bg-white border rounded-2xl p-4 text-left hover:border-[#F97316] transition-colors ${filter === s ? "border-[#F97316] ring-1 ring-[#F97316]" : "border-slate-200"}`}>
            <p className="text-2xl font-black text-[#0A1628]">{counts[s]}</p>
            <p className="text-sm text-slate-400 mt-0.5 capitalize">{s === "ALL" ? "Total" : s.charAt(0) + s.slice(1).toLowerCase()}</p>
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100">
          <div className="relative max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search phone or company…"
              className="w-full border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-sm focus:outline-none focus:border-[#F97316]" />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">No consent records found</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 font-semibold uppercase tracking-wide">
              <tr>
                <th className="px-5 py-3 text-left">Phone</th>
                <th className="px-5 py-3 text-left">Company</th>
                <th className="px-5 py-3 text-left">Status</th>
                <th className="px-5 py-3 text-left">Source</th>
                <th className="px-5 py-3 text-left">Opt-in Date</th>
                <th className="px-5 py-3 text-left">Opt-out Date</th>
                <th className="px-5 py-3 text-left">Keyword</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(c => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-mono text-xs text-slate-700">{c.phone}</td>
                  <td className="px-5 py-3 text-slate-700">{c.company?.name ?? <span className="text-slate-300">—</span>}</td>
                  <td className="px-5 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${STATUS_COLORS[c.status] ?? "bg-slate-100 text-slate-500"}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-500 text-xs">{c.source.replace("_", " ")}</td>
                  <td className="px-5 py-3 text-slate-500">{fmt(c.consentDate)}</td>
                  <td className="px-5 py-3 text-slate-500">{fmt(c.optOutDate)}</td>
                  <td className="px-5 py-3">
                    {c.optOutKeyword
                      ? <span className="bg-red-50 text-red-600 px-2 py-0.5 rounded font-mono text-xs">{c.optOutKeyword}</span>
                      : <span className="text-slate-300">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
