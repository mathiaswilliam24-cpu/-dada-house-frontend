"use client";
import { useEffect, useState, useCallback } from "react";
import {
  Clock, Plus, X, Loader2, AlertCircle, ChevronDown, ChevronUp,
  Play, Trash2, GripVertical, Users2,
} from "lucide-react";

type Step = { id?: string; stepNumber: number; subject: string; htmlContent: string; delayDays: number; sendHour: number };
type Sequence = {
  id: string; name: string; description?: string; conversionGoal: string;
  isActive: boolean; createdAt: string;
  steps: Step[];
  _count: { enrollments: number };
};
type List = { id: string; name: string };

const DEFAULT_SEQUENCE_STEPS: Step[] = [
  { stepNumber: 1, delayDays: 0,  sendHour: 9,  subject: "Get Your Rental Property Move-In Ready for Only $879", htmlContent: `Hello {{company_name}},\n\nWe help property managers in {{city}} get rental units ready between tenants — fast, professional, and at a flat rate.\n\nOur Make-Ready Package includes deep cleaning, touch-up painting, minor repairs, and an inspection-ready photo report — all for $879.\n\nNo monthly fees. No coordination. One invoice.\n\n👉 {{tracked_offer_link}}\n\nBest,\nDADA HOUSE Property Services` },
  { stepNumber: 2, delayDays: 5,  sendHour: 9,  subject: "Still Coordinating Multiple Contractors for Your Turnovers?", htmlContent: `Hi {{contact_first_name}},\n\nI wanted to follow up on our previous message.\n\nIf you're still managing multiple contractors for each rental turnover, there's a better way.\n\nDADA HOUSE handles everything in one visit — cleaning, painting, repairs, and documentation — for a flat $879.\n\nSee how it works: {{tracked_offer_link}}\n\nTalk soon,\nDADA HOUSE` },
  { stepNumber: 3, delayDays: 12, sendHour: 10, subject: "Before & After: Your Rental, Move-In Ready in 24 Hours", htmlContent: `Hello {{company_name}},\n\nProperty managers across North Carolina trust DADA HOUSE to transform vacant units between tenants.\n\n✅ Deep cleaning — every room, every surface\n✅ Touch-up painting — up to 2 gallons included\n✅ Minor repairs — drywall, doors, cabinets\n✅ Photo report — inspection-ready documentation\n\nAll for $879 flat. Book online anytime.\n\n{{tracked_offer_link}}\n\nDADA HOUSE` },
  { stepNumber: 4, delayDays: 21, sendHour: 9,  subject: "Manage All Your Properties in One Dashboard", htmlContent: `Hi {{contact_first_name}},\n\nBeyond our Make-Ready Package, DADA HOUSE offers a free Property Management Portal where you can:\n\n• Book services online for each of your properties\n• Track jobs in real time\n• Access completion reports and photos\n• Pay invoices online\n\nCreate your free account: {{registration_link}}\n\nSee you there,\nDADA HOUSE` },
  { stepNumber: 5, delayDays: 35, sendHour: 9,  subject: "Last Chance — Your Free DADA HOUSE Account", htmlContent: `Hello {{company_name}},\n\nThis is our last message in this series.\n\nIf you manage rental properties in {{city}} and need a reliable partner for turnovers, we'd love to work with you.\n\nCreate your free professional account and book your first Make-Ready for $879:\n\n{{registration_link}}\n\nNo fees. No commitment.\n\nThank you for your time,\nDADA HOUSE Property Services` },
];

