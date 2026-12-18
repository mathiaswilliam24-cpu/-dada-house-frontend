"use client";
import { useEffect, useState } from "react";
import { Flame, TrendingUp, Loader2, ExternalLink, Info } from "lucide-react";
import Link from "next/link";

type Prospect = {
  id: string;
  name: string;
  city?: string;
  status: string;
  leadScore: number;
  clicks: number;
  emailsOpened: number;
  registeredAt?: string;
  createdAt: string;
};

const SCORE_RULES = [
  { event: "Email Delivered", points: "+5" },
  { event: "Email Opened", points: "+10" },
  { event: "Link Clicked", points: "+10" },
  { event: "Website Visit", points: "+5" },
  { event: "Registration Started", points: "+20" },
  { event: "Fully Registered", points: "+50" },
  { event: "Email Bounced", points: "−20" },
  { event: "Unsubscribed", points: "−30" },
];

const TIERS = [
  { label: "Hot", min: 40, color: "text-red-600 bg-red-50 border-red-200", flame: true },
  { label: "Warm", min: 20, color: "text-orange-500 bg-orange-50 border-orange-100", flame: false },
  { label: "Cold", min: 0, color: "text-slate-400 bg-slate-50 border-slate-100", flame: false },
];

function tier(score: number) {
  return TIERS.find(t => score >= t.min) ?? TIERS[TIERS.length - 1];
}

export default function LeadsPage() {
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true);
  const [showRules, setShowRules] = useState(false);
  const [filter, setFilter] = useState<"all" | "hot" | "warm" | "cold">("all");

  useEffect(() => {
    setLoading(true);
    fetch("/api/admin/mkt/leads")
      .then(r => r.json())
      .then(d => setProspects(d.prospects ?? []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = prospects.filter(p => {
    if (filter === "hot") return p.leadScore >= 40;
    if (filter === "warm") return p.leadScore >= 20 && p.leadScore < 40;
    if (filter === "cold") return p.leadScore < 20;
    return true;
  });

  const hot = prospects.filter(p => p.leadScore >= 40).length;
  const warm = prospects.filter(p => p.leadScore >= 20 && p.leadScore < 40).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">Lead Scoring</h1>
          <p className="text-sm text-slate-400 mt-1">Prospects ranked by engagement score — focus on hot leads first</p>
        </div>
        <button onClick={() => setShowRules(!showRules)}
          className="flex items-center gap-1.5 text-sm text-slate-500 border border-slate-200 px-3 py-1.5 rounded-xl hover:border-slate-300">
          <Info size={14} /> Scoring Rules
        </button>
      </div>

      {/* Scoring rules panel */}
      {showRules && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
          <h3 className="font-black text-[#0A1628] mb-3">How Lead Scores Are Calculated</h3>
          <div className="grid sm:grid-cols-2 gap-2">
            {SCORE_RULES.map(r => (
              <div key={r.event} className="flex items-center justify-between bg-white border border-slate-100 rounded-xl px-3 py-2">
                <span className="text-sm text-slate-600">{r.event}</span>
                <span className={`font-black text-sm ${r.points.startsWith("+") ? "text-green-600" : "text-red-500"}`}>{r.points}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tier KPIs */}
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { label: "Hot Leads", value: hot, min: 40, color: "text-red-600 bg-red-50", desc: "Score ≥ 40" },
          { label: "Warm Leads", value: warm, min: 20, color: "text-orange-500 bg-orange-50", desc: "Score 20–39" },
          { label: "Cold Leads", value: prospects.length - hot - warm, min: 0, color: "text-slate-500 bg-slate-50", desc: "Score < 20" },
        ].map(k => (
          <button key={k.label} onClick={() => setFilter(k.label.split(" ")[0].toLowerCase() as "hot" | "warm" | "cold")}
            className={`bg-white border rounded-2xl p-5 flex items-center gap-4 text-left transition-all ${filter === k.label.split(" ")[0].toLowerCase() ? "border-orange-300 shadow-md" : "border-slate-200 hover:border-slate-300"}`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${k.color}`}>
              <Flame size={18} />
            </div>
            <div>
              <p className="text-xs text-slate-400">{k.label} <span className="text-slate-300">({k.desc})</span></p>
              <p className="text-2xl font-black text-[#0A1628]">{k.value}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Filter chip */}
      {filter !== "all" && (
        <button onClick={() => setFilter("all")} className="text-xs bg-orange-50 text-orange-600 border border-orange-200 px-3 py-1 rounded-full font-semibold hover:bg-orange-100">
          Showing: {filter} leads × clear
        </button>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
        ) : filtered.length === 0 ? (
          <p className="text-center py-16 text-slate-400">No prospects in this tier</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-400 border-b border-slate-100 bg-slate-50/50">
                  <th className="text-left px-5 py-3">Company</th>
                  <th className="text-center px-5 py-3">Score</th>
                  <th className="text-center px-5 py-3">Tier</th>
                  <th className="text-center px-5 py-3">Clicks</th>
                  <th className="text-left px-5 py-3">Status</th>
                  <th className="text-left px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => {
                  const t = tier(p.leadScore);
                  return (
                    <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#0A1628]">{p.name}</p>
                        {p.city && <p className="text-xs text-slate-400">{p.city}</p>}
                      </td>
                      <td className="px-5 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {t.flame && <Flame size={12} className="text-red-500" />}
                          <span className={`font-black text-sm ${t.flame ? "text-red-600" : p.leadScore >= 20 ? "text-orange-500" : "text-slate-400"}`}>{p.leadScore}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold border ${t.color}`}>{t.label}</span>
                      </td>
                      <td className="px-5 py-3 text-center text-slate-500">{p.clicks}</td>
                      <td className="px-5 py-3">
                        <span className="text-xs text-slate-400">{p.status.replace(/_/g, " ")}</span>
                      </td>
                      <td className="px-5 py-3">
                        <Link href={`/admin/mkt/prospects/${p.id}`} className="text-xs text-orange-500 hover:underline flex items-center gap-0.5">
                          View <ExternalLink size={10} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
