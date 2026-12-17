"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2, Wrench, CheckCircle2, Clock, AlertCircle, DollarSign,
  ArrowRight, Plus, CalendarPlus, TrendingUp, Package,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Stats = {
  totalProperties: number;
  upcomingJobs: number;
  activeJobs: number;
  completedJobs: number;
  pendingApprovals: number;
  totalSpent: number;
};

type Booking = {
  id: string;
  bookingNumber: string;
  status: string;
  propertyAddress: string;
  propertyCity: string;
  scheduledStart: string | null;
  total: number;
  createdAt: string;
};

type DashData = {
  company: { companyName: string; accountNumber: string; partnerLevel: string };
  stats: Stats;
  recentBookings: Booking[];
};

const STATUS_STYLES: Record<string, string> = {
  DRAFT:            "bg-slate-100 text-slate-600",
  PENDING_PAYMENT:  "bg-yellow-100 text-yellow-700",
  CONFIRMED:        "bg-blue-100 text-blue-700",
  TEAM_ASSIGNED:    "bg-indigo-100 text-indigo-700",
  TEAM_EN_ROUTE:    "bg-purple-100 text-purple-700",
  IN_PROGRESS:      "bg-orange-100 text-orange-700",
  APPROVAL_REQUIRED:"bg-red-100 text-red-700",
  COMPLETED:        "bg-green-100 text-green-700",
  CANCELLED:        "bg-slate-100 text-slate-500",
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT:            "Draft",
  PENDING_PAYMENT:  "Pending Payment",
  CONFIRMED:        "Confirmed",
  TEAM_ASSIGNED:    "Team Assigned",
  TEAM_EN_ROUTE:    "Team En Route",
  TEAM_ARRIVED:     "Team Arrived",
  ASSESSMENT:       "Assessment",
  IN_PROGRESS:      "In Progress",
  APPROVAL_REQUIRED:"Approval Required",
  QUALITY_INSPECTION:"Quality Inspection",
  FINAL_CLEANING:   "Final Cleaning",
  COMPLETED:        "Completed",
  REPORT_AVAILABLE: "Report Available",
  CANCELLED:        "Cancelled",
  REFUNDED:         "Refunded",
};

