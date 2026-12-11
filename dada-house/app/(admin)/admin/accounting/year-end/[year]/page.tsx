"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Lock, Send, AlertCircle, CheckCircle, Printer,
  TrendingUp, TrendingDown, ChevronLeft,
} from "lucide-react";
import Link from "next/link";
import { use } from "react";

type YearEndReport = {
  id: string; year: number; status: string;
  totalRevenue: number; invoiceRevenue: number; fieldRevenue: number;
  revenueByMethod: Record<string, number>;
  materialCosts: number; grossProfit: number; grossMarginPct: number;
  totalPayroll: number; totalOverhead: number; processingFees: number; totalOpex: number;
  netIncome: number; netMarginPct: number;
  totalJobs: number; totalInvoices: number; avgRevenuePerJob: number;
  annualTarget: number; pctOfTarget: number;
  monthlyBreakdown: Array<{ month: number; monthLabel: string; revenue: number; materialCosts: number; grossProfit: number; netProfit: number; jobs: number }>;
  expensesByCategory: Array<{ category: string; amount: number }>;
  payrollByEmployee: Array<{ name: string; gross: number; tax: number; net: number }>;
  taxEmail: string | null; sentAt: string | null; closedAt: string | null; createdAt: string;
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const catLabels: Record<string, string> = {
  RENT: "Rent / Mortgage", INSURANCE: "Insurance", UTILITIES: "Utilities",
  VEHICLE: "Vehicle", EQUIPMENT: "Equipment", SOFTWARE: "Software & Subscriptions",
  MARKETING: "Marketing", SUPPLIES: "Supplies", FUEL: "Fuel", TOOLS: "Tools", OTHER: "Other",
};
const methodLabels: Record<string, string> = {
  CREDIT_CARD: "Credit / Debit Card", CASH: "Cash", CHECK: "Check",
  ZELLE: "Zelle / Venmo", FINANCING: "Financing", UNKNOWN: "Other",
};

function LineItem({ label, value, indent = false, bold = false, top = false, negative = false, note }: {
  label: string; value: number; indent?: boolean; bold?: boolean; top?: boolean; negative?: boolean; note?: string;
}) {
  return (
    <div className={`flex justify-between py-2 ${top ? "border-t border-gray-200 mt-1" : ""} ${indent ? "pl-6" : ""}`}>
      <span className={`text-sm ${bold ? "font-semibold text-gray-900" : "text-gray-500"}`}>
        {label} {note && <span className="text-xs text-gray-400 italic font-normal">({note})</span>}
      </span>
      <span className={`text-sm tabular-nums font-medium ${bold ? "font-bold" : ""} ${negative || value < 0 ? "text-red-500" : "text-gray-900"}`}>
        {negative || value < 0 ? `-${fmt(Math.abs(value))}` : fmt(value)}
      </span>
    </div>
  );
}

export default function YearEndReportPage({ params }: { params: Promise<{ year: string }> }) {
  const { year } = use(params);
  const [report, setReport] = useState<YearEndReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [taxEmail, setTaxEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [closing, setClosing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/accounting/year-end/${year}`);
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setReport(data);
      if (data.taxEmail) setTaxEmail(data.taxEmail);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => { load(); }, [load]);

  const handleClose = async () => {
    if (!confirm(`Lock Tax Year ${year}? This cannot be undone.`)) return;
    setClosing(true);
    await fetch(`/api/admin/accounting/year-end/${year}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "CLOSED" }),
    });
    await load();
    setClosing(false);
  };

  const handleSend = async () => {
    if (!taxEmail) return;
    setSending(true);
    try {
      const res = await fetch(`/api/admin/accounting/year-end/${year}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taxEmail }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setSendSuccess(true);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Send failed");
    } finally {
      setSending(false);
    }
  };

  if (loading) return <div className="flex justify-center py-24"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" /></div>;
  if (error) return <div className="text-red-500 flex items-center gap-2 p-6"><AlertCircle size={16} />{error}</div>;
  if (!report) return null;

  const r = report;
  const statusColor = { DRAFT: "text-amber-600 bg-amber-50", CLOSED: "text-blue-600 bg-blue-50", SENT: "text-green-600 bg-green-50" }[r.status] ?? "";

  return (
    <div className="max-w-3xl mx-auto space-y-6 print:space-y-4">
      {/* Header — hidden on print */}
      <div className="flex items-center justify-between flex-wrap gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <Link href="/admin/accounting/year-end" className="p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
            <ChevronLeft size={16} className="text-gray-500" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-gray-900">Tax Year {r.year}</h1>
              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${statusColor}`}>{r.status}</span>
            </div>
            <p className="text-xs text-gray-400">Generated {new Date(r.createdAt).toLocaleDateString("en-US", { dateStyle: "long" })}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-50">
            <Printer size={14} />Print / PDF
          </button>
          {r.status === "DRAFT" && (
            <button onClick={handleClose} disabled={closing} className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-60">
              <Lock size={14} />{closing ? "Closing…" : "Close Year"}
            </button>
          )}
        </div>
      </div>

      {/* Print header */}
      <div className="hidden print:block border-b-2 border-gray-900 pb-4 mb-4">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-black">DADA HOUSE</h1>
            <p className="text-sm text-gray-500">Annual Financial Report — Tax Year {r.year}</p>
          </div>
          <div className="text-right text-sm text-gray-500">
            <p>Generated: {new Date(r.createdAt).toLocaleDateString("en-US", { dateStyle: "long" })}</p>
            {r.closedAt && <p>Closed: {new Date(r.closedAt).toLocaleDateString("en-US", { dateStyle: "long" })}</p>}
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Revenue", value: fmt(r.totalRevenue), color: "text-gray-900" },
          { label: "Gross Profit", value: `${fmt(r.grossProfit)} (${r.grossMarginPct}%)`, color: "text-gray-900" },
          { label: "Net Income", value: fmt(r.netIncome), color: r.netIncome >= 0 ? "text-green-600" : "text-red-500" },
          { label: "Jobs Done", value: r.totalJobs.toLocaleString(), color: "text-gray-900" },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 print:border print:shadow-none">
            <p className="text-xs text-gray-400">{label}</p>
            <p className={`font-bold text-sm mt-0.5 ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Income Statement */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden print:shadow-none print:border print:break-inside-avoid">
        <div className="bg-[#0A1628] px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-white text-base">Income Statement</h2>
            <p className="text-xs text-white/50">January 1 – December 31, {r.year}</p>
          </div>
          {r.netIncome >= 0 ? <TrendingUp className="text-green-400" size={20} /> : <TrendingDown className="text-red-400" size={20} />}
        </div>
        <div className="px-5 py-2 divide-y divide-gray-50">
          {/* Revenue */}
          <div className="pb-2">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider pt-3 pb-1">Revenue</p>
            <LineItem label="Invoice Payments" value={r.invoiceRevenue} indent />
            <LineItem label="Field Payments" value={r.fieldRevenue} indent />
            {Object.entries(r.revenueByMethod).length > 0 && (
              <div className="pl-8 mt-1 mb-1 space-y-0.5">
                <p className="text-[11px] text-gray-300 font-semibold uppercase tracking-wider">By payment method</p>
                {Object.entries(r.revenueByMethod).map(([m, v]) => (
                  <div key={m} className="flex justify-between text-xs text-gray-400">
                    <span className="pl-2">{methodLabels[m] ?? m}</span>
                    <span className="tabular-nums">{fmt(v)}</span>
                  </div>
                ))}
              </div>
            )}
            <LineItem label="Total Revenue" value={r.totalRevenue} bold top />
          </div>
          {/* COGS */}
          <div className="pb-2">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider pt-3 pb-1">Cost of Goods Sold</p>
            <LineItem label="Parts & Materials" value={r.materialCosts} indent negative />
            <LineItem label="Gross Profit" value={r.grossProfit} bold top />
            <p className="text-xs text-gray-400 text-right pb-1">Gross margin: {r.grossMarginPct}%</p>
          </div>
          {/* OpEx */}
          <div className="pb-2">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider pt-3 pb-1">Operating Expenses</p>
            <LineItem label="Payroll (gross)" value={r.totalPayroll} indent negative />
            <LineItem label="Fixed Overhead" value={r.totalOverhead} indent negative />
            <LineItem label="Payment Processing Fees" value={r.processingFees} indent negative />
            <LineItem label="Total OpEx" value={r.totalOpex} bold top negative />
          </div>
          {/* Net */}
          <div className="py-3">
            <div className="flex justify-between items-center">
              <span className="font-black text-base text-gray-900">NET INCOME</span>
              <span className={`font-black text-lg tabular-nums ${r.netIncome >= 0 ? "text-green-600" : "text-red-500"}`}>{fmt(r.netIncome)}</span>
            </div>
            <p className="text-xs text-gray-400 text-right mt-0.5">Net margin: {r.netMarginPct}%</p>
          </div>
        </div>
      </div>

      {/* Monthly Breakdown */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden print:shadow-none print:border print:break-inside-avoid">
        <div className="px-5 py-4 border-b border-gray-50">
          <h2 className="font-semibold text-gray-800">Monthly Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-400 uppercase tracking-wider">
              <tr>
                {["Month", "Revenue", "Materials", "Gross Profit", "Net Profit", "Jobs"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {r.monthlyBreakdown.map((m) => (
                <tr key={m.month} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-700">{m.monthLabel}</td>
                  <td className="px-4 py-3 tabular-nums font-semibold">{fmt(m.revenue)}</td>
                  <td className="px-4 py-3 tabular-nums text-red-400">-{fmt(m.materialCosts)}</td>
                  <td className="px-4 py-3 tabular-nums">{fmt(m.grossProfit)}</td>
                  <td className={`px-4 py-3 tabular-nums font-semibold ${m.netProfit >= 0 ? "text-green-600" : "text-red-500"}`}>{fmt(m.netProfit)}</td>
                  <td className="px-4 py-3 text-gray-500">{m.jobs}</td>
                </tr>
              ))}
              <tr className="bg-gray-50 font-bold border-t-2 border-gray-200">
                <td className="px-4 py-3">TOTAL</td>
                <td className="px-4 py-3 tabular-nums">{fmt(r.totalRevenue)}</td>
                <td className="px-4 py-3 tabular-nums text-red-500">-{fmt(r.materialCosts)}</td>
                <td className="px-4 py-3 tabular-nums">{fmt(r.grossProfit)}</td>
                <td className={`px-4 py-3 tabular-nums ${r.netIncome >= 0 ? "text-green-600" : "text-red-500"}`}>{fmt(r.netIncome)}</td>
                <td className="px-4 py-3">{r.totalJobs}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Payroll Detail */}
      {r.payrollByEmployee.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden print:shadow-none print:border print:break-inside-avoid">
          <div className="px-5 py-4 border-b border-gray-50">
            <h2 className="font-semibold text-gray-800">Payroll by Employee</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-400 uppercase tracking-wider">
              <tr>
                {["Employee", "Gross Pay", "Tax Withheld", "Net Pay"].map((h) => (
                  <th key={h} className={`px-4 py-3 font-semibold ${h === "Employee" ? "text-left" : "text-right"}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {r.payrollByEmployee.map((p) => (
                <tr key={p.name} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-700">{p.name}</td>
                  <td className="px-4 py-3 tabular-nums text-right">{fmt(p.gross)}</td>
                  <td className="px-4 py-3 tabular-nums text-right text-red-400">-{fmt(p.tax)}</td>
                  <td className="px-4 py-3 tabular-nums text-right font-semibold text-green-600">{fmt(p.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Expense Detail */}
      {r.expensesByCategory.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden print:shadow-none print:border print:break-inside-avoid">
          <div className="px-5 py-4 border-b border-gray-50">
            <h2 className="font-semibold text-gray-800">Operating Expenses by Category</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {r.expensesByCategory.map((e) => (
              <div key={e.category} className="flex justify-between px-5 py-3">
                <span className="text-sm text-gray-600">{catLabels[e.category] ?? e.category}</span>
                <span className="text-sm font-medium tabular-nums">{fmt(e.amount)}</span>
              </div>
            ))}
            <div className="flex justify-between px-5 py-3 bg-gray-50 font-semibold">
              <span className="text-sm text-gray-800">Total Overhead</span>
              <span className="text-sm tabular-nums">{fmt(r.totalOverhead)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Send to tax pro */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 print:hidden">
        <h2 className="font-semibold text-gray-800 mb-1">Send to Tax Professional</h2>
        <p className="text-sm text-gray-400 mb-4">
          A full professional report will be emailed with all financial details, monthly tables, payroll and expense breakdowns.
        </p>
        {sendSuccess ? (
          <div className="flex items-center gap-2 text-green-600 font-medium text-sm">
            <CheckCircle size={16} />Report sent successfully to {r.taxEmail}
          </div>
        ) : (
          <div className="flex gap-3">
            <input
              type="email"
              value={taxEmail}
              onChange={(e) => setTaxEmail(e.target.value)}
              placeholder="taxpro@example.com"
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
            />
            <button
              onClick={handleSend}
              disabled={sending || !taxEmail}
              className="flex items-center gap-1.5 px-4 py-2 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600 disabled:opacity-60"
            >
              <Send size={14} />{sending ? "Sending…" : "Send Report"}
            </button>
          </div>
        )}
        {r.sentAt && !sendSuccess && (
          <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
            <CheckCircle size={12} className="text-green-500" />
            Previously sent to {r.taxEmail} on {new Date(r.sentAt).toLocaleDateString("en-US", { dateStyle: "long" })}
          </p>
        )}
      </div>

      {/* Print styles */}
      <style>{`
        @media print {
          @page { margin: 1.5cm; size: A4; }
          body { font-size: 11px; }
        }
      `}</style>
    </div>
  );
}
