"use client";
import { useEffect, useState } from "react";
import { Users, Filter, Loader2, ExternalLink, RefreshCw } from "lucide-react";
import Link from "next/link";

type Segment = {
  name: string;
  description: string;
  count: number;
  filter: string;
  prospects: { id: string; name: string; city?: string; leadScore: number; status: string }[];
};

export default function SegmentsPage() {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<string | null>(null);

  function load() {
    setLoading(true);
    fetch("/api/admin/mkt/segments")
      .then(r => r.json())
      .then(d => setSegments(d.segments ?? []))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">Audience Segments</h1>
          <p className="text-sm text-slate-400 mt-1">Dynamic groups of prospects based on engagement and status</p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 text-sm text-slate-500 border border-slate-200 px-3 py-1.5 rounded-xl hover:border-slate-300">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm text-blue-700">
        <strong>Auto-computed segments</strong> — updated in real time based on lead scores, email engagement, and registration status. Use these to target your sequences and campaigns.
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {segments.map(seg => (
            <div key={seg.name} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="p-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <p className="font-bold text-[#0A1628]">{seg.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{seg.description}</p>
                  </div>
                  <div className="flex items-center gap-1 bg-orange-50 border border-orange-100 rounded-xl px-2.5 py-1 shrink-0">
                    <Users size={12} className="text-orange-500" />
                    <span className="font-black text-sm text-orange-600">{seg.count}</span>
                  </div>
                </div>
                <code className="text-xs text-slate-400 bg-slate-50 px-2 py-0.5 rounded block truncate">{seg.filter}</code>
              </div>
              <div className="border-t border-slate-100">
                <button onClick={() => setOpen(open === seg.name ? null : seg.name)}
                  className="w-full text-xs text-slate-400 hover:text-orange-500 py-2 flex items-center justify-center gap-1">
                  <Filter size={11} /> {open === seg.name ? "Hide" : "Preview"} prospects
                </button>
                {open === seg.name && (
                  <div className="border-t border-slate-100 max-h-48 overflow-y-auto">
                    {seg.prospects.length === 0 ? (
                      <p className="text-xs text-slate-300 text-center py-4">No prospects</p>
                    ) : seg.prospects.map(p => (
                      <div key={p.id} className="flex items-center justify-between px-4 py-2 border-b border-slate-50 last:border-0">
                        <div>
                          <p className="text-xs font-semibold text-[#0A1628]">{p.name}</p>
                          {p.city && <p className="text-xs text-slate-400">{p.city}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-orange-500">{p.leadScore}</span>
                          <Link href={`/admin/mkt/prospects/${p.id}`} className="text-slate-300 hover:text-orange-400">
                            <ExternalLink size={11} />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
