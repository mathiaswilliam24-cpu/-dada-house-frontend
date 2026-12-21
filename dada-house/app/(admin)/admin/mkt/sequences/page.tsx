"use client";
import { useEffect, useState, useCallback } from "react";
import {
  Clock, Plus, X, Loader2, AlertCircle, ChevronDown, ChevronUp,
  Play, Users2, Mail, MessageSquare, Timer,
} from "lucide-react";

type StepType = "EMAIL" | "SMS" | "WAIT";

type Step = {
  id?: string;
  stepNumber: number;
  stepType: StepType;
  subject: string;
  htmlContent: string;
  smsContent: string;
  delayDays: number;
  sendHour: number;
};

type Sequence = {
  id: string; name: string; description?: string; conversionGoal: string;
  triggerType?: string; isActive: boolean; createdAt: string;
  steps: Step[];
  _count: { enrollments: number };
};
type List = { id: string; name: string };

const STEP_TYPE_ICON: Record<StepType, React.ReactNode> = {
  EMAIL: <Mail size={13} />,
  SMS: <MessageSquare size={13} />,
  WAIT: <Timer size={13} />,
};

const STEP_TYPE_COLOR: Record<StepType, string> = {
  EMAIL: "bg-blue-100 text-blue-700",
  SMS: "bg-orange-100 text-orange-700",
  WAIT: "bg-slate-100 text-slate-500",
};

function newStep(stepNumber: number, type: StepType): Step {
  return { stepNumber, stepType: type, subject: "", htmlContent: "", smsContent: "", delayDays: stepNumber === 1 ? 0 : 3, sendHour: 9 };
}

const DEFAULT_STEPS: Step[] = [
  { stepNumber: 1, stepType: "EMAIL", delayDays: 0, sendHour: 9, smsContent: "",
    subject: "Get Your Rental Property Move-In Ready for Only $879",
    htmlContent: `Hello {{company_name}},\n\nWe help property managers in {{city}} get rental units ready between tenants — fast, professional, and at a flat rate.\n\nOur Make-Ready Package includes deep cleaning, touch-up painting, minor repairs, and an inspection-ready photo report — all for $879.\n\nNo monthly fees. No coordination. One invoice.\n\n👉 {{tracked_offer_link}}\n\nBest,\nDADA HOUSE Property Services` },
  { stepNumber: 2, stepType: "SMS", delayDays: 3, sendHour: 9, subject: "", htmlContent: "",
    smsContent: `Hi {{company_name}}, DADA HOUSE here. We help PMs in {{city}} turn over units fast — cleaning, painting, repairs in one visit for $879 flat. Book online: {{track_link}} Reply STOP to unsubscribe.` },
  { stepNumber: 3, stepType: "EMAIL", delayDays: 7, sendHour: 9, smsContent: "",
    subject: "Still Coordinating Multiple Contractors for Your Turnovers?",
    htmlContent: `Hi {{contact_first_name}},\n\nIf you're still managing multiple contractors for each rental turnover, there's a better way.\n\nDADA HOUSE handles everything in one visit — cleaning, painting, repairs, and documentation — for a flat $879.\n\nSee how it works: {{tracked_offer_link}}\n\nTalk soon,\nDADA HOUSE` },
  { stepNumber: 4, stepType: "SMS", delayDays: 12, sendHour: 10, subject: "", htmlContent: "",
    smsContent: `{{company_name}}, just following up! Ready to get your next unit move-in ready? DADA HOUSE — $879 flat, one visit. {{track_link}} Reply STOP to opt out.` },
  { stepNumber: 5, stepType: "EMAIL", delayDays: 21, sendHour: 9, smsContent: "",
    subject: "Last Chance — Your Free DADA HOUSE Account",
    htmlContent: `Hello {{company_name}},\n\nThis is our last message in this series.\n\nIf you manage rental properties in {{city}} and need a reliable partner for turnovers, we'd love to work with you.\n\nCreate your free professional account: {{registration_link}}\n\nNo fees. No commitment.\n\nThank you for your time,\nDADA HOUSE Property Services` },
];

