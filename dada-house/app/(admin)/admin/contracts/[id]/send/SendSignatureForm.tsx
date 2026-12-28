"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Send, Plus, Trash2, ArrowLeft, CheckCircle } from "lucide-react";

type Contract = {
  id: string; contractNumber: string; projectName: string; projectAddress: string;
  customerName: string; customerEmail: string | null; total: number | unknown;
};

type Recipient = { name: string; email: string; role: string };

export function SendSignatureForm({ contract }: { contract: Contract }) {
  const router = useRouter();
  const [recipients, setRecipients] = useState<Recipient[]>([
    { name: contract.customerName, email: contract.customerEmail ?? "", role: "Customer / Property Owner" },
  ]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const addRecipient = () => setRecipients((r) => [...r, { name: "", email: "", role: "Co-Signer" }]);
  const removeRecipient = (i: number) => setRecipients((r) => r.filter((_, idx) => idx !== i));
  const updateRecipient = (i: number, patch: Partial<Recipient>) => {
    setRecipients((r) => r.map((rec, idx) => idx === i ? { ...rec, ...patch } : rec));
  };

  const handleSend = async () => {
    if (recipients.some((r) => !r.email || !r.name)) {
      setError("All recipients need a name and email.");
      return;
    }
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/contracts/${contract.id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipients }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to send");
      }
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "An error occurred");
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center shadow-sm">
        <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Contract Sent!</h2>
        <p className="text-gray-500 mt-2">
          Signing links emailed to {recipients.map((r) => r.name).join(", ")}.
        </p>
        <div className="mt-6 flex gap-3 justify-center">
          <Link href={`/admin/contracts/${contract.id}`} className="px-5 py-2 bg-[#1B3FA8] text-white rounded-lg font-medium hover:bg-blue-800 transition-colors">
            View Contract
          </Link>
          <Link href="/admin/contracts/pending-signatures" className="px-5 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors">
            Pending Signatures
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/admin/contracts/${contract.id}`} className="text-gray-500 hover:text-gray-700">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Send Contract for Signature</h1>
          <p className="text-sm text-gray-500 font-mono">{contract.contractNumber}</p>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
        <strong>{contract.projectName}</strong> · {contract.projectAddress}<br />
        Total: <strong>${Number(contract.total).toFixed(2)}</strong>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Signers</h2>
          <button onClick={addRecipient} className="flex items-center gap-1.5 text-sm text-[#1B3FA8] hover:underline">
            <Plus className="w-3.5 h-3.5" /> Add Signer
          </button>
        </div>

        {recipients.map((r, i) => (
          <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500">Signer {i + 1}</span>
              {i > 0 && (
                <button onClick={() => removeRecipient(i)} className="text-red-400 hover:text-red-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Full Name *</label>
                <input
                  value={r.name}
                  onChange={(e) => updateRecipient(i, { name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Email *</label>
                <input
                  type="email"
                  value={r.email}
                  onChange={(e) => updateRecipient(i, { email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-gray-500 mb-1 block">Role</label>
                <select
                  value={r.role}
                  onChange={(e) => updateRecipient(i, { role: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
                >
                  <option>Customer / Property Owner</option>
                  <option>Co-Owner / Spouse</option>
                  <option>Property Manager</option>
                  <option>Company Representative</option>
                  <option>Authorized Agent</option>
                  <option>Co-Signer</option>
                </select>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-sm text-orange-800">
        <strong>Important:</strong> Each signer will receive a unique, secure link by email valid for 7 days.
        Work cannot begin until all parties have signed.
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{error}</div>
      )}

      <button
        onClick={handleSend}
        disabled={sending}
        className="w-full py-4 bg-[#F97316] text-white font-bold rounded-xl text-base hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
      >
        {sending ? (
          <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Sending...</>
        ) : (
          <><Send className="w-5 h-5" /> Send Signing Request{recipients.length > 1 ? "s" : ""}</>
        )}
      </button>
    </div>
  );
}
