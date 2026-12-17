"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowLeft, MapPin, Package, Calendar, CheckCircle, AlertCircle,
  FileText, DollarSign, Wrench,
} from "lucide-react";

type Booking = {
  id: string;
  bookingNumber: string;
  status: string;
  preferredDate: string | null;
  preferredTime: string | null;
  total: number;
  conditionNotes: string | null;
  property: { address: string; city: string; state: string; type: string } | null;
  package: { name: string; description: string | null } | null;
  workOrder: {
    id: string;
    checkInAt: string | null;
    checkOutAt: string | null;
    tasks: { id: string; description: string; status: string }[];
    additionalWork: { id: string; description: string; price: number; status: string }[];
  } | null;
  invoice: { id: string; invoiceNumber: string; status: string; total: number } | null;
  statusHistory: { status: string; changedAt: string; note: string | null }[];
};

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  DRAFT: { label: "Draft", color: "bg-slate-100 text-slate-600" },
  PENDING_PAYMENT: { label: "Pending Payment", color: "bg-amber-100 text-amber-700" },
  PAYMENT_FAILED: { label: "Payment Failed", color: "bg-red-100 text-red-700" },
  CONFIRMED: { label: "Confirmed", color: "bg-blue-100 text-blue-700" },
  TEAM_ASSIGNED: { label: "Team Assigned", color: "bg-blue-100 text-blue-700" },
  TEAM_EN_ROUTE: { label: "Team En Route", color: "bg-indigo-100 text-indigo-700" },
  TEAM_ARRIVED: { label: "Team Arrived", color: "bg-violet-100 text-violet-700" },
  ASSESSMENT: { label: "Assessment", color: "bg-purple-100 text-purple-700" },
  IN_PROGRESS: { label: "In Progress", color: "bg-purple-100 text-purple-700" },
  APPROVAL_REQUIRED: { label: "Approval Required", color: "bg-orange-100 text-orange-700" },
  QUALITY_INSPECTION: { label: "Quality Inspection", color: "bg-cyan-100 text-cyan-700" },
  FINAL_CLEANING: { label: "Final Cleaning", color: "bg-teal-100 text-teal-700" },
  COMPLETED: { label: "Completed", color: "bg-green-100 text-green-700" },
  REPORT_AVAILABLE: { label: "Report Available", color: "bg-green-100 text-green-800" },
  CANCELLED: { label: "Cancelled", color: "bg-red-100 text-red-700" },
};

