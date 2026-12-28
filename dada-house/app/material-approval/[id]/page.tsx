"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

type Item = {
  id: string;
  productName: string;
  brand: string | null;
  model: string | null;
  sku: string | null;
  color: string | null;
  dimensions: string | null;
  thickness: string | null;
  imageUrl: string | null;
  installLocation: string | null;
  quantity: number;
  unit: string | null;
  status: string;
  customerComment: string | null;
};

type Approval = {
  id: string;
  status: string;
  items: Item[];
  contract: { contractNumber: string; projectName: string; customerName: string } | null;
};

type ItemResponse = {
  itemId: string;
  status: "APPROVED" | "REJECTED" | "SUBSTITUTION_REQUESTED";
  comment: string;
};

const STATUS_STYLES: Record<string, string> = {
  APPROVED:                "bg-green-100 text-green-700 border-green-200",
  REJECTED:                "bg-red-100 text-red-700 border-red-200",
  SUBSTITUTION_REQUESTED:  "bg-amber-100 text-amber-700 border-amber-200",
  PENDING:                 "bg-gray-100 text-gray-600 border-gray-200",
};

export default function MaterialApprovalPage() {
  const { id } = useParams<{ id: string }>();
  const [approval, setApproval] = useState<Approval | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [responses, setResponses] = useState<Record<string, ItemResponse>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetch(`/api/material-approval/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) { setError(d.error); return; }
        setApproval(d.approval);
        // Initialize all items as pending
        const init: Record<string, ItemResponse> = {};
        for (const item of d.approval.items) {
          init[item.id] = { itemId: item.id, status: "APPROVED", comment: "" };
        }
        setResponses(init);
      })
      .catch(() => setError("Failed to load. Please try again."))
      .finally(() => setLoading(false));
  }, [id]);

  function setItemStatus(itemId: string, status: ItemResponse["status"]) {
    setResponses((prev) => ({ ...prev, [itemId]: { ...prev[itemId], status } }));
  }

  function setItemComment(itemId: string, comment: string) {
    setResponses((prev) => ({ ...prev, [itemId]: { ...prev[itemId], comment } }));
  }

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/material-approval/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ responses: Object.values(responses) }),
      });
      if (!res.ok) { setError("Failed to submit. Please try again."); return; }
      setSubmitted(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500 text-sm">Loading your material selections…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-4">🚫</div>
          <h1 className="text-xl font-bold text-gray-900">Not Available</h1>
          <p className="text-gray-500 mt-2">{error}</p>
          <p className="mt-4 text-sm text-gray-400">Please contact DADA HOUSE: (713) 820-1442</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-4">✅</div>
          <h1 className="text-xl font-bold text-gray-900">Thank You!</h1>
          <p className="text-gray-600 mt-2">Your material selections have been submitted. Our team will review your responses and be in touch shortly.</p>
          <p className="mt-6 text-sm text-gray-400">Questions? Call us: <strong>(713) 820-1442</strong></p>
        </div>
      </div>
    );
  }

  if (!approval) return null;

  const allResponded = approval.items.length > 0 && approval.items.every((item) => responses[item.id]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-[#0A1628] text-white">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <div className="text-sm text-blue-300 mb-1">DADA HOUSE LLC</div>
          <h1 className="text-xl font-bold">Material Approval Required</h1>
          <p className="text-blue-200 text-sm mt-1">
            {approval.contract?.projectName ?? "Your Project"} · {approval.contract?.contractNumber}
          </p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-800">
          <strong>Hi {approval.contract?.customerName ?? "there"}!</strong> Please review each material below and let us know if you approve, would like a different option, or have any comments. We cannot proceed without your approval.
        </div>

        {approval.items.map((item, idx) => {
          const resp = responses[item.id];
          return (
            <div key={item.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              {/* Item header */}
              <div className="bg-gray-50 border-b border-gray-100 px-5 py-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Item {idx + 1}</span>
                {item.installLocation && (
                  <span className="text-xs text-gray-500 bg-white border border-gray-200 px-2 py-0.5 rounded-full">
                    📍 {item.installLocation}
                  </span>
                )}
              </div>

              <div className="p-5 space-y-4">
                {/* Product info */}
                <div className="flex gap-4">
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-24 h-24 object-cover rounded-lg border border-gray-200 shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900">{item.productName}</h3>
                    {item.brand && <p className="text-sm text-gray-600">{item.brand}{item.model ? ` — ${item.model}` : ""}</p>}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
                      {item.color && (
                        <span className="text-xs text-gray-500">🎨 {item.color}</span>
                      )}
                      {item.dimensions && (
                        <span className="text-xs text-gray-500">📐 {item.dimensions}{item.thickness ? ` · ${item.thickness}` : ""}</span>
                      )}
                      {item.sku && (
                        <span className="text-xs text-gray-400">SKU: {item.sku}</span>
                      )}
                      <span className="text-xs text-gray-500">Qty: {item.quantity} {item.unit ?? ""}</span>
                    </div>
                  </div>
                </div>

                {/* Response buttons */}
                <div>
                  <p className="text-xs font-semibold text-gray-600 mb-2">Your Decision:</p>
                  <div className="flex flex-wrap gap-2">
                    {(["APPROVED", "REJECTED", "SUBSTITUTION_REQUESTED"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setItemStatus(item.id, s)}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold border-2 transition-all ${
                          resp?.status === s
                            ? STATUS_STYLES[s]
                            : "border-gray-200 text-gray-500 hover:border-gray-300"
                        }`}
                      >
                        {s === "APPROVED"               ? "✓ Approve" :
                         s === "REJECTED"               ? "✗ Reject" :
                         "⇄ Request Substitution"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Comment box — shown when not simply approving */}
                {resp?.status && resp.status !== "APPROVED" && (
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      {resp.status === "REJECTED" ? "Why are you rejecting this?" : "What would you like instead?"}
                      <span className="text-red-500 ml-0.5">*</span>
                    </label>
                    <textarea
                      rows={2}
                      value={resp.comment}
                      onChange={(e) => setItemComment(item.id, e.target.value)}
                      placeholder="Please explain your preference…"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        {/* Submit */}
        <div className="pb-8">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !allResponded}
            className="w-full py-3 bg-[#1B3FA8] text-white rounded-xl text-sm font-bold hover:bg-[#1535A0] disabled:opacity-60 transition-colors"
          >
            {submitting ? "Submitting…" : "Submit My Approvals"}
          </button>
          <p className="text-center text-xs text-gray-400 mt-3">
            By submitting, you confirm your material selections for this project.
          </p>
        </div>
      </div>
    </div>
  );
}
