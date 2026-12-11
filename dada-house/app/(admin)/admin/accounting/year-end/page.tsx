"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Lock, Send, RefreshCw, Plus, AlertCircle, CheckCircle,
  Clock, FileBarChart, ChevronRight, Download,
} from "lucide-react";
import Link from "next/link";

type ReportSummary = {
  id: string; year: number; status: string;
  totalRevenue: number; netIncome: number; netMarginPct: number;
  totalJobs: number; pctOfTarget: number;
  taxEmail: string | null; sentAt: string | null; closedAt: string | null;
  createdAt: string;
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const STATUS_BADGE: Record<string, { label: string; color: string; bg: string }> = {
  DRAFT:  { label: "Draft",  color: "text-amber-700",  bg: "bg-amber-100" },
  CLOSED: { label: "Closed", color: "text-blue-700",   bg: "bg-blue-100" },
  SENT:   { label: "Sent",   color: "text-green-700",  bg: "bg-green-100" },
};

export default function YearEndPage() {
  const currentYear = new Date().getFullYear();
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/accounting/year-end");
      if (!res.ok) throw new Error(await res.text());
      setReports(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadReports(); }, [loadReports]);

  const generate = async (year: number) => {
    setGenerating(year);
    setError(null);
    try {
      const res = await fetch("/api/admin/accounting/year-end", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to generate");
      }
      await loadReports();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setGenerating(null);
    }
  };

  // Years to show: last 3 years + current
  const yearsToShow = Array.from({ length: 4 }, (_, i) => currentYear - 3 + i).reverse();
  const reportMap = new Map(reports.map((r) => [r.year, r]));

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-1 text-sm text-gray-400 mb-1">
            <Link href="/admin/accounting" className="hover:text-orange-500">Financial Performance</Link>
            <span>/</span>
            <span className="text-gray-600">Year-End Reports</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Annual Year-End Reports</h1>
          <p className="text-sm text-gray-400 mt-1">Generate, close & send to your tax professional</p>
        </div>
        <button onClick={loadReports} className="p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
          <RefreshCw size={14} className="text-gray-500" />
        </button>
      </div>

      {error && <div className="text-red-500 flex items-center gap-2 text-sm bg-red-50 border border-red-100 rounded-lg p-3"><AlertCircle size={16} />{error}</div>}

      {/* Info banner */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-0.5">
          <FileBarChart size={14} className="text-blue-600" />
        </div>
        <div>
          <p className="text-sm font-semibold text-blue-900">How it works</p>
          <p className="text-xs text-blue-600 mt-0.5 leading-relaxed">
            Generate the report to compute all annual financials from your live data.
            Once reviewed, <strong>close</strong> the year (locks the report) then <strong>send</strong> it by email to your tax professional.
            A closed report cannot be regenerated.
          </p>
        </div>
      </div>

      {/* Year cards */}
      <div className="space-y-4">
        {yearsToShow.map((year) => {
          const report = reportMap.get(year);
          const isCurrentYear = year === currentYear;
          const badge = report ? STATUS_BADGE[report.status] : null;
          const isGenerating = generating === year;

          return (
            <div key={year} className={`bg-white rounded-xl border shadow-sm overflow-hidden ${isCurrentYear ? "border-orange-200" : "border-gray-100"}`}>
              <div className="flex items-center justify-between p-5 gap-4">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${isCurrentYear ? "bg-orange-500 text-white" : "bg-gray-100 text-gray-600"}`}>
                    {year}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900">Tax Year {year}</span>
                      {isCurrentYear && <span className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full font-medium">Current</span>}
                      {badge && <span className={`text-xs ${badge.bg} ${badge.color} px-2 py-0.5 rounded-full font-medium`}>{badge.label}</span>}
                    </div>
                    {report ? (
                      <p className="text-sm text-gray-500 mt-0.5">
                        Revenue: <span className="font-medium text-gray-700">{fmt(report.totalRevenue)}</span>
                        {" · "}Net: <span className={`font-medium ${report.netIncome >= 0 ? "text-green-600" : "text-red-500"}`}>{fmt(report.netIncome)}</span>
                        {" · "}{report.totalJobs} jobs
                      </p>
                    ) : (
                      <p className="text-sm text-gray-400 mt-0.5">Not generated yet</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!report ? (
                    <button
                      onClick={() => generate(year)}
                      disabled={isGenerating}
                      className="flex items-center gap-1.5 px-3 py-2 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600 disabled:opacity-60"
                    >
                      {isGenerating ? <RefreshCw size={13} className="animate-spin" /> : <Plus size={13} />}
                      Generate
                    </button>
                  ) : (
                    <>
                      {report.status === "DRAFT" && (
                        <button
                          onClick={() => generate(year)}
                          disabled={isGenerating}
                          className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-50 disabled:opacity-60"
                        >
                          {isGenerating ? <RefreshCw size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                          Regenerate
                        </button>
                      )}
                      <Link
                        href={`/admin/accounting/year-end/${year}`}
                        className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
                      >
                        <FileBarChart size={13} />
                        View Report
                        <ChevronRight size={13} />
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {/* Status bar */}
              {report && (
                <div className="border-t border-gray-50 px-5 py-3 bg-gray-50 flex items-center gap-6 text-xs text-gray-400">
                  <div className="flex items-center gap-1.5">
                    {report.status === "DRAFT" ? <Clock size={12} /> : <CheckCircle size={12} className="text-green-500" />}
                    Generated {new Date(report.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </div>
                  {report.closedAt && (
                    <div className="flex items-center gap-1.5">
                      <Lock size={12} className="text-blue-500" />
                      Closed {new Date(report.closedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </div>
                  )}
                  {report.sentAt && (
                    <div className="flex items-center gap-1.5">
                      <Send size={12} className="text-green-500" />
                      Sent to {report.taxEmail} · {new Date(report.sentAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </div>
                  )}
                  <div className="ml-auto">
                    <span className={`font-medium ${report.pctOfTarget >= 100 ? "text-green-600" : "text-amber-600"}`}>{report.pctOfTarget}% of target</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
