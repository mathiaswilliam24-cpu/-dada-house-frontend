"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Building2, Mail, Phone, Globe, MapPin, Flame, ArrowLeft,
  Loader2, Clock, MousePointer, UserCheck, DollarSign,
  CheckCircle, Star, AlertCircle, ExternalLink, Edit2, Save, X,
} from "lucide-react";
import Link from "next/link";

type Contact = { id: string; firstName?: string; lastName?: string; email?: string; phone?: string; isPrimary: boolean; emailStatus: string };
type Enrollment = { id: string; status: string; currentStep: number; startedAt: string; stoppedAt?: string; stopReason?: string; sequence: { name: string; conversionGoal: string } };
type TimelineEvent = { date: string; type: string; label: string; detail?: string; color: string };
type Company = {
  id: string; name: string; city?: string; state?: string; website?: string; companyType?: string;
  status: string; leadScore: number; totalRevenue: number; totalBookings: number;
  registeredAt?: string; createdAt: string; notes?: string; tags: string[];
  contacts: Contact[];
  enrollments: Enrollment[];
  pmCompany?: { id: string; companyName: string; accountNumber: string; createdAt: string } | null;
};

const STATUS_LABELS: Record<string, string> = {
  NEW_PROSPECT: "New Prospect", EMAIL_SENT: "Email Sent", EMAIL_DELIVERED: "Delivered",
  EMAIL_OPENED: "Opened", LINK_CLICKED: "Link Clicked", INTERESTED: "Interested",
  REGISTRATION_STARTED: "Reg. Started", REGISTERED: "Registered",
  FIRST_BOOKING: "First Booking", ACTIVE_CUSTOMER: "Active Customer",
  REPEAT_CUSTOMER: "Repeat Customer", UNSUBSCRIBED: "Unsubscribed",
  BOUNCED: "Bounced", SUPPRESSED: "Suppressed",
};
const STATUS_COLOR: Record<string, string> = {
  REGISTERED: "bg-green-100 text-green-700", ACTIVE_CUSTOMER: "bg-emerald-100 text-emerald-700",
  FIRST_BOOKING: "bg-teal-100 text-teal-700", LINK_CLICKED: "bg-orange-100 text-orange-700",
  EMAIL_OPENED: "bg-blue-100 text-blue-700", NEW_PROSPECT: "bg-slate-100 text-slate-500",
  BOUNCED: "bg-red-100 text-red-600", UNSUBSCRIBED: "bg-gray-100 text-gray-500",
};
const TIMELINE_COLOR: Record<string, string> = {
  green: "bg-green-500", orange: "bg-orange-400", blue: "bg-blue-400",
  purple: "bg-purple-400", emerald: "bg-emerald-500", slate: "bg-slate-300",
};
const ENROLLMENT_COLOR: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700", CONVERTED: "bg-emerald-100 text-emerald-700",
  STOPPED: "bg-slate-100 text-slate-500", COMPLETED: "bg-blue-100 text-blue-700",
  UNSUBSCRIBED: "bg-red-100 text-red-600",
};

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function ProspectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [company, setCompany] = useState<Company | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notes, setNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollMsg, setEnrollMsg] = useState("");

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/admin/mkt/companies/${id}`)
      .then(r => r.json())
      .then(d => {
        setCompany(d.company);
        setTimeline(d.timeline ?? []);
        setNotes(d.company?.notes ?? "");
      })
      .finally(() => setLoading(false));
  }, [id]);

  async function enrollInFollowUp() {
    setEnrolling(true); setEnrollMsg("");
    try {
      // Find the LINK_CLICKED sequence
      const seqRes = await fetch("/api/admin/mkt/sequences");
      const seqData = await seqRes.json();
      const seq = (seqData.sequences ?? []).find((s: { triggerType?: string }) => s.triggerType === "LINK_CLICKED");
      if (!seq) { setEnrollMsg("No follow-up sequence found. Set it up first."); return; }

      const res = await fetch("/api/admin/mkt/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sequenceId: seq.id, companyIds: [id] }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setEnrollMsg(d.enrolled > 0 ? "Enrolled! Emails + SMS scheduled." : "Already enrolled or skipped.");
      // Refresh
      const r = await fetch(`/api/admin/mkt/companies/${id}`);
      const data = await r.json();
      setCompany(data.company); setTimeline(data.timeline ?? []);
    } catch (e) { setEnrollMsg(e instanceof Error ? e.message : "Error"); }
    finally { setEnrolling(false); }
  }

  async function saveNotes() {
    setSavingNotes(true);
    await fetch(`/api/admin/mkt/companies/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });
    setCompany(c => c ? { ...c, notes } : c);
    setEditingNotes(false);
    setSavingNotes(false);
  }

  if (loading) return <div className="flex justify-center py-24"><Loader2 className="w-6 h-6 animate-spin text-[#F97316]" /></div>;
  if (!company) return <div className="text-center py-24 text-slate-400">Company not found.</div>;

  const primary = company.contacts.find(c => c.isPrimary) ?? company.contacts[0];

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Back */}
      <Link href="/admin/mkt/prospects" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-[#F97316]">
        <ArrowLeft size={14} /> Back to Prospects
      </Link>

      {/* Header card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#0A1628] flex items-center justify-center shrink-0">
              <Building2 size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-[#0A1628]">{company.name}</h1>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLOR[company.status] ?? "bg-slate-100 text-slate-500"}`}>
                  {STATUS_LABELS[company.status] ?? company.status}
                </span>
                {company.companyType && (
                  <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-500">{company.companyType}</span>
                )}
                {company.tags.map(t => (
                  <span key={t} className="px-2 py-0.5 rounded-full text-xs bg-orange-50 text-orange-600">{t}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl ${company.leadScore >= 40 ? "bg-red-50 border border-red-200" : company.leadScore >= 20 ? "bg-orange-50 border border-orange-200" : "bg-slate-50 border border-slate-200"}`}>
              {company.leadScore >= 40 && <Flame size={14} className="text-red-500" />}
              <span className={`font-black text-sm ${company.leadScore >= 40 ? "text-red-600" : company.leadScore >= 20 ? "text-orange-600" : "text-slate-400"}`}>
                Score: {company.leadScore}
              </span>
            </div>
            {!company.enrollments.some(e => e.status === "ACTIVE") && !company.pmCompany && (
              <button onClick={enrollInFollowUp} disabled={enrolling}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-500 text-white text-xs font-bold rounded-xl hover:bg-orange-600 disabled:opacity-60">
                {enrolling ? <Loader2 size={12} className="animate-spin" /> : <Clock size={12} />}
                Enroll in Follow-up
              </button>
            )}
            {enrollMsg && <span className="text-xs text-green-600 font-semibold">{enrollMsg}</span>}
          </div>
        </div>

        {/* Contact info grid */}
        <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: MapPin, label: "Location", value: [company.city, company.state].filter(Boolean).join(", ") || "—" },
            { icon: Globe, label: "Website", value: company.website ? company.website.replace(/^https?:\/\//, "") : "—", href: company.website },
            { icon: Mail, label: "Email", value: primary?.email ?? "No email" },
            { icon: Phone, label: "Phone", value: primary?.phone ?? "No phone" },
          ].map(item => (
            <div key={item.label} className="flex items-start gap-2.5">
              <item.icon size={15} className="text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-400">{item.label}</p>
                {item.href ? (
                  <a href={item.href} target="_blank" rel="noopener noreferrer"
                    className="text-sm font-semibold text-[#F97316] hover:underline flex items-center gap-0.5">
                    {item.value} <ExternalLink size={10} />
                  </a>
                ) : (
                  <p className="text-sm font-semibold text-[#0A1628]">{item.value}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Revenue KPIs */}
        <div className="mt-5 grid grid-cols-3 gap-3">
          {[
            { label: "Total Revenue", value: company.totalRevenue > 0 ? `$${company.totalRevenue.toLocaleString()}` : "$0", icon: DollarSign, color: "text-emerald-600 bg-emerald-50" },
            { label: "Total Bookings", value: String(company.totalBookings), icon: CheckCircle, color: "text-green-600 bg-green-50" },
            { label: "Registered", value: company.registeredAt ? fmtDate(company.registeredAt) : "Not yet", icon: UserCheck, color: "text-blue-600 bg-blue-50" },
          ].map(k => (
            <div key={k.label} className="bg-slate-50 rounded-xl p-3 flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${k.color}`}>
                <k.icon size={15} />
              </div>
              <div>
                <p className="text-xs text-slate-400">{k.label}</p>
                <p className="font-black text-sm text-[#0A1628]">{k.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* PM Portal link */}
        {company.pmCompany && (
          <div className="mt-4 bg-green-50 border border-green-200 rounded-xl p-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-green-700">✅ Registered PM Account</p>
              <p className="text-xs text-green-600">{company.pmCompany.companyName} · {company.pmCompany.accountNumber}</p>
            </div>
            <Link href={`/admin/pm/agencies`} className="text-xs font-bold text-green-700 hover:underline flex items-center gap-1">
              View <ExternalLink size={11} />
            </Link>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Timeline */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-black text-[#0A1628] mb-5">Interaction Timeline</h2>
          {timeline.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-8">No interactions recorded yet</p>
          ) : (
            <div className="space-y-3">
              {timeline.map((event, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${TIMELINE_COLOR[event.color] ?? "bg-slate-300"}`} />
                    {i < timeline.length - 1 && <div className="w-px flex-1 bg-slate-100 my-1" style={{ minHeight: 16 }} />}
                  </div>
                  <div className="flex-1 min-w-0 pb-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#0A1628]">{event.label}</p>
                      <span className="text-xs text-slate-400 shrink-0">{fmtDate(event.date)}</span>
                    </div>
                    {event.detail && <p className="text-xs text-slate-400 mt-0.5 truncate">{event.detail}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Active sequences */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="font-black text-[#0A1628] mb-3">Sequence Enrollments</h3>
            {company.enrollments.length === 0 ? (
              <p className="text-slate-400 text-sm">Not enrolled in any sequence</p>
            ) : company.enrollments.map(e => (
              <div key={e.id} className="border border-slate-100 rounded-xl p-3 mb-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#0A1628] truncate">{e.sequence.name}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ml-2 ${ENROLLMENT_COLOR[e.status] ?? "bg-slate-100 text-slate-500"}`}>
                    {e.status}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">Step {e.currentStep} · Goal: {e.sequence.conversionGoal}</p>
                {e.stopReason && <p className="text-xs text-green-600 mt-0.5">Stopped: {e.stopReason}</p>}
              </div>
            ))}
          </div>

          {/* Contacts */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="font-black text-[#0A1628] mb-3">Contacts</h3>
            {company.contacts.length === 0 ? (
              <p className="text-slate-400 text-sm">No contacts on file</p>
            ) : company.contacts.map(c => (
              <div key={c.id} className="border border-slate-100 rounded-xl p-3 mb-2">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-[#0A1628]">
                    {[c.firstName, c.lastName].filter(Boolean).join(" ") || "Unknown"}
                  </p>
                  {c.isPrimary && <span className="text-xs bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded-full font-semibold">Primary</span>}
                </div>
                {c.email && <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1"><Mail size={10} /> {c.email}</p>}
                {c.phone && <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1"><Phone size={10} /> {c.phone}</p>}
                <p className="text-xs mt-1">
                  <span className={`px-1.5 py-0.5 rounded text-xs font-semibold ${c.emailStatus === "VALID" ? "bg-green-50 text-green-700" : c.emailStatus === "BOUNCED" ? "bg-red-50 text-red-600" : c.emailStatus === "UNSUBSCRIBED" ? "bg-gray-100 text-gray-500" : "bg-slate-100 text-slate-400"}`}>
                    {c.emailStatus}
                  </span>
                </p>
              </div>
            ))}
          </div>

          {/* Notes */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-black text-[#0A1628]">Notes</h3>
              {!editingNotes ? (
                <button onClick={() => setEditingNotes(true)} className="text-slate-400 hover:text-[#F97316]"><Edit2 size={14} /></button>
              ) : (
                <div className="flex gap-1">
                  <button onClick={saveNotes} disabled={savingNotes} className="text-green-600 hover:text-green-700 p-1">
                    {savingNotes ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  </button>
                  <button onClick={() => { setEditingNotes(false); setNotes(company.notes ?? ""); }} className="text-slate-400 p-1"><X size={14} /></button>
                </div>
              )}
            </div>
            {editingNotes ? (
              <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={4}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316] resize-y" />
            ) : (
              <p className="text-sm text-slate-500 whitespace-pre-wrap">{company.notes || "No notes"}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
