"use client";
import { useEffect, useState } from "react";
import { Building2, Users, Calendar, ExternalLink, Loader2, Search } from "lucide-react";
import Link from "next/link";

type Agency = {
  id: string;
  companyName: string;
  accountNumber: string;
  email?: string;
  phone?: string;
  city?: string;
  state?: string;
  createdAt: string;
  propertyCount: number;
  mktProspect?: {
    id: string;
    status: string;
    leadScore: number;
    totalRevenue: number;
    sequenceCount: number;
    clickCount: number;
    firstEmailSent?: string;
  } | null;
};

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function AgenciesPage() {
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setLoading(true);
    fetch("/api/admin/mkt/agencies")
      .then(r => r.json())
      .then(d => setAgencies(d.agencies ?? []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = agencies.filter(a =>
    !search ||
    a.companyName.toLowerCase().includes(search.toLowerCase()) ||
    a.email?.toLowerCase().includes(search.toLowerCase()) ||
    a.city?.toLowerCase().includes(search.toLowerCase())
  );

  const withMarketing = agencies.filter(a => a.mktProspect);
  const totalRevenue = agencies.reduce((s, a) => s + (a.mktProspect?.totalRevenue ?? 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0A1628]">Registered Agencies</h1>
        <p className="text-sm text-slate-400 mt-1">PM agencies that signed up — with their marketing acquisition history</p>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { label: "Total Agencies", value: String(agencies.length), icon: Building2, color: "text-blue-600 bg-blue-50" },
          { label: "From Marketing", value: `${withMarketing.length} (${agencies.length ? Math.round(withMarketing.length / agencies.length * 100) : 0}%)`, icon: Users, color: "text-orange-600 bg-orange-50" },
          { label: "Marketing Revenue", value: totalRevenue > 0 ? `$${totalRevenue.toLocaleString()}` : "$0", icon: Calendar, color: "text-emerald-600 bg-emerald-50" },
        ].map(k => (
          <div key={k.label} className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${k.color}`}>
              <k.icon size={20} />
            </div>
            <div>
              <p className="text-xs text-slate-400">{k.label}</p>
              <p className="text-2xl font-black text-[#0A1628]">{k.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search agencies…"
          className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
        ) : filtered.length === 0 ? (
          <p className="text-slate-400 text-sm text-center py-16">No agencies found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-400 border-b border-slate-100 bg-slate-50/50">
                  <th className="text-left px-5 py-3">Agency</th>
                  <th className="text-left px-5 py-3">Account #</th>
                  <th className="text-left px-5 py-3">Location</th>
                  <th className="text-center px-5 py-3">Properties</th>
                  <th className="text-center px-5 py-3">Mkt Source</th>
                  <th className="text-center px-5 py-3">Lead Score</th>
                  <th className="text-right px-5 py-3">Revenue</th>
                  <th className="text-left px-5 py-3">Registered</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(a => (
                  <tr key={a.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#0A1628]">{a.companyName}</p>
                      {a.email && <p className="text-xs text-slate-400">{a.email}</p>}
                    </td>
                    <td className="px-5 py-3 text-slate-500 font-mono text-xs">{a.accountNumber}</td>
                    <td className="px-5 py-3 text-slate-400 text-xs">{[a.city, a.state].filter(Boolean).join(", ") || "—"}</td>
                    <td className="px-5 py-3 text-center">
                      <span className="text-sm font-bold text-[#0A1628]">{a.propertyCount}</span>
                    </td>
                    <td className="px-5 py-3 text-center">
                      {a.mktProspect ? (
                        <Link href={`/admin/mkt/prospects/${a.mktProspect.id}`}
                          className="text-xs bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full font-semibold hover:bg-orange-100 inline-flex items-center gap-0.5">
                          Marketing <ExternalLink size={9} />
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-300">Direct</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-center">
                      {a.mktProspect ? (
                        <span className={`text-xs font-bold ${a.mktProspect.leadScore >= 40 ? "text-red-500" : a.mktProspect.leadScore >= 20 ? "text-orange-500" : "text-slate-400"}`}>
                          {a.mktProspect.leadScore}
                        </span>
                      ) : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-5 py-3 text-right font-black text-emerald-600 text-sm">
                      {a.mktProspect?.totalRevenue ? `$${a.mktProspect.totalRevenue.toLocaleString()}` : "—"}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-400">{fmtDate(a.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