export default function PMDashboard() {
  const [data, setData] = useState<DashData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/pm/dashboard")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashSkeleton />;
  if (!data) return <div className="text-slate-500">Unable to load dashboard.</div>;

  const { company, stats, recentBookings } = data;

  const kpis = [
    { label: "Total Properties",   value: stats.totalProperties,  icon: Building2,     color: "bg-blue-50 text-blue-600",   href: "/pm-portal/properties" },
    { label: "Upcoming Jobs",      value: stats.upcomingJobs,     icon: Clock,         color: "bg-indigo-50 text-indigo-600", href: "/pm-portal/jobs" },
    { label: "Jobs In Progress",   value: stats.activeJobs,       icon: Wrench,        color: "bg-orange-50 text-orange-600", href: "/pm-portal/jobs" },
    { label: "Completed Jobs",     value: stats.completedJobs,    icon: CheckCircle2,  color: "bg-green-50 text-green-600",  href: "/pm-portal/jobs?status=COMPLETED" },
    { label: "Pending Approvals",  value: stats.pendingApprovals, icon: AlertCircle,   color: "bg-red-50 text-red-600",      href: "/pm-portal/jobs?status=APPROVAL_REQUIRED" },
    { label: "Total Spent",        value: `$${stats.totalSpent.toLocaleString("en-US", { minimumFractionDigits: 2 })}`, icon: DollarSign, color: "bg-emerald-50 text-emerald-600", href: "/pm-portal/invoices" },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">{company.companyName}</h1>
          <p className="text-slate-400 text-sm mt-0.5">Account #{company.accountNumber} · {company.partnerLevel} Partner</p>
        </div>
        <Link
          href="/pm-portal/book"
          className="inline-flex items-center gap-2 bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black px-5 py-3 rounded-xl transition-colors text-sm"
        >
          <Plus size={16} /> Book a Make-Ready
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map(({ label, value, icon: Icon, color, href }) => (
          <Link
            key={label}
            href={href}
            className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-[#F97316]/40 hover:shadow-sm transition-all group"
          >
            <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center mb-3", color)}>
              <Icon size={18} />
            </div>
            <div className="text-xl font-black text-[#0A1628] group-hover:text-[#F97316] transition-colors">{value}</div>
            <div className="text-xs text-slate-500 font-medium leading-tight mt-0.5">{label}</div>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { href: "/pm-portal/book",       icon: CalendarPlus, label: "Book a Make-Ready",      desc: "Schedule your next turnover", color: "bg-[#F97316]" },
          { href: "/pm-portal/properties/new", icon: Building2, label: "Add a Property",       desc: "Register a new rental unit",  color: "bg-[#0A1628]" },
          { href: "/pm-portal/invoices",    icon: Package,      label: "View Invoices",          desc: "Download reports & receipts", color: "bg-slate-700" },
        ].map(({ href, icon: Icon, label, desc, color }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-4 bg-white border border-slate-200 rounded-2xl p-5 hover:border-[#F97316]/40 hover:shadow-sm transition-all group"
          >
            <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0", color)}>
              <Icon size={20} className="text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-[#0A1628] text-sm group-hover:text-[#F97316] transition-colors">{label}</div>
              <div className="text-xs text-slate-400">{desc}</div>
            </div>
            <ArrowRight size={15} className="ml-auto text-slate-300 group-hover:text-[#F97316] transition-colors flex-shrink-0" />
          </Link>
        ))}
      </div>

      {/* Recent bookings */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="font-black text-[#0A1628] text-base">Recent Bookings</h2>
          <Link href="/pm-portal/jobs" className="text-[#F97316] text-sm font-semibold hover:underline flex items-center gap-1">
            View all <ArrowRight size={13} />
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <CalendarPlus size={32} className="text-slate-200 mx-auto mb-3" />
            <p className="text-slate-400 text-sm font-medium">No bookings yet</p>
            <Link href="/pm-portal/book" className="mt-3 inline-flex items-center gap-1 text-[#F97316] text-sm font-semibold hover:underline">
              Book your first make-ready <ArrowRight size={13} />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentBookings.map((b) => (
              <Link
                key={b.id}
                href={`/pm-portal/jobs/${b.id}`}
                className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-slate-50 transition-colors group"
              >
                <div className="min-w-0">
                  <div className="font-bold text-[#0A1628] text-sm group-hover:text-[#F97316] transition-colors">
                    {b.propertyAddress}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    #{b.bookingNumber} · {b.propertyCity}
                    {b.scheduledStart && ` · ${new Date(b.scheduledStart).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className={cn("px-2.5 py-1 rounded-full text-xs font-bold", STATUS_STYLES[b.status] ?? "bg-slate-100 text-slate-600")}>
                    {STATUS_LABELS[b.status] ?? b.status}
                  </span>
                  <span className="text-sm font-black text-[#0A1628]">${b.total.toFixed(0)}</span>
                  <ArrowRight size={14} className="text-slate-300 group-hover:text-[#F97316] transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Pending approvals alert */}
      {stats.pendingApprovals > 0 && (
        <Link
          href="/pm-portal/jobs?status=APPROVAL_REQUIRED"
          className="flex items-center gap-4 bg-red-50 border border-red-200 rounded-2xl px-6 py-4 hover:border-red-400 transition-colors group"
        >
          <AlertCircle size={22} className="text-red-500 flex-shrink-0" />
          <div>
            <div className="font-black text-red-700 text-sm">
              {stats.pendingApprovals} job{stats.pendingApprovals > 1 ? "s" : ""} require your approval
            </div>
            <div className="text-red-500 text-xs">Additional work was discovered on-site. Review and approve to continue.</div>
          </div>
          <ArrowRight size={15} className="ml-auto text-red-400 group-hover:text-red-600 transition-colors" />
        </Link>
      )}
    </div>
  );
}

function DashSkeleton() {
  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-pulse">
      <div className="h-10 bg-slate-200 rounded-xl w-64" />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-slate-100 rounded-2xl h-28" />
        ))}
      </div>
      <div className="bg-slate-100 rounded-2xl h-48" />
    </div>
  );
}
