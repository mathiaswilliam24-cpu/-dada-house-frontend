"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import EstimateEditor, { type EstimateData } from "@/components/technician/estimate-editor";

type JobOption = { id: string; appointmentNumber: string; name: string; address: string; service: string };

function NewEstimatePage() {
  const params = useSearchParams();
  const quick = params.get("quick") === "1";
  const appointmentId = params.get("appointmentId");
  const [initialData, setInitialData] = useState<Partial<EstimateData> | undefined>(undefined);
  const [loading, setLoading] = useState(!!appointmentId);
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [selectedJob, setSelectedJob] = useState("");
  const [loadingJob, setLoadingJob] = useState(false);

  // Load from URL param (came from job detail page)
  useEffect(() => {
    if (!appointmentId) return;
    fetch(`/api/technician/jobs/${appointmentId}`)
      .then((r) => r.json())
      .then((data) => {
        const job = data.job;
        if (job) {
          setInitialData({
            appointmentId,
            clientName: job.name ?? "",
            clientEmail: job.email ?? "",
            clientPhone: job.phone ?? "",
            clientAddress: job.address ?? "",
            clientCity: job.city ?? "",
            clientZip: job.zipCode ?? "",
            clientState: "TX",
          });
        }
      })
      .finally(() => setLoading(false));
  }, [appointmentId]);

  // Load active jobs for the selector (only when no appointmentId in URL)
  useEffect(() => {
    if (appointmentId) return;
    fetch("/api/technician/jobs")
      .then((r) => r.json())
      .then((data) => setJobs(data.jobs ?? []));
  }, [appointmentId]);

  // When technician picks a job from the selector
  async function handleJobSelect(id: string) {
    setSelectedJob(id);
    if (!id) { setInitialData(undefined); return; }
    setLoadingJob(true);
    const data = await fetch(`/api/technician/jobs/${id}`).then((r) => r.json());
    const job = data.job;
    if (job) {
      setInitialData({
        appointmentId: id,
        clientName: job.name ?? "",
        clientEmail: job.email ?? "",
        clientPhone: job.phone ?? "",
        clientAddress: job.address ?? "",
        clientCity: job.city ?? "",
        clientZip: job.zipCode ?? "",
        clientState: "TX",
      });
    }
    setLoadingJob(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Job selector — only shown when not coming from a job page */}
      {!appointmentId && jobs.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Link to a job (auto-fills client info)</p>
          <select
            value={selectedJob}
            onChange={(e) => handleJobSelect(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-800 bg-white"
          >
            <option value="">— Select a job —</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                #{j.appointmentNumber} · {j.name} · {j.service}
              </option>
            ))}
          </select>
          {loadingJob && <div className="flex items-center gap-2 text-xs text-gray-400"><Loader2 className="w-3 h-3 animate-spin" /> Loading client info…</div>}
        </div>
      )}
      <EstimateEditor mode="create" quick={quick} initialData={initialData} />
    </div>
  );
}

export default function NewEstimatePageWrapper() {
  return (
    <Suspense>
      <NewEstimatePage />
    </Suspense>
  );
}
