"use client";
import { useEffect, useState, useCallback } from "react";
import { DollarSign, Loader2, CheckCircle, Clock, XCircle } from "lucide-react";

type Commission = {
  id: string; ambassadorId: string; customerId: string | null;
  paymentType: string; paymentId: string;
  eligibleAmount: number; commissionRate: number; commissionAmount: number;
  status: string; idempotencyKey: string; validationDeadline: string | null;
  createdAt: string;
  ambassador: { firstName: string; lastName: string };
};

const STATUS_COLOR: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  ON_HOLD: "bg-orange-100 text-orange-700",
  APPROVED: "bg-blue-100 text-blue-700",
  AVAILABLE: "bg-green-100 text-green-700",
  RESERVED: "bg-purple-100 text-purple-700",
  PAID: "bg-gray-100 text-gray-700",
  REVERSED: "bg-red-100 text-red-700",
  CANCELLED: "bg-gray-100 text-gray-400",
};

export const dynamic = "force-dynamic";

export default function CommissionsPage() {
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("PENDING");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/ambassador/commissions?status=${statusFilter}`);
      const d = await res.json();
      setCommissions(d.commissions ?? []);
    } finally { setLoading(false); }
  }, [statusFilter]);

  useEffect(() => { load(); }, [load]);

  async function approve(id: string) {
    await fetch("/api/admin/ambassador/commissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "approve" }),
    });
    await load();
  }

  const fmt = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[#1B3FA8]" /> Commission Tracking
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">Auto-generated on confirmed real payments</p>
        </div>
        <div className="flex gap-2">
          {["PENDING", "APPROVED", "AVAILABLE", "PAID", "REVERSED"].map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${statusFilter === s ? "bg-[#1B3FA8] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#1B3FA8]" /></div>
      ) : commissions.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <DollarSign className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No {statusFilter.toLowerCase()} commissions.</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3 text-left">Ambassador</th>
                <th className="px-4 py-3 text-left">Payment</th>
                <th className="px-4 py-3 text-right">Eligible Amt</th>
                <th className="px-4 py-3 text-right">Rate</th>
                <th className="px-4 py-3 text-right">Commission</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {commissions.map(c => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-medium text-gray-900">
                    {c.ambassador.firstName} {c.ambassador.lastName}
                  </td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs">{c.paymentType}</td>
                  <td className="px-4 py-3 text-right">{fmt(c.eligibleAmount)}</td>
                  <td className="px-4 py-3 text-right text-gray-500">{c.commissionRate}%</td>
                  <td className="px-4 py-3 text-right font-bold text-green-700">{fmt(c.commissionAmount)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[c.status] ?? "bg-gray-100 text-gray-500"}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">
                    {new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </td>
                  <td className="px-4 py-3">
                    {c.status === "PENDING" && (
                      <button onClick={() => approve(c.id)}
                        className="flex items-center gap-1 px-2.5 py-1 bg-green-600 text-white rounded-lg text-xs hover:bg-green-700">
                        <CheckCircle className="w-3 h-3" /> Approve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
