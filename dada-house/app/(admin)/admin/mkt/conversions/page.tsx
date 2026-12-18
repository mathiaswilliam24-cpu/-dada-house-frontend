"use client";
import { useEffect, useState } from "react";
import { CheckCircle, TrendingUp, Loader2, ExternalLink } from "lucide-react";
import Link from "next/link";

type Conversion = {
  id: string;
  convertedAt: string;
  goal: string;
  goalValue?: number;
  pmRegisteredAt?: string;
  company: { id: string; name: string; city?: string };
  sequence?: { id: string; name: string } | null;
  campaign?: { id: string; name: string } | null;
};

const GOAL_LABEL: Record<string, string> = {
  REGISTER: "PM Registration",
  FIRST_BOOKING: "First Booking",
  DEMO_CALL: "Demo Call",
  CONTRACT_SIGNED: "Contract Signed",
};

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function ConversionsPage() {
  const [conversions, setConversions] = useState<Conversion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/admin/mkt/conversions")
      .then(r => r.json())
      .then(d => setConversions(d.conversions ?? []))
      .finally(() => setLoading(false));
  }, []);

  const byGoal: Record<string, number> = {};
  for (const c of conversions) {
    byGoal[c.goal] = (byGoal[c.goal] ?? 0) + 1;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0A1628]">Conversion Tracking</h1>
        <p className="text-sm text-slate-400 mt-1">When a prospect completes a marketing goal (registration, booking, etc.)</p>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:col-span-1 flex items-center gap-3">
          <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center">
            <CheckCircle size={16} className="text-emerald-600" />
          </div>
          <div>
            <p className="text-xs text-slate-400">Total Conversions</p>
            <p className="text-2xl font-black text-[#0A1628]">{conversions.length}</p>
          </div>
        </div>
        {Object.entries(byGoal).map(([goal, count]) => (
          <div key={goal} className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center">
              <TrendingUp size={16} className="text-blue-500" />
            </div>
            <div>
              <p className="text-xs text-slate-400">{GOAL_LABEL[goal] ?? goal}</p>
              <p className="text-2xl font-black text-[#0A1628]">{count}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
        ) : conversions.length === 0 ? (
          <div className="text-center py-16">
            <CheckCircle size={32} className="mx-auto text-slate-200 mb-3" />
            <p className="text-slate-400 font-bold">No conversions yet</p>
            <p className="text-xs text-slate-300 mt-1">Conversions are recorded automatically when a prospect registers as a PM agency</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-400 border-b border-slate-100 bg-slate-50/50">
                  <th className="text-left px-5 py-3">Company</th>
                  <th className="text-left px-5 py-3">Goal</th>
                  <th className="text-left px-5 py-3">Source</th>
                  <th className="text-left px-5 py-3">Date</th>
                  <th className="text-right px-5 py-3">Value</th>
                </tr>
              </thead>
              <tbody>
                {conversions.map(c => (
                  <tr key={c.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                    <td className="px-5 py-3">
                      <Link href={`/admin/mkt/prospects/${c.company.id}`} className="font-semibold text-[#0A1628] hover:text-[#F97316] flex items-center gap-1">
                        {c.company.name} <ExternalLink size={10} className="opacity-40" />
                      </Link>
                      {c.company.city && <p className="text-xs text-slate-400">{c.company.city}</p>}
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-semibold">
                        {GOAL_LABEL[c.goal] ?? c.goal}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {c.sequence && <span className="text-xs text-blue-600">Sequence: {c.sequence.name}</span>}
                      {c.campaign && <span className="text-xs text-orange-600">Campaign: {c.campaign.name}</span>}
                      {!c.sequence && !c.campaign && <span className="text-xs text-slate-400">Direct</span>}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-400">{fmtDate(c.convertedAt)}</td>
                    <td className="px-5 py-3 text-right font-bold text-emerald-600">
                      {c.goalValue ? `$${c.goalValue.toLocaleString()}` : "—"}
                    </td>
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
