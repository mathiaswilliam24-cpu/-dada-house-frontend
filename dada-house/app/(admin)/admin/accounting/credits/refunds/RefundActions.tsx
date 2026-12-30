"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = { refund: { id: string; status: string } };

const TRANSITIONS: Record<string, { label: string; nextStatus: string; color: string }[]> = {
  REQUESTED: [
    { label: "Approve", nextStatus: "APPROVED", color: "blue" },
    { label: "Reject", nextStatus: "REJECTED", color: "red" },
  ],
  APPROVED: [
    { label: "Mark Processing", nextStatus: "PROCESSING", color: "purple" },
    { label: "Cancel", nextStatus: "CANCELLED", color: "gray" },
  ],
  PROCESSING: [
    { label: "Mark Completed", nextStatus: "COMPLETED", color: "green" },
    { label: "Mark Failed", nextStatus: "FAILED", color: "red" },
  ],
};

export function RefundActions({ refund }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState<string | null>(null);

  const transitions = TRANSITIONS[refund.status] ?? [];
  if (transitions.length === 0) return null;

  const patch = async (nextStatus: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/finance/refunds/${refund.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, adminNotes: notes }),
      });
      if (!res.ok) throw new Error(await res.text());
      setShowNotes(null);
      setNotes("");
      router.refresh();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {transitions.map((t) => (
        <button
          key={t.nextStatus}
          onClick={() => setShowNotes(t.nextStatus)}
          disabled={loading}
          className={`text-xs px-2.5 py-1 rounded-lg border font-medium disabled:opacity-50 ${
            t.color === "blue" ? "border-blue-200 text-blue-700 hover:bg-blue-50" :
            t.color === "green" ? "border-green-200 text-green-700 hover:bg-green-50" :
            t.color === "red" ? "border-red-200 text-red-700 hover:bg-red-50" :
            t.color === "purple" ? "border-purple-200 text-purple-700 hover:bg-purple-50" :
            "border-gray-200 text-gray-600 hover:bg-gray-50"
          }`}
        >
          {t.label}
        </button>
      ))}

      {showNotes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm mx-4">
            <h3 className="font-semibold text-gray-900 mb-3">
              {transitions.find((t) => t.nextStatus === showNotes)?.label}
            </h3>
            <textarea
              rows={3}
              placeholder="Notes (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowNotes(null)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => patch(showNotes)}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? "…" : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
