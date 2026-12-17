"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, FileText, CheckCircle2, AlertTriangle, Send } from "lucide-react";

type Report = {
  id: string; status: string; propertyCondition: string;
  workCompleted: string[]; workNotCompleted: { task: string; status: string; notes: string }[];
  issuesFound: string[]; recommendations: string[]; supervisorId: string | null;
  approvedAt: string | null; sentAt: string | null; createdAt: string;
};
type WorkOrderMeta = { workOrderNumber: string; booking: { bookingNumber: string; company: { companyName: string } } };

const CONDITION_OPTIONS = ["EXCELLENT", "GOOD", "FAIR", "POOR", "NEEDS_FOLLOWUP"];

export default function AdminWorkOrderReport() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [wo, setWo] = useState<WorkOrderMeta | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [form, setForm] = useState({ propertyCondition: "GOOD", recommendations: "", issuesFound: "", supervisorNotes: "" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [woRes, rptRes] = await Promise.all([
      fetch(`/api/admin/pm/work-orders/${id}`).then(r => r.json()),
      fetch(`/api/admin/pm/work-orders/${id}/complete`).then(r => r.json()),
    ]);
    setWo(woRes.workOrder);
    if (rptRes.report) {
      setReport(rptRes.report);
      setForm({
        propertyCondition: rptRes.report.propertyCondition ?? "GOOD",
        recommendations: (rptRes.report.recommendations as string[]).join("\n"),
        issuesFound: (rptRes.report.issuesFound as string[]).join("\n"),
        supervisorNotes: "",
      });
    }
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function generate() {
    setBusy(true);
    const res = await fetch(`/api/admin/pm/work-orders/${id}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        propertyCondition: form.propertyCondition,
        recommendations: form.recommendations.split("\n").filter(Boolean),
        issuesFound: form.issuesFound.split("\n").filter(Boolean),
        supervisorNotes: form.supervisorNotes,
      }),
    });
    const data = await res.json();
    if (data.report) {
      await load();
      router.refresh();
    }
    setBusy(false);
  }

  if (loading) return <div className="p-6 text-gray-400">Loading…</div>;

  return (
    <div className="p-6 max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/admin/pm/work-orders/${id}`} className="text-gray-400 hover:text-gray-600 p-1"><ArrowLeft size={18} /></Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <FileText size={18} className="text-blue-500" /> Completion Report
          </h1>
          <p className="text-sm text-gray-400">{wo?.workOrderNumber} · {wo?.booking.company.companyName}</p>
        </div>
        {report && (
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${report.status === "SENT" ? "bg-green-100 text-green-700" : report.status === "APPROVED" ? "bg-blue-100 text-blue-700" : "bg-yellow-100 text-yellow-700"}`}>
            {report.status.replace(/_/g, " ")}
          </span>
        )}
      </div>

      {/* Form */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <h2 className="font-bold text-gray-700">Report Details</h2>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1.5">Property Condition</label>
          <div className="flex flex-wrap gap-2">
            {CONDITION_OPTIONS.map(c => (
              <button key={c} onClick={() => setForm(f => ({ ...f, propertyCondition: c }))} className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${form.propertyCondition === c ? "bg-blue-500 text-white border-blue-500" : "border-gray-200 text-gray-500 hover:border-blue-300"}`}>
                {c.replace(/_/g, " ")}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1.5">Issues Found (one per line)</label>
          <textarea rows={3} value={form.issuesFound} onChange={e => setForm(f => ({ ...f, issuesFound: e.target.value }))} placeholder="Leaking faucet detected in master bath…" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1.5">Recommendations (one per line)</label>
          <textarea rows={3} value={form.recommendations} onChange={e => setForm(f => ({ ...f, recommendations: e.target.value }))} placeholder="Schedule deep carpet cleaning in 60 days…" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1.5">Supervisor Notes (internal)</label>
          <textarea rows={2} value={form.supervisorNotes} onChange={e => setForm(f => ({ ...f, supervisorNotes: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <button onClick={generate} disabled={busy} className="bg-blue-500 hover:bg-blue-600 text-white font-bold px-5 py-2 rounded-lg text-sm">
          {busy ? "Saving…" : report ? "Update Report" : "Generate Report"}
        </button>
      </div>

      {/* Preview if report exists */}
      {report && (
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <h2 className="font-bold text-gray-700">Report Preview</h2>
          <div>
            <p className="text-xs font-bold text-gray-400 mb-1">Work Completed</p>
            {(report.workCompleted as string[]).map((t, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-gray-700 py-0.5">
                <CheckCircle2 size={14} className="text-green-500 shrink-0" /> {t}
              </div>
            ))}
          </div>
          {(report.issuesFound as string[]).length > 0 && (
            <div>
              <p className="text-xs font-bold text-gray-400 mb-1">Issues Found</p>
              {(report.issuesFound as string[]).map((t, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-orange-600 py-0.5">
                  <AlertTriangle size={14} className="shrink-0" /> {t}
                </div>
              ))}
            </div>
          )}
          {(report.recommendations as string[]).length > 0 && (
            <div>
              <p className="text-xs font-bold text-gray-400 mb-1">Recommendations</p>
              {(report.recommendations as string[]).map((t, i) => (
                <div key={i} className="text-sm text-gray-700 py-0.5">• {t}</div>
              ))}
            </div>
          )}
          <div className="pt-2 border-t border-gray-100 flex gap-2">
            <Link href={`/admin/pm/work-orders/${id}/invoice`} className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white font-bold px-4 py-2 rounded-lg text-sm">
              Generate Invoice
            </Link>
            <button className="flex items-center gap-1.5 border border-gray-200 text-gray-600 font-bold px-4 py-2 rounded-lg text-sm hover:bg-gray-50">
              <Send size={14} /> Send to Client
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
