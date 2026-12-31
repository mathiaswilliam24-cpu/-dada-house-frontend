"use client";
import { useEffect, useState } from "react";

type PayoutData = {
  pendingBalance: number; approvedBalance: number;
  paidBalance: number; totalEarned: number;
  payouts: { id: string; amount: number; method: string; status: string; requestedAt: string; paidAt: string | null }[];
};

const STATUS_COLORS: Record<string, string> = {
  REQUESTED: "bg-yellow-100 text-yellow-700",
  UNDER_REVIEW: "bg-orange-100 text-orange-700",
  APPROVED: "bg-blue-100 text-blue-700",
  PROCESSING: "bg-purple-100 text-purple-700",
  PAID: "bg-green-100 text-green-700",
  FAILED: "bg-red-100 text-red-700",
  REJECTED: "bg-red-100 text-red-700",
  CANCELLED: "bg-gray-100 text-gray-400",
};

const PAYMENT_METHODS = ["Zelle", "PayPal", "Venmo", "CashApp", "Bank Transfer", "Check"];

export default function AmbassadorPayoutPage() {
  const [data, setData] = useState<PayoutData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  function load() {
    setLoading(true);
    fetch("/api/ambassador/portal?section=payout")
      .then(r => r.json())
      .then(d => { if (d.error) setError(d.error); else setData(d); })
      .catch(() => setError("Failed to load"))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) { setError("Enter a valid amount"); return; }
    if (!method) { setError("Select a payment method"); return; }
    setSubmitting(true); setError("");
    try {
      const res = await fetch("/api/ambassador/payout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amt, method, notes }),
      });
      const d = await res.json();
      if (!res.ok) { setError(d.error ?? "Request failed"); return; }
      setSuccess(true);
      setAmount(""); setMethod(""); setNotes("");
      load();
      setTimeout(() => setSuccess(false), 4000);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="animate-pulse text-gray-500 text-sm p-4">Loading…</div>;
  if (error && !data) return <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">{error}</div>;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Request Payout</h1>
        <p className="text-sm text-gray-500 mt-0.5">Withdraw your available commission balance</p>
      </div>

      {/* Balance summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Pending Review", value: data.pendingBalance, color: "text-yellow-700" },
          { label: "Available", value: data.approvedBalance, color: "text-green-700" },
          { label: "Paid Out", value: data.paidBalance, color: "text-blue-700" },
          { label: "Total Earned", value: data.totalEarned, color: "text-orange-700" },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white rounded-xl border p-4 text-center">
            <div className="text-xs text-gray-500 mb-1">{label}</div>
            <div className={`text-xl font-bold ${color}`}>${value.toFixed(2)}</div>
          </div>
        ))}
      </div>

      {/* Request form */}
      {data.approvedBalance > 0 ? (
        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold text-gray-800 mb-4">New Payout Request</h2>
          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 p-3 rounded-lg text-sm mb-4">
              Payout request submitted! We'll process it shortly.
            </div>
          )}
          {error && <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm mb-4">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount (max ${data.approvedBalance.toFixed(2)})</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">$</span>
                <input type="number" step="0.01" min="1" max={data.approvedBalance}
                  value={amount} onChange={e => setAmount(e.target.value)}
                  placeholder="0.00" required
                  className="w-full border rounded-lg pl-7 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
              <select value={method} onChange={e => setMethod(e.target.value)} required
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400">
                <option value="">Select method…</option>
                {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
              <input value={notes} onChange={e => setNotes(e.target.value)}
                placeholder="e.g. your Zelle phone number or PayPal email"
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
            <button type="submit" disabled={submitting}
              className="w-full bg-orange-600 text-white py-2.5 rounded-lg font-medium hover:bg-orange-700 disabled:opacity-60">
              {submitting ? "Submitting…" : "Submit Payout Request"}
            </button>
          </form>
        </div>
      ) : (
        <div className="bg-white rounded-xl border p-6 text-center text-gray-500 text-sm">
          No available balance yet. Commissions become available after the {14}-day validation period.
        </div>
      )}

      {/* Payout history */}
      {data.payouts.length > 0 && (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="px-5 py-4 border-b">
            <h2 className="font-semibold text-gray-800">Payout History</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-xs text-gray-500">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.payouts.map(p => (
                <tr key={p.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500">{new Date(p.requestedAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 font-medium">${p.amount.toFixed(2)}</td>
                  <td className="px-4 py-3 text-gray-700">{p.method}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[p.status] ?? "bg-gray-100 text-gray-600"}`}>
                      {p.status}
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