export default function SequencesPage() {
  const [sequences, setSequences] = useState<Sequence[]>([]);
  const [lists, setLists] = useState<List[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  // Enroll modal
  const [enrollSeqId, setEnrollSeqId] = useState<string | null>(null);
  const [enrollListId, setEnrollListId] = useState("");
  const [enrolling, setEnrolling] = useState(false);
  const [enrollResult, setEnrollResult] = useState<{ enrolled: number; skipped: number } | null>(null);

  const [form, setForm] = useState({
    name: "Make-Ready Acquisition Sequence",
    description: "5-email drip for property management prospects",
    conversionGoal: "REGISTER",
    restDaysBefore: 90,
    steps: DEFAULT_SEQUENCE_STEPS,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sr, lr] = await Promise.all([
        fetch("/api/admin/mkt/sequences"),
        fetch("/api/admin/mkt/lists"),
      ]);
      const sd = await sr.json(); setSequences(sd.sequences ?? []);
      const ld = await lr.json(); setLists(ld.lists ?? []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function save() {
    setSaving(true); setErr("");
    try {
      const res = await fetch("/api/admin/mkt/sequences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setShowNew(false);
      await load();
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); }
    finally { setSaving(false); }
  }

  async function doEnroll() {
    if (!enrollSeqId || !enrollListId) return;
    setEnrolling(true); setEnrollResult(null);
    try {
      const res = await fetch("/api/admin/mkt/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sequenceId: enrollSeqId, listId: enrollListId }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setEnrollResult({ enrolled: d.enrolled, skipped: d.skipped });
      await load();
    } finally { setEnrolling(false); }
  }

  function updateStep(i: number, k: keyof Step, v: string | number) {
    setForm(f => ({ ...f, steps: f.steps.map((s, idx) => idx === i ? { ...s, [k]: v } : s) }));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">Automated Sequences</h1>
          <p className="text-slate-400 text-sm mt-0.5">Multi-email drip campaigns — stop automatically on conversion</p>
        </div>
        <button onClick={() => setShowNew(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F97316] text-white text-sm font-black rounded-xl hover:bg-orange-600">
          <Plus size={16} /> New Sequence
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
      ) : sequences.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center">
          <Clock className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="font-bold text-slate-500 mb-1">No sequences yet</p>
          <p className="text-sm text-slate-400">Create a drip campaign to automatically follow up with prospects</p>
        </div>
      ) : sequences.map(seq => (
        <div key={seq.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-black text-[#0A1628]">{seq.name}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${seq.isActive ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>
                  {seq.isActive ? "Active" : "Inactive"}
                </span>
                <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">Goal: {seq.conversionGoal}</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{seq.steps.length} emails · {seq._count.enrollments} enrolled</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => { setEnrollSeqId(seq.id); setEnrollResult(null); setEnrollListId(""); }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-green-700 bg-green-50 rounded-lg hover:bg-green-100">
                <Users2 size={13} /> Enroll
              </button>
              <button onClick={() => setExpanded(expanded === seq.id ? null : seq.id)}
                className="p-2 text-slate-400 hover:bg-slate-50 rounded-lg">
                {expanded === seq.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            </div>
          </div>
          {expanded === seq.id && (
            <div className="border-t border-slate-100 p-5 bg-slate-50 space-y-3">
              {seq.steps.map(step => (
                <div key={step.stepNumber} className="bg-white rounded-xl border border-slate-100 p-4">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-[#F97316] text-white text-xs font-black flex items-center justify-center shrink-0">
                      {step.stepNumber}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#0A1628] truncate">{step.subject}</p>
                      <p className="text-xs text-slate-400">Day {step.delayDays} · {step.sendHour}:00</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}

      {/* Enroll modal */}
      {enrollSeqId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-black text-[#0A1628]">Enroll Companies</h2>
              <button onClick={() => { setEnrollSeqId(null); setEnrollResult(null); }} className="p-2 hover:bg-slate-100 rounded-lg">
                <X size={18} className="text-slate-400" />
              </button>
            </div>
            {enrollResult ? (
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-2">
                <p className="font-black text-green-800">Enrollment Complete</p>
                <p className="text-sm text-green-700">✅ {enrollResult.enrolled} companies enrolled</p>
                <p className="text-sm text-slate-500">⏭ {enrollResult.skipped} skipped (already enrolled, suppressed, or already converted)</p>
                <button onClick={() => setEnrollSeqId(null)} className="mt-2 px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-bold">Done</button>
              </div>
            ) : (
              <>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Select Contact List</label>
                  <select value={enrollListId} onChange={e => setEnrollListId(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]">
                    <option value="">— Select a list —</option>
                    {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </div>
                <div className="bg-orange-50 border border-orange-100 rounded-xl p-3 text-xs text-orange-700 space-y-1">
                  <p className="font-bold">What happens:</p>
                  <p>• Emails are scheduled but NOT sent immediately</p>
                  <p>• Companies already registered are automatically skipped</p>
                  <p>• Suppressed contacts are skipped</p>
                  <p>• Emails are sent by the hourly cron job</p>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setEnrollSeqId(null)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50">
                    Cancel
                  </button>
                  <button onClick={doEnroll} disabled={enrolling || !enrollListId}
                    className="flex-1 py-2.5 bg-[#F97316] text-white rounded-xl text-sm font-black hover:bg-orange-600 disabled:opacity-50 flex items-center justify-center gap-2">
                    {enrolling ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
                    Enroll Companies
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* New sequence modal */}
      {showNew && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 shrink-0">
              <h2 className="text-lg font-black text-[#0A1628]">New Automated Sequence</h2>
              <button onClick={() => setShowNew(false)} className="p-2 hover:bg-slate-100 rounded-lg"><X size={18} className="text-slate-400" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Sequence Name *</label>
                  <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Conversion Goal</label>
                  <select value={form.conversionGoal} onChange={e => setForm(f => ({ ...f, conversionGoal: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]">
                    <option value="REGISTER">Account Registration</option>
                    <option value="BOOK">First Booking</option>
                    <option value="PAY">Payment</option>
                    <option value="NONE">No specific goal</option>
                  </select>
                </div>
              </div>

              <h3 className="font-black text-[#0A1628]">Email Steps</h3>
              {form.steps.map((step, i) => (
                <div key={i} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-[#F97316] text-white text-xs font-black flex items-center justify-center shrink-0">
                      {step.stepNumber}
                    </span>
                    <div className="flex gap-3 flex-1">
                      <div className="w-24">
                        <label className="text-xs text-slate-400 mb-1 block">Day</label>
                        <input type="number" min={0} value={step.delayDays}
                          onChange={e => updateStep(i, "delayDays", parseInt(e.target.value) || 0)}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
                      </div>
                      <div className="w-24">
                        <label className="text-xs text-slate-400 mb-1 block">Hour (0–23)</label>
                        <input type="number" min={0} max={23} value={step.sendHour}
                          onChange={e => updateStep(i, "sendHour", parseInt(e.target.value) || 9)}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 mb-1 block">Subject</label>
                    <input value={step.subject} onChange={e => updateStep(i, "subject", e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 mb-1 block">Email Body</label>
                    <textarea value={step.htmlContent} onChange={e => updateStep(i, "htmlContent", e.target.value)} rows={5}
                      className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-[#F97316] resize-y" />
                  </div>
                </div>
              ))}
            </div>

            {err && (
              <div className="px-6 pb-2">
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
                  <AlertCircle size={14} /> {err}
                </div>
              </div>
            )}

            <div className="p-6 border-t border-slate-100 flex gap-3 shrink-0">
              <button onClick={() => setShowNew(false)} className="px-5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50">
                Cancel
              </button>
              <button onClick={save} disabled={saving || !form.name}
                className="flex-1 py-2.5 bg-[#F97316] text-white rounded-xl text-sm font-black hover:bg-orange-600 disabled:opacity-50 flex items-center justify-center gap-2">
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Clock size={15} />}
                Create Sequence
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
