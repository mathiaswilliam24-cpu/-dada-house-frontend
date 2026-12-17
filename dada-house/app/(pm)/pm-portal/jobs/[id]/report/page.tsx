"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, FileText, CheckCircle2, AlertTriangle, Download } from "lucide-react";

type Report = {
  status: string; propertyCondition: string;
  workCompleted: string[]; workNotCompleted: { task: string; status: string }[];
  issuesFound: string[]; recommendations: string[]; sentAt: string | null; createdAt: string;
  pdfUrl?: string | null;
};

export default function PMJobReport() {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`/api/pm/bookings/${id}/report`).then(r => r.json()).then(d => {
      if (d.report) setReport(d.report);
      else setNotFound(true);
      setLoading(false);
    });
  }, [id]);

  if (loading) return <div className="p-6 text-gray-400">Loading…</div>;
  if (notFound) return (
    <div className="p-6 max-w-xl">
      <Link href={`/pm-portal/jobs/${id}`} className="text-gray-400 hover:text-gray-600 flex items-center gap-1 mb-4"><ArrowLeft size={16} /> Back to Job</Link>
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 text-center">
        <FileText size={32} className="text-blue-300 mx-auto mb-2" />
        <p className="font-bold text-blue-700">Report not ready yet</p>
        <p className="text-sm text-blue-500 mt-1">The completion report will be available once the team finishes the job and our supervisor reviews the work.</p>
      </div>
    </div>
  );

  return (
    <div className="p-6 max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/pm-portal/jobs/${id}`} className="text-gray-400 hover:text-gray-600 p-1"><ArrowLeft size={18} /></Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2"><FileText size={18} className="text-blue-500" /> Completion Report</h1>
          {report?.sentAt && <p className="text-sm text-gray-400">Sent {new Date(report.sentAt).toLocaleDateString()}</p>}
        </div>
        {report?.pdfUrl && (
          <a href={report.pdfUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 border border-gray-200 text-gray-600 font-bold px-3 py-1.5 rounded-lg text-sm hover:bg-gray-50">
            <Download size={14} /> PDF
          </a>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white border border-gray-200 rounded-xl p-3">
          <p className="text-xs text-gray-400">Property Condition</p>
          <p className="font-bold text-gray-800">{report?.propertyCondition?.replace(/_/g, " ")}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3">
          <p className="text-xs text-gray-400">Status</p>
          <p className="font-bold text-blue-600">{report?.status?.replace(/_/g, " ")}</p>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div>
          <p className="text-xs font-bold text-gray-500 mb-2">Work Completed ({report?.workCompleted.length} tasks)</p>
          {report?.workCompleted.map((t, i) => (
            <div key={i} className="flex items-center gap-2 text-sm text-gray-700 py-0.5">
              <CheckCircle2 size={14} className="text-green-500 shrink-0" /> {t}
            </div>
          ))}
        </div>
        {(report?.issuesFound ?? []).length > 0 && (
          <div>
            <p className="text-xs font-bold text-gray-500 mb-2">Issues Found</p>
            {report?.issuesFound.map((t, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-orange-600 py-0.5">
                <AlertTriangle size={14} className="shrink-0" /> {t}
              </div>
            ))}
          </div>
        )}
        {(report?.recommendations ?? []).length > 0 && (
          <div>
            <p className="text-xs font-bold text-gray-500 mb-2">Recommendations</p>
            {report?.recommendations.map((t, i) => (
              <div key={i} className="text-sm text-gray-700 py-0.5">• {t}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
