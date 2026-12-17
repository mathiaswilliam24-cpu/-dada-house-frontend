"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Building2, MapPin, Package, Calendar, CheckCircle2,
  XCircle, Clock, Wrench, FileText, AlertCircle, DollarSign
} from "lucide-react";

type Booking = {
  id: string; bookingNumber: string; status: string; total: number;
  preferredDate: string | null; preferredTime: string | null;
  scheduledStart: string | null; conditionNotes: string | null;
  company: { companyName: string; email: string; phone: string | null; accountNumber: string };
  property: { address: string; city: string; state: string; zipCode: string; propertyType: string; bedrooms: number | null; bathrooms: number | null; sqft: number | null } | null;
  package: { name: string; basePrice: number; items: { description: string; category: string }[] } | null;
  addons: { service: { name: string; basePrice: number } }[];
  workOrder: { id: string; workOrderNumber: string; checkInAt: string | null; checkOutAt: string | null; tasks: { id: string; description: string; status: string; category: string }[] } | null;
  invoice: { id: string; invoiceNumber: string; status: string; total: number } | null;
  statusHistory: { status: string; changedAt: string; note: string | null }[];
};

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600", PENDING_PAYMENT: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-blue-100 text-blue-700", IN_PROGRESS: "bg-purple-100 text-purple-700",
  COMPLETED: "bg-green-100 text-green-700", CANCELLED: "bg-red-100 text-red-700",
  QUALITY_INSPECTION: "bg-cyan-100 text-cyan-700", REPORT_AVAILABLE: "bg-green-100 text-green-800",
};

