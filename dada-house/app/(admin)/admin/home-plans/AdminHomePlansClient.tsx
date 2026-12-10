"use client";

import { useState } from "react";
import { Users, DollarSign, Search, ExternalLink, Home } from "lucide-react";

type Contract = {
  id: string;
  membershipNumber: string | null;
  status: string;
  selfEnrolled: boolean;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  billingInterval: string | null;
  annualTotal: number | null;
  paidAt: string | null;
  renewalDate: string | null;
  membershipStartDate: string | null;
  createdAt: string;
  customer: { firstName: string; lastName: string | null; phone: string; userId: string | null };
  properties: { id: string; address: string; city: string; state: string }[];
  planType: { name: string; annualPrice: number };
};

type Stats = { activeCount: number; annualRevenue: number };

const STATUS_COLORS: Record<string, string> = {
  ACTIVE:    "bg-green-100 text-green-700",
  PAST_DUE:  "bg-red-100 text-red-700",
  CANCELLED: "bg-slate-100 text-slate-500",
  SENT:      "bg-amber-100 text-amber-700",
  PAID:      "bg-blue-100 text-blue-700",
  SIGNED:    "bg-purple-100 text-purple-700",
};

export default function AdminHomePlansClient({
  contracts,
  stats,
}: {
  contracts: Contract[];
  stats: Stats;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filtered = contracts.filter((c) => {
    const name = `${c.firstName ?? c.customer.firstName} ${c.lastName ?? c.customer.lastName ?? ""}`.toLowerCase();
    const phone = (c.phone ?? c.customer.phone).replace(/\D/g, "");
    const q = search.toLowerCase().replace(/\D/g, "");
    const matchSearch =
      !search ||
      name.includes(search.toLowerCase()) ||
      phone.includes(q) ||
      (c.email ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (c.membershipNumber ?? "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "ALL" || c.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const fmt = (n: number) =>
    n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

  const fmtDate = (s: string | null) =>
    s ? new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
          <Home size={20} className="text-green-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">Home Maintenance Plans</h1>
          <p className="text-sm text-slate-500">Premium $389/year — exterior service visits</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { icon: Users, label: "Active Members", value: String(stats.activeCount), color: "text-green-600", bg: "bg-green-50" },
          { icon: DollarSign, label: "Annual Revenue", value: fmt(stats.annualRevenue), color: "text-blue-600", bg: "bg-blue-50" },
          { icon: Users, label: "Total Enrolled", value: String(contracts.length), color: "text-slate-600", bg: "bg-slate-50" },
          { icon: DollarSign, label: "Avg per Member", value: stats.activeCount ? fmt(stats.annualRevenue / stats.activeCount) : "—", color: "text-orange-600", bg: "bg-orange-50" },
        ].map(({ icon: Icon, label, value, color, bg }) => (
          <div key={label} className={`${bg} border border-slate-200 rounded-xl p-4`}>
            <div className="flex items-center gap-2 mb-1">
              <Icon size={14} className={color} />
              <span className="text-xs text-slate-500 font-medium">{label}</span>
            </div>
            <p className={`text-2xl font-black ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            placeholder="Search name, phone, email, membership #..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          {["ALL", "ACTIVE", "SENT", "PAID", "SIGNED", "PAST_DUE", "CANCELLED"].map((s) => (
            <option key={s} value={s}>{s === "ALL" ? "All Statuses" : s}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {["Member", "Address", "Status", "Billing", "Start Date", "Renewal", "Actions"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    {contracts.length === 0 ? "No Home Maintenance Plan subscribers yet." : "No results match your search."}
                  </td>
                </tr>
              ) : filtered.map((c) => {
                const name = `${c.firstName ?? c.customer.firstName} ${c.lastName ?? c.customer.lastName ?? ""}`.trim();
                const phone = c.phone ?? c.customer.phone;
                const addr = c.properties[0];
                return (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{name}</div>
                      <div className="text-slate-500 text-xs">{phone}</div>
                      {c.email && <div className="text-slate-400 text-xs">{c.email}</div>}
                      {c.membershipNumber && (
                        <div className="text-xs text-green-600 font-mono mt-0.5">{c.membershipNumber}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 text-xs">
                      {addr ? (
                        <>
                          <div>{addr.address}</div>
                          <div>{addr.city}, {addr.state}</div>
                        </>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${STATUS_COLORS[c.status] ?? "bg-slate-100 text-slate-500"}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div className="font-semibold">{c.annualTotal ? fmt(c.annualTotal) : "$389"}</div>
                      <div className="text-xs text-slate-400">{c.billingInterval ?? "annual"}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap text-xs">
                      {fmtDate(c.membershipStartDate ?? c.paidAt)}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap text-xs">
                      {fmtDate(c.renewalDate)}
                    </td>
                    <td className="px-4 py-3">
                      {c.customer.userId && (
                        <a
                          href={`/admin/customers/${c.customer.userId}`}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <ExternalLink size={11} />
                          View
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-slate-100 text-xs text-slate-400">
            {filtered.length} of {contracts.length} subscribers
          </div>
        )}
      </div>
    </div>
  );
}
