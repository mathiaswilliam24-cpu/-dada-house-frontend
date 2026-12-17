"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Receipt, Download, Search, ChevronDown, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

type PMInvoice = {
  id: string;
  invoiceNumber: string;
  status: string;
  total: number;
  amountPaid: number;
  balanceDue: number;
  createdAt: string;
  paidAt?: string;
  pdfUrl?: string;
  bookingNumber: string;
  propertyAddress: string;
};

const STATUS_STYLES: Record<string, string> = {
  PENDING:            "bg-yellow-100 text-yellow-700",
  PROCESSING:         "bg-blue-100 text-blue-700",
  PAID:               "bg-green-100 text-green-700",
  FAILED:             "bg-red-100 text-red-700",
  PARTIALLY_REFUNDED: "bg-orange-100 text-orange-700",
  REFUNDED:           "bg-slate-100 text-slate-500",
};

export default function PMInvoicesPage() {
  const [invoices, setInvoices] = useState<PMInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams();
    if (search) p.set("q", search);
    if (status) p.set("status", status);
    const res = await fetch(`/api/pm/invoices?${p}`);
    const data = await res.json();
    setInvoices(data.invoices ?? []);
    setLoading(false);
  }, [search, status]);

  useEffect(() => { load(); }, [load]);

  const totalPaid = invoices.filter(i => i.status === "PAID").reduce((s, i) => s + i.amountPaid, 0);
  const outstanding = invoices.filter(i => i.status !== "PAID" && i.status !== "REFUNDED").reduce((s, i) => s + i.balanceDue, 0);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0A1628]">Invoices &amp; Receipts</h1>
        <p className="text-slate-400 text-sm">Download invoices, receipts and completion reports.</p>
      </div>

      {/* Summary */}
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { label: "Total Invoices",   value: invoices.length,                   color: "bg-slate-50" },
          { label: "Total Paid",        value: `$${totalPaid.toLocaleString("en-US", { minimumFractionDigits: 2 })}`, color: "bg-green-50" },
          { label: "Outstanding",       value: `$${outstanding.toLocaleString("en-US", { minimumFractionDigits: 2 })}`, color: "bg-orange-50" },
        ].map(({ label, value, color }) => (
          <div key={label} className={cn("rounded-2xl p-5 border border-slate-200", color)}>
            <div className="text-2xl font-black text-[#0A1628]">{value}</div>
            <div className="text-slate-500 text-sm">{label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by invoice # or address…" className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#F97316]/60 bg-white" />
        </div>
        <div className="relative">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="appearance-none pl-4 pr-9 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#F97316]/60 bg-white min-w-[150px]">
            <option value="">All Statuses</option>
            {Object.keys(STATUS_STYLES).map((s) => <option key={s} value={s}>{s.replace(/_/g," ")}</option>)}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-16 animate-pulse bg-slate-50" />)}
          </div>
        ) : invoices.length === 0 ? (
          <div className="py-16 text-center">
            <FileText size={36} className="text-slate-200 mx-auto mb-3" />
            <p className="text-slate-400 text-sm">No invoices yet</p>
          </div>
        ) : (
          <>
            <div className="hidden sm:grid grid-cols-5 px-6 py-3 bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wide">
              <span>Invoice #</span><span>Property</span><span>Date</span><span>Status</span><span className="text-right">Amount</span>
            </div>
            <div className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <div key={inv.id} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center px-6 py-4 hover:bg-slate-50 transition-colors">
                  <div className="font-bold text-[#0A1628] text-sm">{inv.invoiceNumber}</div>
                  <div className="text-slate-500 text-sm truncate">{inv.propertyAddress}</div>
                  <div className="text-slate-400 text-xs">{new Date(inv.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</div>
                  <div><span className={cn("px-2.5 py-1 rounded-full text-xs font-bold", STATUS_STYLES[inv.status] ?? "bg-slate-100 text-slate-600")}>{inv.status.replace(/_/g," ")}</span></div>
                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span className="font-black text-[#0A1628]">${inv.total.toFixed(2)}</span>
                    {inv.pdfUrl ? (
                      <a href={inv.pdfUrl} target="_blank" rel="noreferrer" className="p-1.5 text-slate-400 hover:text-[#F97316] transition-colors">
                        <Download size={15} />
                      </a>
                    ) : (
                      <span className="p-1.5 text-slate-200"><Download size={15} /></span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
