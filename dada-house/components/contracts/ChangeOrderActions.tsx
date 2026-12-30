"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  changeOrderId: string;
  status: string;
  contractId: string;
  customerEmail: string;
  customerName: string;
};

const TRANSITIONS: Record<string, { label: string; nextStatus: string; color: string }[]> = {
  DRAFT: [
    { label: "Submit for Approval", nextStatus: "PENDING_APPROVAL", color: "bg-[#1B3FA8] text-white hover:bg-[#1535A0]" },
  ],
  PENDING_APPROVAL: [
    { label: "Approve & Ready to Send", nextStatus: "APPROVED_FOR_SENDING", color: "bg-green-600 text-white hover:bg-green-700" },
    { label: "Return / Request Changes",  nextStatus: "CHANGES_REQUESTED",   color: "bg-orange-500 text-white hover:bg-orange-600" },
    { label: "Decline",                   nextStatus: "DECLINED",            color: "bg-red-500 text-white hover:bg-red-600" },
  ],
  APPROVED_FOR_SENDING: [
    { label: "Mark as Sent to Customer",  nextStatus: "SENT",                color: "bg-[#1B3FA8] text-white hover:bg-[#1535A0]" },
  ],
  SENT: [
    { label: "Mark as Signed",            nextStatus: "SIGNED",              color: "bg-green-600 text-white hover:bg-green-700" },
  ],
  VIEWED: [
    { label: "Mark as Signed",            nextStatus: "SIGNED",              color: "bg-green-600 text-white hover:bg-green-700" },
  ],
  PENDING_SIGNATURE: [
    { label: "Mark as Signed",            nextStatus: "SIGNED",              color: "bg-green-600 text-white hover:bg-green-700" },
  ],
  PARTIALLY_SIGNED: [
    { label: "Mark as Fully Signed",      nextStatus: "SIGNED",              color: "bg-green-600 text-white hover:bg-green-700" },
  ],
  CHANGES_REQUESTED: [
    { label: "Resubmit for Approval",     nextStatus: "PENDING_APPROVAL",    color: "bg-[#1B3FA8] text-white hover:bg-[#1535A0]" },
    { label: "Void Change Order",          nextStatus: "VOIDED",              color: "bg-gray-400 text-white hover:bg-gray-500" },
  ],
};

const CONFIRM_MESSAGES: Record<string, string> = {
  SIGNED:  "Mark this change order as signed? This will update the contract total and cannot be undone.",
  VOIDED:  "Void this change order? This cannot be undone.",
  DECLINED:"Decline this change order? This cannot be undone.",
};

export default function ChangeOrderActions({ changeOrderId, status, contractId }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  const transitions = TRANSITIONS[status] ?? [];
  if (transitions.length === 0) return null;

  async function handleTransition(nextStatus: string) {
    const confirmMsg = CONFIRM_MESSAGES[nextStatus];
    if (confirmMsg && !window.confirm(confirmMsg)) return;

    setLoading(nextStatus);
    setError("");

    try {
      const res = await fetch(`/api/admin/change-orders/${changeOrderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Failed to update change order");
        setLoading(null);
        return;
      }

      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h2 className="text-sm font-semibold text-gray-700 mb-3">Actions</h2>

      {error && (
        <div className="mb-3 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {transitions.map((t) => (
          <button
            key={t.nextStatus}
            onClick={() => handleTransition(t.nextStatus)}
            disabled={loading !== null}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors disabled:opacity-60 ${t.color}`}
          >
            {loading === t.nextStatus ? "Saving…" : t.label}
          </button>
        ))}

        <a
          href={`/admin/contracts/${contractId}`}
          className="px-5 py-2.5 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          View Contract
        </a>
      </div>

      <p className="text-xs text-gray-400 mt-3">
        Current status: <span className="font-medium text-gray-500">{status.replace(/_/g, " ")}</span>
      </p>
    </div>
  );
}
