"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Send, Copy, ExternalLink, ChevronDown, AlertCircle } from "lucide-react";

type Props = {
  adjustment: {
    id: string;
    status: string;
    availableCredit: number;
    customerPhone?: string;
    customerEmail?: string;
    latestToken?: string;
  };
};

const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

export function AdjustmentActions({ adjustment }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [sentVia, setSentVia] = useState<string[]>(adjustment.customerEmail ? ["EMAIL"] : ["SMS"]);
  const [copied, setCopied] = useState(false);

  const patch = async (body: Record<string, unknown>) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/finance/adjustments/${adjustment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await res.text());
      router.refresh();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  };

  const handleSendDecision = async () => {
    if (sentVia.length === 0) { alert("Select at least one send method."); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/finance/adjustments/${adjustment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_decision_request", sentVia }),
      });
      if (!res.ok) throw new Error(await res.text());
      setShowSendModal(false);
      router.refresh();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Error sending");
    } finally {
      setLoading(false);
    }
  };

  const copyLink = async () => {
    if (!adjustment.latestToken) return;
    const url = `${baseUrl}/customer/credit-decision/${adjustment.latestToken}`;
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleVia = (method: string) =>
    setSentVia((p) => p.includes(method) ? p.filter((x) => x !== method) : [...p, method]);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {adjustment.status === "DRAFT" && (
          <button
            onClick={() => patch({ action: "submit_for_approval" })}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 border border-yellow-300 text-yellow-800 bg-yellow-50 text-sm rounded-lg hover:bg-yellow-100 disabled:opacity-50"
          >
            <AlertCircle size={15} />
            Submit for Approval
          </button>
        )}

        {adjustment.status === "PENDING_APPROVAL" && (
          <button
            onClick={() => patch({ action: "approve" })}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            <CheckCircle2 size={15} />
            Approve & Notify Customer
          </button>
        )}

        {adjustment.status === "APPROVED" && adjustment.availableCredit > 0 && (
          <button
            onClick={() => setShowSendModal(true)}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <Send size={15} />
            Send Credit Decision Request
          </button>
        )}

        {adjustment.latestToken && (
          <>
            <button
              onClick={copyLink}
              className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50"
            >
              <Copy size={14} />
              {copied ? "Copied!" : "Copy Link"}
            </button>
            <a
              href={`/customer/credit-decision/${adjustment.latestToken}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50"
            >
              <ExternalLink size={14} />
              Preview Page
            </a>
          </>
        )}

        {["DRAFT", "PENDING_APPROVAL", "APPROVED"].includes(adjustment.status) && (
          <button
            onClick={() => { if (confirm("Void this adjustment?")) patch({ action: "void" }); }}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2 border border-red-200 text-red-600 text-sm rounded-lg hover:bg-red-50 disabled:opacity-50 ml-auto"
          >
            Void
          </button>
        )}
      </div>

      {/* Send Modal */}
      {showSendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Send Credit Decision Request</h3>
            <p className="text-sm text-gray-500 mb-5">
              The customer will receive a secure link to choose how to use their credit.
            </p>

            <p className="text-sm font-medium text-gray-700 mb-3">Send via:</p>
            <div className="space-y-2 mb-5">
              {[
                { value: "EMAIL", label: "Email", available: !!adjustment.customerEmail },
                { value: "SMS", label: "SMS", available: !!adjustment.customerPhone },
              ].map((opt) => (
                <label key={opt.value} className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer ${sentVia.includes(opt.value) ? "border-blue-500 bg-blue-50" : "border-gray-200"} ${!opt.available ? "opacity-40 cursor-not-allowed" : ""}`}>
                  <input
                    type="checkbox"
                    checked={sentVia.includes(opt.value)}
                    disabled={!opt.available}
                    onChange={() => opt.available && toggleVia(opt.value)}
                    className="rounded"
                  />
                  <span className="text-sm font-medium">{opt.label}</span>
                  {!opt.available && <span className="text-xs text-gray-400">(not on file)</span>}
                </label>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowSendModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSendDecision}
                disabled={loading || sentVia.length === 0}
                className="flex-1 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? "Sending…" : "Send Request"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
