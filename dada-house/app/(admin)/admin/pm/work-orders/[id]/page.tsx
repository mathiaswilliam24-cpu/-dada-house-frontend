"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, CheckCircle2, Circle, AlertTriangle, MinusCircle,
  LogIn, LogOut, Wrench, FileText, DollarSign, Camera, ChevronDown, ChevronRight, Trash2
} from "lucide-react";
import { UploadButton } from "@/lib/uploadthing-components";

type Task = { id: string; category: string; description: string; status: string; notes: string | null };
type Photo = { id: string; url: string; category: string; room: string | null; description: string | null };
type WorkOrder = {
  id: string; workOrderNumber: string; checkInAt: string | null; checkOutAt: string | null;
  startedAt: string | null; completedAt: string | null; supervisorNotes: string | null;
  laborCost: number | null; materialCost: number | null; travelCost: number | null; otherCost: number | null;
  photos: Photo[];
  tasks: Task[];
  booking: {
    id: string; bookingNumber: string; status: string; total: number;
    company: { companyName: string; email: string };
    property: { address: string; city: string } | null;
    package: { name: string } | null;
  };
  completionReport: { id: string; status: string } | null;
};

const TASK_STATUS_OPTIONS = ["PENDING", "IN_PROGRESS", "COMPLETED", "NOT_APPLICABLE", "ISSUE_DETECTED"] as const;

const TASK_ICON: Record<string, React.ReactNode> = {
  COMPLETED: <CheckCircle2 size={18} className="text-green-500" />,
  IN_PROGRESS: <Circle size={18} className="text-blue-400" />,
  NOT_APPLICABLE: <MinusCircle size={18} className="text-gray-300" />,
  ISSUE_DETECTED: <AlertTriangle size={18} className="text-red-500" />,
  PENDING: <Circle size={18} className="text-gray-300" />,
};

