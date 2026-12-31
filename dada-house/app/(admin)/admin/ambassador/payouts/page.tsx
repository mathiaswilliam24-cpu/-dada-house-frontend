"use client";
import { useEffect, useState } from "react";
import { Banknote, Loader2, CheckCircle, XCircle } from "lucide-react";

type Payout = {
  id: string; ambassadorId: string; amount: number; method: string;
  status: string; requestedAt: string; reviewedAt: string | null;
  adminNotes: string | null;
  ambassador: { firstName: string; lastName: string; email: string };
};

const STATUS_COLOR: Record<string, string> = {
  REQUESTED: "bg-yellow-100 text-yellow-700",
  UNDER_REVIEW: "bg-orange-100 text-orange-700",
  APPROVED: "bg-blue-100 text-blue-700",
  PROCESSING: "bg-purple-100 text-purple-700",
  PAID: "bg-green-100 text-green-700",
  FAILED: "bg-red-100 text-red-700",
  REJECTED: "bg-red-100 text-red-700",
  CANCELLED: "bg-gray-100 text-gray-400",
};

export const dynamic = "force-dynamic";

export default function PayoutsPage() {
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ambassador/payouts");
      const d = await res.json();
      setPayouts(d.payouts ?? []);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  async function update(id: string, status: string, notes?: string) {
    await fetch("/api/admin/ambassador/payouts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, adminNotes: notes }),
    });
    await load();
  }

  const fmt = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <Banknote className="w-5 h-5 text-[#1B3FA8]" /> Payout Requests
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">Ambassador payout requests — review and process</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#1B3FA8]" /></div>
      ) : payouts.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Banknote className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No payout requests.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {payouts.map(p => (
            <div key={p.id} className="bg-white border border-gray-200 rounded-xl p-5 flex items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-gray-900">{p.ambassador.firstName} {p.ambassador.lastName}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[p.status] ?? "bg-gray-100 text-gray-500"}`}>
                    {p.status}
                  </span>
                </div>
                <div className="text-xs text-gray-500">
                  {p.ambassador.email} · Method: {p.method} ·
                  Requested {new Date(p.requestedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </div>
              </div>
              <div className="text-right">
                <p className="text-xl font-black text-gray-900">{fmt(p.amount)}</p>
              </div>
              {p.status === "REQUESTED" && (
                <div className="flex gap-2">
                  <button onClick={() => update(p.id, "APPROVED")}
                    className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700">
                    <CheckCircle className="w-3 h-3" /> Approve
                  </button>
                  <button onClick={() => update(p.id, "REJECTED")}
                    className="flex items-center gap-1 px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-medium hover:bg-red-700">
                    <XCircle className="w-3 h-3" /> Reject
                  </button>
                </div>
              )}
              {p.status === "APPROVED" && (
                <button onClick={() => update(p.id, "PAID")}
                  className="flex items-center gap-1 px-3 py-1.5 bg-[#1B3FA8] text-white rounded-lg text-xs font-medium hover:bg-[#1535A0]">
                  Mark Paid
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