export default function AdminBookingDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [scheduledStart, setScheduledStart] = useState("");
  const [confirmNotes, setConfirmNotes] = useState("");

  const load = () =>
    fetch(`/api/admin/pm/bookings/${id}`).then(r => r.json()).then(d => { setBooking(d.booking); setLoading(false); });

  useEffect(() => { load(); }, [id]);

  async function confirmBooking() {
    setConfirming(true);
    const res = await fetch(`/api/admin/pm/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "confirm", scheduledStart: scheduledStart || undefined, notes: confirmNotes }),
    });
    const data = await res.json();
    setConfirming(false);
    if (res.ok) router.push(`/admin/pm/work-orders/${data.workOrder.id}`);
  }

  async function cancelBooking() {
    if (!confirm("Cancel this booking?")) return;
    await fetch(`/api/admin/pm/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel", notes: "Cancelled by admin" }),
    });
    load();
  }

  if (loading) return <div className="p-6 text-gray-400">Loading…</div>;
  if (!booking) return <div className="p-6 text-gray-400">Booking not found.</div>;

  const statusCfg = STATUS_COLOR[booking.status] ?? "bg-slate-100 text-slate-600";
  const canConfirm = ["DRAFT", "PENDING_PAYMENT"].includes(booking.status);

  return (
    <div className="p-6 max-w-5xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/pm/bookings" className="text-gray-400 hover:text-gray-600 p-1">
          <ArrowLeft size={18} />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-800">Booking #{booking.bookingNumber}</h1>
          <p className="text-sm text-gray-400">{booking.company.companyName} · {booking.company.accountNumber}</p>
        </div>
        <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${statusCfg}`}>{booking.status.replace(/_/g, " ")}</span>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Company */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="font-semibold text-gray-700 text-sm flex items-center gap-1.5 mb-3"><Building2 size={14} className="text-orange-500" /> Agency</h2>
          <p className="font-bold text-gray-800 text-sm">{booking.company.companyName}</p>
          <p className="text-gray-500 text-xs mt-0.5">{booking.company.email}</p>
          {booking.company.phone && <p className="text-gray-400 text-xs">{booking.company.phone}</p>}
        </div>

        {/* Property */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="font-semibold text-gray-700 text-sm flex items-center gap-1.5 mb-3"><MapPin size={14} className="text-orange-500" /> Property</h2>
          {booking.property ? <>
            <p className="font-bold text-gray-800 text-sm">{booking.property.address}</p>
            <p className="text-gray-500 text-xs">{booking.property.city}, {booking.property.state} {booking.property.zipCode}</p>
            <p className="text-gray-400 text-xs mt-1">{booking.property.propertyType.replace(/_/g, " ")} · {booking.property.bedrooms}bd {booking.property.bathrooms}ba {booking.property.sqft ? `· ${booking.property.sqft} sqft` : ""}</p>
          </> : <p className="text-gray-400 text-sm">No property</p>}
        </div>

        {/* Schedule */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="font-semibold text-gray-700 text-sm flex items-center gap-1.5 mb-3"><Calendar size={14} className="text-orange-500" /> Schedule</h2>
          <p className="text-gray-600 text-sm">Preferred: <span className="font-bold">{booking.preferredDate ? new Date(booking.preferredDate).toLocaleDateString() : "—"}</span></p>
          {booking.preferredTime && <p className="text-gray-400 text-xs">{booking.preferredTime}</p>}
          {booking.scheduledStart && <p className="text-blue-600 text-xs font-bold mt-1">Scheduled: {new Date(booking.scheduledStart).toLocaleString()}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Package */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="font-semibold text-gray-700 text-sm flex items-center gap-1.5 mb-3"><Package size={14} className="text-orange-500" /> Service Package</h2>
          <p className="font-bold text-gray-800">{booking.package?.name ?? "—"}</p>
          <p className="text-orange-600 font-black text-lg">${booking.total.toFixed(2)}</p>
          {booking.package?.items.map((item, i) => (
            <p key={i} className="text-xs text-gray-400 mt-0.5">· {item.description}</p>
          ))}
          {booking.addons.length > 0 && (
            <div className="mt-2 pt-2 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-500 mb-1">Add-ons:</p>
              {booking.addons.map((a, i) => (
                <p key={i} className="text-xs text-gray-500">· {a.service.name} (+${a.service.basePrice})</p>
              ))}
            </div>
          )}
        </div>

        {/* Notes / Work Order */}
        <div className="space-y-3">
          {booking.conditionNotes && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <h2 className="font-semibold text-amber-700 text-sm mb-1">Property Condition Notes</h2>
              <p className="text-amber-700 text-sm">{booking.conditionNotes}</p>
            </div>
          )}

          {booking.workOrder ? (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <h2 className="font-semibold text-blue-700 text-sm flex items-center gap-1.5 mb-2"><Wrench size={13} /> Work Order Created</h2>
              <p className="font-mono text-blue-800 font-bold text-sm">{booking.workOrder.workOrderNumber}</p>
              <p className="text-blue-600 text-xs">{booking.workOrder.tasks.length} tasks</p>
              <Link href={`/admin/pm/work-orders/${booking.workOrder.id}`} className="mt-2 inline-block text-xs font-bold text-blue-600 hover:underline">
                Open Work Order →
              </Link>
            </div>
          ) : booking.invoice ? (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <h2 className="font-semibold text-green-700 text-sm flex items-center gap-1.5"><DollarSign size={13} /> Invoice #{booking.invoice.invoiceNumber}</h2>
              <p className="font-black text-green-700">${booking.invoice.total.toFixed(2)} · {booking.invoice.status}</p>
            </div>
          ) : null}
        </div>
      </div>

      {/* Confirm action */}
      {canConfirm && (
        <div className="bg-white border-2 border-orange-200 rounded-xl p-5 space-y-4">
          <h2 className="font-bold text-gray-800 flex items-center gap-2"><CheckCircle2 size={16} className="text-orange-500" /> Confirm Booking</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Scheduled Date & Time</label>
              <input type="datetime-local" value={scheduledStart} onChange={e => setScheduledStart(e.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Confirmation Note</label>
              <input value={confirmNotes} onChange={e => setConfirmNotes(e.target.value)} placeholder="e.g. Team assigned for 9am" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={confirmBooking} disabled={confirming} className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-bold px-5 py-2 rounded-lg text-sm transition-colors">
              <CheckCircle2 size={14} /> {confirming ? "Confirming…" : "Confirm & Create Work Order"}
            </button>
            <button onClick={cancelBooking} className="flex items-center gap-2 border border-red-200 text-red-500 hover:bg-red-50 font-bold px-4 py-2 rounded-lg text-sm transition-colors">
              <XCircle size={14} /> Cancel Booking
            </button>
          </div>
        </div>
      )}

      {/* Status history */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <h2 className="font-semibold text-gray-700 text-sm flex items-center gap-1.5 mb-3"><Clock size={14} className="text-orange-500" /> Status History</h2>
        <ol className="relative border-l border-gray-200 ml-2 space-y-3">
          {booking.statusHistory.map((h, i) => (
            <li key={i} className="ml-4">
              <div className="absolute -left-1.5 w-3 h-3 bg-orange-400 rounded-full border-2 border-white" />
              <p className="text-xs text-gray-400">{new Date(h.changedAt).toLocaleString()}</p>
              <p className="font-semibold text-gray-700 text-sm">{h.status.replace(/_/g, " ")}</p>
              {h.note && <p className="text-xs text-gray-400">{h.note}</p>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
