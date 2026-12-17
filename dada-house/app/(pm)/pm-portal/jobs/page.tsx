"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Wrench, ArrowRight, Search, CalendarPlus, ChevronDown, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  DRAFT:            "bg-slate-100 text-slate-600",
  PENDING_PAYMENT:  "bg-yellow-100 text-yellow-700",
  CONFIRMED:        "bg-blue-100 text-blue-700",
  TEAM_ASSIGNED:    "bg-indigo-100 text-indigo-700",
  TEAM_EN_ROUTE:    "bg-purple-100 text-purple-700",
  TEAM_ARRIVED:     "bg-purple-100 text-purple-700",
  ASSESSMENT:       "bg-cyan-100 text-cyan-700",
  IN_PROGRESS:      "bg-orange-100 text-orange-700",
  APPROVAL_REQUIRED:"bg-red-100 text-red-700",
  QUALITY_INSPECTION:"bg-teal-100 text-teal-700",
  FINAL_CLEANING:   "bg-sky-100 text-sky-700",
  COMPLETED:        "bg-green-100 text-green-700",
  REPORT_AVAILABLE: "bg-emerald-100 text-emerald-700",
  CANCELLED:        "bg-slate-100 text-slate-500",
  REFUNDED:         "bg-slate-100 text-slate-500",
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT:            "Draft",
  PENDING_PAYMENT:  "Pending Payment",
  CONFIRMED:        "Confirmed",
  TEAM_ASSIGNED:    "Team Assigned",
  TEAM_EN_ROUTE:    "Team En Route",
  TEAM_ARRIVED:     "Team Arrived",
  ASSESSMENT:       "Initial Assessment",
  IN_PROGRESS:      "In Progress",
  APPROVAL_REQUIRED:"⚠ Approval Required",
  QUALITY_INSPECTION:"Quality Check",
  FINAL_CLEANING:   "Final Cleaning",
  COMPLETED:        "Completed",
  REPORT_AVAILABLE: "Report Available",
  CANCELLED:        "Cancelled",
  REFUNDED:         "Refunded",
};

type Booking = {
  id: string;
  bookingNumber: string;
  status: string;
  paymentStatus: string;
  propertyAddress: string;
  propertyCity: string;
  scheduledStart?: string;
  total: number;
  createdAt: string;
};

const ALL_STATUSES = Object.keys(STATUS_LABELS);

function JobsContent() {
  const params = useSearchParams();
  const initStatus = params.get("status") ?? "";
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(initStatus);

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams();
    if (search) p.set("q", search);
    if (status) p.set("status", status);
    const res = await fetch(`/api/pm/bookings?${p}`);
    const data = await res.json();
    setBookings(data.bookings ?? []);
    setLoading(false);
  }, [search, status]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">My Jobs</h1>
          <p className="text-slate-400 text-sm">{bookings.length} booking{bookings.length !== 1 ? "s" : ""}</p>
        </div>
        <Link href="/pm-portal/book" className="inline-flex items-center gap-2 bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black px-5 py-3 rounded-xl transition-colors text-sm">
          <CalendarPlus size={15} /> Book a Service
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by address or booking number…" className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#F97316]/60 bg-white" />
        </div>
        <div className="relative">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="appearance-none pl-4 pr-9 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#F97316]/60 bg-white min-w-[180px]">
            <option value="">All Statuses</option>
            {ALL_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="px-6 py-4 animate-pulse flex gap-4">
                <div className="bg-slate-100 rounded-lg h-10 w-10 flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="bg-slate-100 rounded h-4 w-48" />
                  <div className="bg-slate-100 rounded h-3 w-32" />
                </div>
              </div>
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="py-16 text-center">
            <Wrench size={36} className="text-slate-200 mx-auto mb-3" />
            <p className="text-slate-400 text-sm font-medium">No jobs found</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {bookings.map((b) => (
              <Link key={b.id} href={`/pm-portal/jobs/${b.id}`} className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-slate-50 transition-colors group">
                <div className="min-w-0">
                  <div className="font-bold text-[#0A1628] text-sm group-hover:text-[#F97316] transition-colors truncate">
                    {b.propertyAddress}
                    {b.status === "APPROVAL_REQUIRED" && <AlertCircle size={13} className="inline ml-1.5 text-red-500" />}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    #{b.bookingNumber} · {b.propertyCity}
                    {b.scheduledStart && ` · ${new Date(b.scheduledStart).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`}
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className={cn("px-2.5 py-1 rounded-full text-xs font-bold", STATUS_STYLES[b.status] ?? "bg-slate-100 text-slate-600")}>
                    {STATUS_LABELS[b.status] ?? b.status}
                  </span>
                  <span className="text-sm font-black text-[#0A1628] hidden sm:block">${b.total.toFixed(0)}</span>
                  <ArrowRight size={14} className="text-slate-300 group-hover:text-[#F97316] transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<div className="animate-pulse space-y-4"><div className="h-8 bg-slate-100 rounded w-32" /></div>}>
      <JobsContent />
    </Suspense>
  );
}
