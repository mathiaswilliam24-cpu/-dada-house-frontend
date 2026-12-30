"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

type MaterialOption = {
  id: string;
  productName: string;
  brand: string | null;
  model: string | null;
  sku: string | null;
  color: string | null;
  dimensions: string | null;
  thickness: string | null;
  imageUrl: string | null;
  unitPrice: number | null;
  notes: string | null;
};

type Item = {
  id: string;
  productName: string;
  brand: string | null;
  color: string | null;
  dimensions: string | null;
  imageUrl: string | null;
  installLocation: string | null;
  quantity: number;
  unit: string | null;
  status: string;
  customerComment: string | null;
  options: MaterialOption[];
  chosenOptionId: string | null;
};

type Approval = {
  id: string;
  status: string;
  items: Item[];
  contract: { contractNumber: string; projectName: string; customerName: string } | null;
};

export default function MaterialApprovalPage() {
  const { id } = useParams<{ id: string }>();
  const [approval, setApproval] = useState<Approval | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // chosenOptionId per item (for multi-option mode)
  const [choices, setChoices] = useState<Record<string, string>>({});
  // comment per item (for single-option mode: reject/substitution)
  const [comments, setComments] = useState<Record<string, string>>({});
  const [singleDecisions, setSingleDecisions] = useState<Record<string, "APPROVED" | "REJECTED" | "SUBSTITUTION_REQUESTED">>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetch(`/api/material-approval/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) { setError(d.error); return; }
        setApproval(d.approval);
        // Pre-init single decisions
        const init: Record<string, "APPROVED" | "REJECTED" | "SUBSTITUTION_REQUESTED"> = {};
        for (const item of d.approval.items) {
          init[item.id] = "APPROVED";
        }
        setSingleDecisions(init);
      })
      .catch(() => setError("Failed to load. Please try again."))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit() {
    if (!approval) return;
    setSubmitting(true);
    try {
      const responses = approval.items.map((item) => {
        const hasOptions = Array.isArray(item.options) && item.options.length > 1;
        if (hasOptions) {
          return {
            itemId: item.id,
            chosenOptionId: choices[item.id] ?? null,
            status: choices[item.id] ? "APPROVED" : "PENDING",
            comment: comments[item.id] ?? null,
          };
        }
        return {
          itemId: item.id,
          status: singleDecisions[item.id] ?? "APPROVED",
          comment: comments[item.id] ?? null,
          chosenOptionId: null,
        };
      });

      const res = await fetch(`/api/material-approval/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ responses }),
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
          <p className="text-gray-600 mt-2">Your material selections have been submitted. Our team will review your choices and be in touch shortly.</p>
          <p className="mt-6 text-sm text-gray-400">Questions? Call us: <strong>(713) 820-1442</strong></p>
        </div>
      </div>
    );
  }

  if (!approval) return null;

  // Check if all items have been responded to
  const allAnswered = approval.items.every((item) => {
    const hasOptions = Array.isArray(item.options) && item.options.length > 1;
    if (hasOptions) return !!choices[item.id];
    return !!singleDecisions[item.id];
  });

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

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-800">
          <strong>Hi {approval.contract?.customerName ?? "there"}!</strong> Please review each material below and make your selection. We cannot proceed without your approval.
        </div>

        {approval.items.map((item, idx) => {
          const hasOptions = Array.isArray(item.options) && item.options.length > 1;

          return (
            <div key={item.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              {/* Item header */}
              <div className="bg-gray-50 border-b border-gray-100 px-5 py-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {hasOptions ? `Selection ${idx + 1}` : `Item ${idx + 1}`}
                </span>
                {item.installLocation && (
                  <span className="text-xs text-gray-500 bg-white border border-gray-200 px-2 py-0.5 rounded-full">
                    📍 {item.installLocation}
                  </span>
                )}
              </div>

              <div className="p-5">
                {hasOptions ? (
                  /* Multi-option: pick one */
                  <div className="space-y-3">
                    <p className="text-sm text-gray-700 font-medium mb-3">
                      Choose your preferred option for{item.installLocation ? ` ${item.installLocation}` : " this area"}
                      {item.quantity > 0 && <span className="text-gray-400 font-normal"> ({item.quantity} {item.unit})</span>}:
                    </p>
                    {item.options.map((opt, optIdx) => {
                      const isChosen = choices[item.id] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setChoices((prev) => ({ ...prev, [item.id]: opt.id }))}
                          className={`w-full text-left border-2 rounded-xl p-4 transition-all ${
                            isChosen
                              ? "border-[#1B3FA8] bg-blue-50"
                              : "border-gray-200 hover:border-gray-300 bg-white"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {/* Option label */}
                            <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 mt-0.5 ${
                              isChosen ? "border-[#1B3FA8] bg-[#1B3FA8] text-white" : "border-gray-300 text-gray-500"
                            }`}>
                              {String.fromCharCode(65 + optIdx)}
                            </div>

                            {/* Image */}
                            {opt.imageUrl && (
                              <img
                                src={opt.imageUrl}
                                alt={opt.productName}
                                className="w-16 h-16 object-cover rounded-lg border border-gray-200 shrink-0"
                                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                              />
                            )}

                            {/* Info */}
                            <div className="flex-1 min-w-0">
                              <div className="font-semibold text-gray-900">{opt.productName}</div>
                              {opt.brand && (
                                <div className="text-sm text-gray-600">{opt.brand}{opt.model ? ` — ${opt.model}` : ""}</div>
                              )}
                              <div className="flex flex-wrap gap-x-3 mt-1">
                                {opt.color && <span className="text-xs text-gray-500">🎨 {opt.color}</span>}
                                {opt.dimensions && <span className="text-xs text-gray-500">📐 {opt.dimensions}{opt.thickness ? ` · ${opt.thickness}` : ""}</span>}
                                {opt.sku && <span className="text-xs text-gray-400">SKU: {opt.sku}</span>}
                                {opt.unitPrice != null && (
                                  <span className="text-xs font-semibold text-[#1B3FA8]">${opt.unitPrice.toFixed(2)}/unit</span>
                                )}
                              </div>
                              {opt.notes && (
                                <div className="mt-1.5 text-xs text-gray-500 italic">{opt.notes}</div>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}

                    {/* Comment for multi-option */}
                    <div className="mt-2">
                      <label className="block text-xs font-medium text-gray-600 mb-1">Comments (optional)</label>
                      <textarea
                        rows={2}
                        value={comments[item.id] ?? ""}
                        onChange={(e) => setComments((prev) => ({ ...prev, [item.id]: e.target.value }))}
                        placeholder="Any questions or preferences…"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                      />
                    </div>
                  </div>
                ) : (
                  /* Single option: approve / reject */
                  <div className="space-y-4">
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
                        {item.brand && <p className="text-sm text-gray-600">{item.brand}</p>}
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                          {item.color && <span className="text-xs text-gray-500">🎨 {item.color}</span>}
                          {item.dimensions && <span className="text-xs text-gray-500">📐 {item.dimensions}</span>}
                          <span className="text-xs text-gray-500">Qty: {item.quantity} {item.unit ?? ""}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-gray-600 mb-2">Your Decision:</p>
                      <div className="flex flex-wrap gap-2">
                        {(["APPROVED", "REJECTED", "SUBSTITUTION_REQUESTED"] as const).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setSingleDecisions((prev) => ({ ...prev, [item.id]: s }))}
                            className={`px-4 py-2 rounded-lg text-xs font-semibold border-2 transition-all ${
                              singleDecisions[item.id] === s
                                ? s === "APPROVED" ? "border-green-500 bg-green-50 text-green-700"
                                  : s === "REJECTED" ? "border-red-500 bg-red-50 text-red-700"
                                  : "border-amber-500 bg-amber-50 text-amber-700"
                                : "border-gray-200 text-gray-500 hover:border-gray-300"
                            }`}
                          >
                            {s === "APPROVED" ? "✓ Approve" : s === "REJECTED" ? "✗ Reject" : "⇄ Request Substitution"}
                          </button>
                        ))}
                      </div>
                    </div>

                    {singleDecisions[item.id] && singleDecisions[item.id] !== "APPROVED" && (
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          {singleDecisions[item.id] === "REJECTED" ? "Why are you rejecting this?" : "What would you like instead?"}
                          <span className="text-red-500 ml-0.5">*</span>
                        </label>
                        <textarea
                          rows={2}
                          value={comments[item.id] ?? ""}
                          onChange={(e) => setComments((prev) => ({ ...prev, [item.id]: e.target.value }))}
                          placeholder="Please explain your preference…"
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]/30 focus:border-[#1B3FA8]"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        <div className="pb-8">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !allAnswered}
            className="w-full py-3 bg-[#1B3FA8] text-white rounded-xl text-sm font-bold hover:bg-[#1535A0] disabled:opacity-60 transition-colors"
          >
            {submitting ? "Submitting…" : "Submit My Selections"}
          </button>
          {!allAnswered && (
            <p className="text-center text-xs text-amber-600 mt-2">Please respond to all items above.</p>
          )}
          <p className="text-center text-xs text-gray-400 mt-3">
            By submitting, you confirm your material selections for this project.
          </p>
        </div>
      </div>
    </div>
  );
}
