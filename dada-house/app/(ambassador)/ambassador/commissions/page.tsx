"use client";
import { useEffect, useState } from "react";

type Commission = {
  id: string; paymentType: string; paymentId: string;
  eligibleAmount: number; commissionRate: number; commissionAmount: number;
  status: string; createdAt: string; validationDeadline: string | null;
};

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  ON_HOLD: "bg-orange-100 text-orange-700",
  APPROVED: "bg-blue-100 text-blue-700",
  AVAILABLE: "bg-green-100 text-green-700",
  RESERVED: "bg-purple-100 text-purple-700",
  PAID: "bg-gray-100 text-gray-600",
  REVERSED: "bg-red-100 text-red-700",
  CANCELLED: "bg-gray-100 text-gray-400",
};

const FILTERS = ["ALL", "PENDING", "APPROVED", "AVAILABLE", "PAID", "REVERSED"];

export default function AmbassadorCommissionsPage() {
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    const qs = filter !== "ALL" ? `&status=${filter}` : "";
    fetch(`/api/ambassador/portal?section=commissions${qs}`)
      .then(r => r.json())
      .then(d => { if (d.error) setError(d.error); else setCommissions(d.commissions); })
      .catch(() => setError("Failed to load commissions"))
      .finally(() => setLoading(false));
  }, [filter]);

  const total = commissions.reduce((s, c) => s + c.commissionAmount, 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">My Commissions</h1>
        <p className="text-sm text-gray-500 mt-0.5">Earnings from referred customers' payments</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {FILTERS.map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              filter === f ? "bg-orange-600 text-white" : "bg-white border text-gray-600 hover:bg-gray-50"
            }`}>
            {f}
          </button>
        ))}
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">{error}</div>}

      {!loading && commissions.length > 0 && (
        <div className="bg-orange-50 border border-orange-100 rounded-xl px-4 py-3 text-sm">
          Showing <strong>{commissions.length}</strong> commission{commissions.length !== 1 ? "s" : ""} · Total: <strong className="text-green-700">${total.toFixed(2)}</strong>
        </div>
      )}

      {loading ? (
        <div className="animate-pulse text-gray-500 text-sm p-4">Loading…</div>
      ) : commissions.length === 0 ? (
        <div className="bg-white rounded-xl border p-8 text-center text-gray-500">
          No commissions found{filter !== "ALL" ? ` with status "${filter}"` : ""}.
        </div>
      ) : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-xs text-gray-500">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Rate</th>
                <th className="px-4 py-3">Commission</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {commissions.map(c => (
                <tr key={c.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500">{new Date(c.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 capitalize text-gray-700">{c.paymentType}</td>
                  <td className="px-4 py-3">${c.eligibleAmount.toFixed(2)}</td>
                  <td className="px-4 py-3 text-gray-500">{c.commissionRate}%</td>
                  <td className="px-4 py-3 font-medium text-green-700">+${c.commissionAmount.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[c.status] ?? "bg-gray-100 text-gray-600"}`}>
                      {c.status}
                    </span>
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