export default function AdminWorkOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [wo, setWo] = useState<WorkOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [expandedTask, setExpandedTask] = useState<string | null>(null);
  const [taskNotes, setTaskNotes] = useState<Record<string, string>>({});
  const [costs, setCosts] = useState({ laborCost: "", materialCost: "", travelCost: "", otherCost: "", supervisorNotes: "" });
  const [photoCategory, setPhotoCategory] = useState("BEFORE");
  const [photoRoom, setPhotoRoom] = useState("");

  const load = useCallback(() =>
    fetch(`/api/admin/pm/work-orders/${id}`).then(r => r.json()).then(d => { setWo(d.workOrder); setLoading(false); }),
    [id]);

  useEffect(() => { load(); }, [load]);

  async function action(act: string, extra?: object) {
    setBusy(act);
    await fetch(`/api/admin/pm/work-orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: act, ...extra }),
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

  async function saveCosts() {
    setBusy("costs");
    await fetch(`/api/admin/pm/work-orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_costs",
        laborCost: costs.laborCost ? parseFloat(costs.laborCost) : undefined,
        materialCost: costs.materialCost ? parseFloat(costs.materialCost) : undefined,
        travelCost: costs.travelCost ? parseFloat(costs.travelCost) : undefined,
        otherCost: costs.otherCost ? parseFloat(costs.otherCost) : undefined,
        supervisorNotes: costs.supervisorNotes || undefined,
      }),
    });
    await load();
    setBusy(null);
  }

  if (loading) return <div className="p-6 text-gray-400">Loading…</div>;
  if (!wo) return <div className="p-6 text-gray-400">Work order not found.</div>;

  const categories = [...new Set(wo.tasks.map(t => t.category))];
  const completedCount = wo.tasks.filter(t => t.status === "COMPLETED").length;
  const totalCount = wo.tasks.filter(t => t.status !== "NOT_APPLICABLE").length;
  const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="p-6 max-w-5xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/pm/work-orders" className="text-gray-400 hover:text-gray-600 p-1"><ArrowLeft size={18} /></Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Wrench size={18} className="text-orange-500" /> {wo.workOrderNumber}
          </h1>
          <p className="text-sm text-gray-400">{wo.booking.company.companyName} · Booking #{wo.booking.bookingNumber}</p>
        </div>
        <div className="flex gap-2">
          {!wo.checkInAt && (
            <button onClick={() => action("checkin")} disabled={busy === "checkin"} className="flex items-center gap-1.5 bg-green-500 hover:bg-green-600 text-white font-bold px-4 py-2 rounded-lg text-sm disabled:opacity-50">
              <LogIn size={14} /> {busy === "checkin" ? "…" : "Check In"}
            </button>
          )}
          {wo.checkInAt && !wo.checkOutAt && (
            <button onClick={() => action("checkout")} disabled={busy === "checkout"} className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white font-bold px-4 py-2 rounded-lg text-sm disabled:opacity-50">
              <LogOut size={14} /> {busy === "checkout" ? "…" : "Check Out"}
            </button>
          )}
          {wo.checkOutAt && !wo.completionReport && (
            <Link href={`/admin/pm/work-orders/${id}/report`} className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white font-bold px-4 py-2 rounded-lg text-sm">
              <FileText size={14} /> Generate Report
            </Link>
          )}
          {wo.completionReport && (
            <Link href={`/admin/pm/work-orders/${id}/report`} className="flex items-center gap-1.5 bg-green-500 hover:bg-green-600 text-white font-bold px-4 py-2 rounded-lg text-sm">
              <FileText size={14} /> View Report
            </Link>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Property", value: wo.booking.property?.address ?? "—", sub: wo.booking.property?.city },
          { label: "Package", value: wo.booking.package?.name ?? "—", sub: `$${wo.booking.total.toFixed(2)}` },
          { label: "Check-in", value: wo.checkInAt ? new Date(wo.checkInAt).toLocaleTimeString() : "Not yet", sub: wo.checkInAt ? new Date(wo.checkInAt).toLocaleDateString() : "" },
          { label: "Check-out", value: wo.checkOutAt ? new Date(wo.checkOutAt).toLocaleTimeString() : "Not yet", sub: wo.checkOutAt ? new Date(wo.checkOutAt).toLocaleDateString() : "" },
        ].map((s, i) => (
          <div key={i} className="bg-white border border-gray-200 rounded-xl p-3">
            <p className="text-xs text-gray-400">{s.label}</p>
            <p className="font-bold text-gray-800 text-sm truncate">{s.value}</p>
            {s.sub && <p className="text-xs text-gray-400 truncate">{s.sub}</p>}
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-bold text-gray-700">Task Progress</span>
          <span className="text-sm font-black text-orange-500">{completedCount}/{totalCount} tasks · {progress}%</span>
        </div>
        <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full bg-orange-500 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Task checklist by category */}
      <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
        <div className="px-4 py-3 font-bold text-gray-700 text-sm">Task Checklist</div>
        {categories.map(cat => (
          <div key={cat}>
            <div className="px-4 py-2 bg-gray-50 text-xs font-bold text-gray-500 uppercase tracking-wide">{cat}</div>
            {wo.tasks.filter(t => t.category === cat).map(task => (
              <div key={task.id} className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <button onClick={() => setExpandedTask(expandedTask === task.id ? null : task.id)} className="shrink-0">
                    {TASK_ICON[task.status] ?? TASK_ICON["PENDING"]}
                  </button>
                  <span className={`flex-1 text-sm ${task.status === "COMPLETED" ? "line-through text-gray-400" : task.status === "NOT_APPLICABLE" ? "text-gray-300" : "text-gray-700"}`}>
                    {task.description}
                  </span>
                  <button onClick={() => setExpandedTask(expandedTask === task.id ? null : task.id)} className="text-gray-400">
                    {expandedTask === task.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                </div>
                {expandedTask === task.id && (
                  <div className="mt-2 ml-9 space-y-2">
                    <textarea
                      rows={2}
                      value={taskNotes[task.id] ?? task.notes ?? ""}
                      onChange={e => setTaskNotes(n => ({ ...n, [task.id]: e.target.value }))}
                      placeholder="Add notes…"
                      className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {TASK_STATUS_OPTIONS.map(s => (
                        <button
                          key={s}
                          onClick={() => updateTask(task.id, s)}
                          disabled={busy === task.id}
                          className={`text-xs font-bold px-2.5 py-1 rounded-lg border transition-colors ${task.status === s ? "bg-orange-500 text-white border-orange-500" : "border-gray-200 text-gray-500 hover:border-orange-300"}`}
                        >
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

      {/* Internal costs */}
      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h2 className="font-bold text-gray-700 text-sm flex items-center gap-1.5 mb-4"><DollarSign size={14} className="text-orange-500" /> Internal Costs (not shown to PM company)</h2>
        <div className="grid grid-cols-4 gap-3 mb-3">
          {[
            { key: "laborCost", label: "Labor", placeholder: wo.laborCost?.toString() ?? "0" },
            { key: "materialCost", label: "Materials", placeholder: wo.materialCost?.toString() ?? "0" },
            { key: "travelCost", label: "Travel", placeholder: wo.travelCost?.toString() ?? "0" },
            { key: "otherCost", label: "Other", placeholder: wo.otherCost?.toString() ?? "0" },
          ].map(f => (
            <div key={f.key}>
              <label className="block text-xs text-gray-400 mb-1">{f.label}</label>
              <input
                type="number"
                placeholder={f.placeholder}
                value={costs[f.key as keyof typeof costs]}
                onChange={e => setCosts(c => ({ ...c, [f.key]: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>
        <textarea
          rows={2}
          placeholder="Supervisor notes…"
          value={costs.supervisorNotes || wo.supervisorNotes || ""}
          onChange={e => setCosts(c => ({ ...c, supervisorNotes: e.target.value }))}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-3"
        />
        <button onClick={saveCosts} disabled={busy === "costs"} className="bg-gray-800 hover:bg-gray-700 text-white font-bold px-4 py-2 rounded-lg text-sm">
          {busy === "costs" ? "Saving…" : "Save Costs"}
        </button>
      </div>

      {/* Photo upload */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <h2 className="font-bold text-gray-700 text-sm flex items-center gap-1.5"><Camera size={14} className="text-orange-500" /> Photos</h2>
        <div className="flex gap-2 flex-wrap">
          {["BEFORE", "AFTER", "DURING", "ISSUE", "ADDITIONAL"].map(c => (
            <button key={c} onClick={() => setPhotoCategory(c)} className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${photoCategory === c ? "bg-orange-500 text-white border-orange-500" : "border-gray-200 text-gray-500 hover:border-orange-300"}`}>{c}</button>
          ))}
          <input value={photoRoom} onChange={e => setPhotoRoom(e.target.value)} placeholder="Room (optional)" className="flex-1 min-w-32 text-xs border border-gray-200 rounded-lg px-3 py-1" />
        </div>
        <UploadButton
          endpoint="pmWorkOrderPhotos"
          onClientUploadComplete={async (res) => {
            for (const file of res) {
              await fetch(`/api/admin/pm/work-orders/${id}/photos`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ url: file.url, category: photoCategory, room: photoRoom || undefined }),
              });
            }
            await load();
          }}
        />
        {wo.photos && wo.photos.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {wo.photos.map(photo => (
              <div key={photo.id} className="relative group">
                <img src={photo.url} alt={photo.category} className="w-full h-24 object-cover rounded-lg" />
                <span className="absolute top-1 left-1 text-[10px] font-bold bg-black/50 text-white px-1.5 py-0.5 rounded">{photo.category}</span>
                <button
                  onClick={async () => {
                    await fetch(`/api/admin/pm/work-orders/${id}/photos`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ photoId: photo.id }) });
                    await load();
                  }}
                  className="absolute top-1 right-1 hidden group-hover:flex bg-red-500 text-white rounded p-0.5"
                >
                  <Trash2 size={10} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
