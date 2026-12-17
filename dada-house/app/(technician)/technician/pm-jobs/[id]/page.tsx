"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Circle, AlertTriangle, MinusCircle, Camera, ChevronDown, ChevronRight, LogIn, LogOut } from "lucide-react";
import { UploadButton } from "@/lib/uploadthing-components";

type Task = { id: string; category: string; description: string; status: string; notes: string | null };
type Photo = { id: string; url: string; category: string; room: string | null };
type Job = {
  id: string; workOrderNumber: string; checkInAt: string | null; checkOutAt: string | null;
  tasks: Task[]; photos: Photo[];
  booking: {
    preferredDate: string; status: string;
    property: { address: string; city: string } | null;
    package: { name: string } | null;
    company: { companyName: string };
  };
};

const TASK_ICON: Record<string, React.ReactNode> = {
  COMPLETED: <CheckCircle2 size={18} className="text-green-500" />,
  IN_PROGRESS: <Circle size={18} className="text-blue-400" />,
  NOT_APPLICABLE: <MinusCircle size={18} className="text-gray-300" />,
  ISSUE_DETECTED: <AlertTriangle size={18} className="text-red-500" />,
  PENDING: <Circle size={18} className="text-gray-300" />,
};

export default function TechnicianPMJobDetail() {
  const { id } = useParams<{ id: string }>();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [taskNotes, setTaskNotes] = useState<Record<string, string>>({});
  const [photoCategory, setPhotoCategory] = useState("BEFORE");

  const load = useCallback(() =>
    fetch(`/api/technician/pm-jobs/${id}`).then(r => r.json()).then(d => { setJob(d.job); setLoading(false); }),
    [id]);

  useEffect(() => { load(); }, [load]);

  async function checkinout(act: "checkin" | "checkout") {
    setBusy(act);
    await fetch(`/api/admin/pm/work-orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: act }),
    });
    await load();
    setBusy(null);
  }

  async function updateTask(taskId: string, status: string) {
    setBusy(taskId);
    await fetch(`/api/admin/pm/work-orders/${id}/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, notes: taskNotes[taskId] || undefined }),
    });
    await load();
    setBusy(null);
  }

  if (loading) return <div className="p-4 text-gray-400">Loading…</div>;
  if (!job) return <div className="p-4 text-gray-400">Job not found.</div>;

  const categories = [...new Set(job.tasks.map(t => t.category))];
  const done = job.tasks.filter(t => t.status === "COMPLETED").length;
  const total = job.tasks.filter(t => t.status !== "NOT_APPLICABLE").length;

  return (
    <div className="p-4 space-y-4 pb-20">
      <div className="flex items-center gap-2">
        <Link href="/technician/pm-jobs" className="text-gray-400 p-1"><ArrowLeft size={18} /></Link>
        <div className="flex-1">
          <p className="font-black text-gray-800">{job.workOrderNumber}</p>
          <p className="text-xs text-gray-400">{job.booking.company.companyName} · {job.booking.property?.address}</p>
        </div>
      </div>

      {/* Check in / out */}
      <div className="flex gap-2">
        {!job.checkInAt && (
          <button onClick={() => checkinout("checkin")} disabled={busy === "checkin"} className="flex-1 flex items-center justify-center gap-2 bg-green-500 text-white font-black py-3 rounded-xl text-sm">
            <LogIn size={16} /> {busy === "checkin" ? "…" : "Check In"}
          </button>
        )}
        {job.checkInAt && !job.checkOutAt && (
          <button onClick={() => checkinout("checkout")} disabled={busy === "checkout"} className="flex-1 flex items-center justify-center gap-2 bg-orange-500 text-white font-black py-3 rounded-xl text-sm">
            <LogOut size={16} /> {busy === "checkout" ? "…" : "Check Out"}
          </button>
        )}
        {job.checkOutAt && (
          <div className="flex-1 bg-gray-100 rounded-xl py-3 text-center text-sm font-bold text-gray-500">Job Complete ✓</div>
        )}
      </div>

      {/* Progress */}
      <div className="bg-white border border-gray-200 rounded-xl p-3">
        <div className="flex justify-between text-sm font-bold mb-1.5">
          <span className="text-gray-700">Tasks</span>
          <span className="text-orange-500">{done}/{total}</span>
        </div>
        <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full bg-orange-500 rounded-full transition-all" style={{ width: total > 0 ? `${Math.round((done / total) * 100)}%` : "0%" }} />
        </div>
      </div>

      {/* Task checklist */}
      <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
        {categories.map(cat => (
          <div key={cat}>
            <div className="px-4 py-2 bg-gray-50 text-xs font-bold text-gray-500 uppercase">{cat}</div>
            {job.tasks.filter(t => t.category === cat).map(task => (
              <div key={task.id} className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <button onClick={() => setExpanded(expanded === task.id ? null : task.id)} className="shrink-0">
                    {TASK_ICON[task.status]}
                  </button>
                  <span className={`flex-1 text-sm ${task.status === "COMPLETED" ? "line-through text-gray-400" : task.status === "NOT_APPLICABLE" ? "text-gray-300" : "text-gray-700"}`}>{task.description}</span>
                  <button onClick={() => setExpanded(expanded === task.id ? null : task.id)} className="text-gray-400">
                    {expanded === task.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                </div>
                {expanded === task.id && (
                  <div className="mt-2 ml-9 space-y-2">
                    <textarea rows={2} value={taskNotes[task.id] ?? task.notes ?? ""} onChange={e => setTaskNotes(n => ({ ...n, [task.id]: e.target.value }))} placeholder="Notes…" className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2" />
                    <div className="flex flex-wrap gap-1.5">
                      {["PENDING", "IN_PROGRESS", "COMPLETED", "NOT_APPLICABLE", "ISSUE_DETECTED"].map(s => (
                        <button key={s} onClick={() => updateTask(task.id, s)} disabled={busy === task.id} className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${task.status === s ? "bg-orange-500 text-white border-orange-500" : "border-gray-200 text-gray-500"}`}>
                          {s.replace(/_/g, " ")}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Photo upload */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
        <p className="font-bold text-sm flex items-center gap-1.5"><Camera size={14} className="text-orange-500" /> Photos</p>
        <div className="flex gap-1.5 flex-wrap">
          {["BEFORE", "AFTER", "DURING", "ISSUE"].map(c => (
            <button key={c} onClick={() => setPhotoCategory(c)} className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${photoCategory === c ? "bg-orange-500 text-white border-orange-500" : "border-gray-200 text-gray-500"}`}>{c}</button>
          ))}
        </div>
        <UploadButton
          endpoint="pmWorkOrderPhotos"
          onClientUploadComplete={async (res) => {
            for (const file of res) {
              await fetch(`/api/admin/pm/work-orders/${id}/photos`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ url: file.url, category: photoCategory }),
              });
            }
            await load();
          }}
        />
        {job.photos.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {job.photos.map(p => (
              <div key={p.id} className="relative">
                <img src={p.url} alt={p.category} className="w-full h-20 object-cover rounded-lg" />
                <span className="absolute bottom-1 left-1 text-[9px] font-bold bg-black/50 text-white px-1 py-0.5 rounded">{p.category}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