export default function SequencesPage() {
  const [sequences, setSequences] = useState<Sequence[]>([]);
  const [lists, setLists] = useState<List[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [seedingFollowUp, setSeedingFollowUp] = useState(false);
  const [seedMsg, setSeedMsg] = useState("");

  const [enrollSeqId, setEnrollSeqId] = useState<string | null>(null);
  const [enrollListId, setEnrollListId] = useState("");
  const [enrolling, setEnrolling] = useState(false);
  const [enrollResult, setEnrollResult] = useState<{ enrolled: number; skipped: number } | null>(null);

  const [form, setForm] = useState({
    name: "Make-Ready Acquisition Sequence",
    description: "Multichannel drip — email + SMS until registration",
    conversionGoal: "REGISTER",
    restDaysBefore: 90,
    steps: DEFAULT_STEPS,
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

  async function seedFollowUp() {
    setSeedingFollowUp(true); setSeedMsg("");
    const hasExisting = sequences.some(s => s.triggerType === "LINK_CLICKED");
    const url = hasExisting
      ? "/api/admin/mkt/sequences/seed-link-clicked?update=1"
      : "/api/admin/mkt/sequences/seed-link-clicked";
    try {
      const res = await fetch(url, { method: "POST" });
      const d = await res.json();
      setSeedMsg(d.message === "Already exists" ? "Already up to date." : hasExisting ? "Sequence updated!" : "Follow-up sequence created!");
      await load();
    } catch { setSeedMsg("Error."); }
    finally { setSeedingFollowUp(false); }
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

  function updateStep(i: number, k: keyof Step, v: string | number | StepType) {
    setForm(f => ({ ...f, steps: f.steps.map((s, idx) => idx === i ? { ...s, [k]: v } : s) }));
  }

  function addStep(type: StepType) {
    setForm(f => {
      const next = f.steps.length + 1;
      return { ...f, steps: [...f.steps, newStep(next, type)] };
    });
  }

  function removeStep(i: number) {
    setForm(f => ({
      ...f,
      steps: f.steps.filter((_, idx) => idx !== i).map((s, idx) => ({ ...s, stepNumber: idx + 1 })),
    }));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">Automated Sequences</h1>
          <p className="text-slate-400 text-sm mt-0.5">Email + SMS drip — stops automatically when prospect registers</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={seedFollowUp} disabled={seedingFollowUp}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-700 disabled:opacity-60">
            {seedingFollowUp ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
            {sequences.some(s => s.triggerType === "LINK_CLICKED") ? "Update Follow-up" : "Setup Auto Follow-up"}
          </button>
          {seedMsg && <span className="text-xs text-green-600 font-semibold">{seedMsg}</span>}
          <button onClick={() => setShowNew(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F97316] text-white text-sm font-black rounded-xl hover:bg-orange-600">
            <Plus size={16} /> New Sequence
          </button>
        </div>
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
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-black text-[#0A1628]">{seq.name}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${seq.isActive ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>
                  {seq.isActive ? "Active" : "Inactive"}
                </span>
                <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">Goal: {seq.conversionGoal}</span>
                {seq.triggerType === "LINK_CLICKED" && (
                  <span className="text-xs bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full">Auto: Link Click</span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {seq.steps.length} steps ({seq.steps.filter(s => s.stepType === "SMS").length} SMS · {seq.steps.filter(s => s.stepType === "EMAIL").length} Email)
                · {seq._count.enrollments} enrolled
              </p>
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
            <div className="border-t border-slate-100 p-5 bg-slate-50 space-y-2">
              {seq.steps.map(step => (
                <div key={step.stepNumber} className="bg-white rounded-xl border border-slate-100 p-4 flex items-start gap-3">
                  <span className="w-7 h-7 rounded-full bg-[#F97316] text-white text-xs font-black flex items-center justify-center shrink-0">
                    {step.stepNumber}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${STEP_TYPE_COLOR[step.stepType as StepType ?? "EMAIL"]}`}>
                        {STEP_TYPE_ICON[step.stepType as StepType ?? "EMAIL"]}
                        {step.stepType ?? "EMAIL"}
                      </span>
                      <p className="font-semibold text-sm text-[#0A1628] truncate">
                        {step.stepType === "SMS" ? (step.smsContent?.slice(0, 60) + "…") : step.subject || `Day ${step.delayDays}`}
                      </p>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">Day {step.delayDays} · {step.sendHour}:00</p>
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
                <p className="text-sm text-slate-500">⏭ {enrollResult.skipped} skipped (already enrolled or converted)</p>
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
                  <p>• Emails and SMS are scheduled, NOT sent immediately</p>
                  <p>• Companies already registered are automatically skipped</p>
                  <p>• The hourly cron sends pending steps</p>
                  <p>• Sequence stops when prospect registers</p>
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

              <div className="flex items-center justify-between">
                <h3 className="font-black text-[#0A1628]">Steps ({form.steps.length})</h3>
                <div className="flex gap-2">
                  <button onClick={() => addStep("EMAIL")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100">
                    <Mail size={13} /> + Email
                  </button>
                  <button onClick={() => addStep("SMS")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-orange-700 bg-orange-50 rounded-lg hover:bg-orange-100">
                    <MessageSquare size={13} /> + SMS
                  </button>
                  <button onClick={() => addStep("WAIT")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200">
                    <Timer size={13} /> + Wait
                  </button>
                </div>
              </div>

              {form.steps.map((step, i) => (
                <div key={i} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-[#F97316] text-white text-xs font-black flex items-center justify-center shrink-0">
                      {step.stepNumber}
                    </span>
                    <div className="flex gap-2 flex-1 flex-wrap">
                      <select value={step.stepType} onChange={e => updateStep(i, "stepType", e.target.value as StepType)}
                        className="border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold focus:outline-none focus:border-[#F97316]">
                        <option value="EMAIL">📧 Email</option>
                        <option value="SMS">💬 SMS</option>
                        <option value="WAIT">⏱ Wait only</option>
                      </select>
                      <div className="flex gap-2">
                        <div>
                          <label className="text-xs text-slate-400 mb-0.5 block">Day</label>
                          <input type="number" min={0} value={step.delayDays}
                            onChange={e => updateStep(i, "delayDays", parseInt(e.target.value) || 0)}
                            className="w-16 border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:border-[#F97316]" />
                        </div>
                        {step.stepType !== "WAIT" && (
                          <div>
                            <label className="text-xs text-slate-400 mb-0.5 block">Hour</label>
                            <input type="number" min={0} max={23} value={step.sendHour}
                              onChange={e => updateStep(i, "sendHour", parseInt(e.target.value) || 9)}
                              className="w-16 border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:border-[#F97316]" />
                          </div>
                        )}
                      </div>
                    </div>
                    <button onClick={() => removeStep(i)} className="p-1.5 text-slate-300 hover:text-red-400 hover:bg-red-50 rounded-lg">
                      <X size={14} />
                    </button>
                  </div>

                  {step.stepType === "EMAIL" && (
                    <>
                      <div>
                        <label className="text-xs text-slate-400 mb-1 block">Subject</label>
                        <input value={step.subject} onChange={e => updateStep(i, "subject", e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]" />
                      </div>
                      <div>
                        <label className="text-xs text-slate-400 mb-1 block">Email Body — variables: {"{{"} company_name {"}}"} {"{{"} city {"}}"} {"{{"} tracked_offer_link {"}}"}</label>
                        <textarea value={step.htmlContent} onChange={e => updateStep(i, "htmlContent", e.target.value)} rows={5}
                          className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-[#F97316] resize-y" />
                      </div>
                    </>
                  )}

                  {step.stepType === "SMS" && (
                    <div>
                      <label className="text-xs text-slate-400 mb-1 block">SMS Body (160 chars = 1 segment) — variables: {"{{"} company_name {"}}"} {"{{"} city {"}}"} {"{{"} track_link {"}}"}</label>
                      <textarea value={step.smsContent} onChange={e => updateStep(i, "smsContent", e.target.value)} rows={3}
                        className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-[#F97316] resize-y" />
                      <p className="text-xs text-slate-400 mt-1">{step.smsContent.length} chars · {Math.ceil((step.smsContent.length || 1) / 160)} segment(s)</p>
                    </div>
                  )}

                  {step.stepType === "WAIT" && (
                    <p className="text-xs text-slate-400">Pause for {step.delayDays} day(s) before the next step.</p>
                  )}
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
