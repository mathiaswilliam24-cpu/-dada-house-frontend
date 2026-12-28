"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send, Mail, Phone, CheckCircle, AlertCircle, User } from "lucide-react";
import Link from "next/link";

type Contract = {
  id: string;
  contractNumber: string;
  projectName: string;
  projectAddress: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  total: number;
  status: string;
};

export function SendContractClient({ contract }: { contract: Contract }) {
  const router = useRouter();
  const [email, setEmail] = useState(contract.customerEmail);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

  const handleSend = async () => {
    if (!email.trim()) {
      setError("Please enter a valid email address.");
      return;
    }
    setSending(true);
    setError("");

    try {
      const res = await fetch(`/api/admin/contracts/${contract.id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipients: [
            { name: contract.customerName, email: email.trim(), role: "Customer" },
          ],
        }),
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Contract Sent!</h1>
          <p className="text-gray-500 mt-2">
            The signing link has been sent to <strong>{email}</strong>.
          </p>
          <div className="bg-gray-50 rounded-xl p-4 mt-6 text-left space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Contract</span>
              <span className="font-mono font-medium">{contract.contractNumber}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Customer</span>
              <span className="font-medium">{contract.customerName}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Amount</span>
              <span className="font-bold text-[#F97316]">{fmt(contract.total)}</span>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-4">The link expires in 7 days.</p>
          <Link
            href={`/admin/contracts/${contract.id}`}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[#1B3FA8] text-white rounded-xl font-medium text-sm hover:bg-blue-800 transition-colors"
          >
            Back to Contract
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <Link
          href={`/admin/contracts/${contract.id}`}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#1B3FA8] mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Contract
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Send for Signature</h1>
        <p className="text-gray-500 mt-1 text-sm">
          The customer will receive an email with a secure link to review and sign the contract on their phone or computer.
        </p>
      </div>

      {/* Contract summary */}
      <div className="bg-[#0A1628] text-white rounded-xl p-5 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Contract</span>
          <span className="font-mono font-medium">{contract.contractNumber}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Project</span>
          <span className="font-medium">{contract.projectName}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Address</span>
          <span className="text-gray-300">{contract.projectAddress}</span>
        </div>
        <div className="flex justify-between text-sm border-t border-gray-700 pt-2 mt-2">
          <span className="text-gray-400">Total</span>
          <span className="font-bold text-[#F97316] text-base">{fmt(contract.total)}</span>
        </div>
      </div>

      {/* Recipient */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h2 className="font-semibold text-gray-800">Recipient</h2>

        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
          <div className="bg-[#1B3FA8] text-white w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0">
            {contract.customerName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="font-medium text-gray-900">{contract.customerName}</div>
            {contract.customerPhone && (
              <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                <Phone className="w-3 h-3" /> {contract.customerPhone}
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            <Mail className="w-4 h-4 inline mr-1" /> Email address *
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="customer@example.com"
            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8] focus:border-transparent"
          />
          <p className="text-xs text-gray-400 mt-1">The signing link and a copy of the signed contract will be sent to this address.</p>
        </div>
      </div>

      {/* What happens */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-2">
        <h3 className="text-sm font-semibold text-blue-900">What happens next</h3>
        <ol className="space-y-1.5 text-sm text-blue-800">
          <li className="flex items-start gap-2"><span className="font-bold w-4 shrink-0">1.</span> Customer receives an email with a secure link</li>
          <li className="flex items-start gap-2"><span className="font-bold w-4 shrink-0">2.</span> They read the full contract on their phone or computer</li>
          <li className="flex items-start gap-2"><span className="font-bold w-4 shrink-0">3.</span> They type their name to sign electronically</li>
          <li className="flex items-start gap-2"><span className="font-bold w-4 shrink-0">4.</span> They receive a confirmation email with their signed contract</li>
          <li className="flex items-start gap-2"><span className="font-bold w-4 shrink-0">5.</span> You receive a notification and the contract is marked SIGNED</li>
        </ol>
        <p className="text-xs text-blue-600 pt-1">The link expires in 7 days.</p>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 bg-red-50 rounded-xl border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {error}
        </div>
      )}

      <button
        onClick={handleSend}
        disabled={sending || !email.trim()}
        className="w-full py-3.5 bg-[#F97316] text-white font-bold rounded-xl text-base disabled:opacity-40 disabled:cursor-not-allowed hover:bg-orange-600 transition-colors flex items-center justify-center gap-2"
      >
        {sending ? (
          <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Sending...</>
        ) : (
          <><Send className="w-5 h-5" /> Send Contract for Signature</>
        )}
      </button>
    </div>
  );
}
