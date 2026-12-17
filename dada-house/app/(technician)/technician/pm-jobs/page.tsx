"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Wrench, MapPin, Calendar, ChevronRight } from "lucide-react";

type PMJob = {
  id: string; workOrderNumber: string; checkInAt: string | null; checkOutAt: string | null;
  booking: {
    preferredDate: string; property: { address: string; city: string } | null;
    package: { name: string } | null; company: { companyName: string };
    status: string;
  };
};

const STATUS_COLOR: Record<string, string> = {
  CONFIRMED: "bg-blue-100 text-blue-700",
  TEAM_ASSIGNED: "bg-purple-100 text-purple-700",
  TEAM_EN_ROUTE: "bg-yellow-100 text-yellow-700",
  IN_PROGRESS: "bg-orange-100 text-orange-700",
  QUALITY_INSPECTION: "bg-indigo-100 text-indigo-700",
  COMPLETED: "bg-green-100 text-green-700",
  REPORT_AVAILABLE: "bg-green-100 text-green-700",
};

export default function TechnicianPMJobs() {
  const [jobs, setJobs] = useState<PMJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/technician/pm-jobs").then(r => r.json()).then(d => { setJobs(d.jobs ?? []); setLoading(false); });
  }, []);

  if (loading) return <div className="p-4 text-gray-400">Loading…</div>;

  return (
    <div className="p-4 space-y-3">
      <h1 className="text-lg font-black text-gray-800 flex items-center gap-2"><Wrench size={18} className="text-orange-500" /> PM Cleaning Jobs</h1>
      {jobs.length === 0 && <p className="text-gray-400 text-sm">No PM jobs assigned to you.</p>}
      {jobs.map(job => (
        <Link key={job.id} href={`/technician/pm-jobs/${job.id}`} className="block bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="font-black text-gray-800">{job.workOrderNumber}</p>
              <p className="text-sm text-gray-500">{job.booking.company.companyName}</p>
              <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
                <MapPin size={11} /> {job.booking.property?.address ?? "No property"} · {job.booking.property?.city}
              </div>
              <div className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                <Calendar size={11} /> {new Date(job.booking.preferredDate).toLocaleDateString()}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_COLOR[job.booking.status] ?? "bg-gray-100 text-gray-500"}`}>
                {job.booking.status.replace(/_/g, " ")}
              </span>
              <ChevronRight size={16} className="text-gray-300" />
            </div>
          </div>
          {!job.checkInAt && (
            <div className="mt-2 text-xs text-orange-500 font-bold">⚡ Not checked in yet</div>
          )}
          {job.checkInAt && !job.checkOutAt && (
            <div className="mt-2 text-xs text-green-500 font-bold">✓ Checked in · In progress</div>
          )}
        </Link>
      ))}
    </div>
  );
}