function JobDetailInner() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const justBooked = searchParams.get("booked") === "1";
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/pm/bookings/${id}`)
      .then((r) => r.json())
      .then((d) => { setBooking(d.booking); setLoading(false); });
  }, [id]);

  async function handleApprove(requestId: string) {
    setApproving(requestId);
    await fetch(`/api/pm/additional-work/${requestId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "APPROVED" }),
    });
    const d = await fetch(`/api/pm/bookings/${id}`).then((r) => r.json());
    setBooking(d.booking);
    setApproving(null);
  }

  if (loading) return (
    <div className="space-y-4 animate-pulse">
      {[1, 2, 3].map((i) => <div key={i} className="h-32 bg-slate-100 rounded-2xl" />)}
    </div>
  );

  if (!booking) return (
    <div className="text-center py-16">
      <AlertCircle size={40} className="mx-auto text-slate-300 mb-3" />
      <p className="text-slate-500">Job not found.</p>
      <Link href="/pm-portal/jobs" className="text-[#F97316] text-sm font-bold mt-2 inline-block">← Back to Jobs</Link>
    </div>
  );

  const statusCfg = STATUS_CONFIG[booking.status] ?? { label: booking.status, color: "bg-slate-100 text-slate-600" };
  const additionalWork = booking.workOrder?.additionalWork ?? [];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {justBooked && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-center gap-3">
          <CheckCircle size={18} className="text-green-500 shrink-0" />
          <p className="text-green-700 text-sm font-medium">Booking submitted! Our team will confirm your appointment shortly.</p>
        </div>
      )}

      <div className="flex items-center gap-3">
        <Link href="/pm-portal/jobs" className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-500">
          <ArrowLeft size={18} />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-black text-[#0A1628]">Job #{booking.bookingNumber}</h1>
          {booking.property && (
            <p className="text-slate-400 text-xs flex items-center gap-1 mt-0.5">
              <MapPin size={11} /> {booking.property.address}, {booking.property.city}
            </p>
          )}
        </div>
        <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${statusCfg.color}`}>{statusCfg.label}</span>
      </div>

      {booking.status === "APPROVAL_REQUIRED" && (
        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertCircle size={18} className="text-orange-500 mt-0.5 shrink-0" />
          <p className="text-orange-700 text-sm font-medium">Additional work has been requested. Please review and approve below.</p>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <h2 className="font-black text-[#0A1628] text-sm flex items-center gap-2"><Package size={15} className="text-[#F97316]" /> Service</h2>
          <p className="font-bold text-slate-800">{booking.package?.name ?? "—"}</p>
          {booking.package?.description && <p className="text-slate-400 text-xs">{booking.package.description}</p>}
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <h2 className="font-black text-[#0A1628] text-sm flex items-center gap-2"><Calendar size={15} className="text-[#F97316]" /> Schedule</h2>
          <p className="font-bold text-slate-800">
            {booking.preferredDate ? new Date(booking.preferredDate).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : "Not scheduled"}
          </p>
          {booking.preferredTime && <p className="text-slate-400 text-xs">{booking.preferredTime}</p>}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="font-black text-[#0A1628] text-sm flex items-center gap-2 mb-3"><DollarSign size={15} className="text-[#F97316]" /> Payment</h2>
        <div className="flex gap-6">
          <div>
            <p className="text-slate-400 text-xs">Total</p>
            <p className="font-black text-lg text-[#0A1628]">${booking.total.toFixed(2)}</p>
          </div>
          {booking.invoice && (
            <div>
              <p className="text-slate-400 text-xs">Invoice #{booking.invoice.invoiceNumber}</p>
              <p className="font-bold text-slate-700">${booking.invoice.total.toFixed(2)}</p>
              <span className={`text-xs font-bold ${booking.invoice.status === "PAID" ? "text-green-600" : "text-amber-600"}`}>{booking.invoice.status}</span>
            </div>
          )}
        </div>
      </div>

      {booking.workOrder && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="font-black text-[#0A1628] text-sm flex items-center gap-2 mb-4"><Wrench size={15} className="text-[#F97316]" /> Work Order</h2>
          {booking.workOrder.checkInAt && (
            <p className="text-xs text-slate-400 mb-3">
              Check-in: {new Date(booking.workOrder.checkInAt).toLocaleString()}
              {booking.workOrder.checkOutAt && ` · Check-out: ${new Date(booking.workOrder.checkOutAt).toLocaleString()}`}
            </p>
          )}
          <ul className="space-y-2">
            {booking.workOrder.tasks.map((task) => (
              <li key={task.id} className="flex items-center gap-2 text-sm">
                <CheckCircle size={14} className={task.status === "DONE" ? "text-green-500" : "text-slate-300"} />
                <span className={task.status === "DONE" ? "text-slate-700" : "text-slate-400"}>{task.description}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {additionalWork.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="font-black text-[#0A1628] text-sm flex items-center gap-2 mb-4"><AlertCircle size={15} className="text-orange-500" /> Additional Work Requests</h2>
          <ul className="space-y-3">
            {additionalWork.map((req) => (
              <li key={req.id} className="flex items-start justify-between gap-4 p-3 bg-slate-50 rounded-xl">
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-800">{req.description}</p>
                  <p className="text-xs text-slate-400 mt-0.5">Cost: ${req.price.toFixed(2)}</p>
                </div>
                {req.status === "PENDING" ? (
                  <button
                    onClick={() => handleApprove(req.id)}
                    disabled={approving === req.id}
                    className="text-xs font-bold bg-[#F97316] hover:bg-[#ea6a0a] text-white px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {approving === req.id ? "…" : "Approve"}
                  </button>
                ) : (
                  <span className={`text-xs font-bold ${req.status === "APPROVED" ? "text-green-600" : "text-red-500"}`}>{req.status}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="font-black text-[#0A1628] text-sm flex items-center gap-2 mb-4"><FileText size={15} className="text-[#F97316]" /> Status History</h2>
        <ol className="relative border-l border-slate-200 ml-2 space-y-4">
          {booking.statusHistory.map((h, i) => {
            const cfg = STATUS_CONFIG[h.status] ?? { label: h.status, color: "" };
            return (
              <li key={i} className="ml-4">
                <div className="absolute -left-1.5 w-3 h-3 bg-[#F97316] rounded-full border-2 border-white" />
                <p className="text-xs text-slate-400">{new Date(h.changedAt).toLocaleString()}</p>
                <p className="font-bold text-slate-700 text-sm">{cfg.label}</p>
                {h.note && <p className="text-xs text-slate-400">{h.note}</p>}
              </li>
            );
          })}
        </ol>
      </div>

      {booking.conditionNotes && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
          <h2 className="font-bold text-slate-600 text-xs mb-1">Property Notes</h2>
          <p className="text-slate-700 text-sm">{booking.conditionNotes}</p>
        </div>
      )}
    </div>
  );
}

export default function JobDetailPage() {
  return (
    <Suspense fallback={<div className="animate-pulse space-y-4">{[1,2,3].map(i=><div key={i} className="h-32 bg-slate-100 rounded-2xl"/>)}</div>}>
      <JobDetailInner />
    </Suspense>
  );
}
