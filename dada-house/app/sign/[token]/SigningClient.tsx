"use client";
import { useState, useRef } from "react";
import { CheckCircle, AlertCircle, FileText, PenLine, ChevronDown } from "lucide-react";

type Contract = {
  id: string;
  contractNumber: string;
  projectName: string;
  projectAddress: string;
  customerName: string;
  contractText: string;
  total: number;
  expiresAt: string;
};

type Props = {
  token: string;
  tokenId: string;
  signerName: string;
  signerEmail: string;
  signerRole: string;
  contract: Contract;
};

type Step = "read" | "identity" | "sign" | "done";

export function SigningClient({ token, tokenId, signerName, signerEmail, signerRole, contract }: Props) {
  const [step, setStep] = useState<Step>("read");
  const [scrolledToBottom, setScrolledToBottom] = useState(false);
  const [identityConfirmed, setIdentityConfirmed] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [termsChecked, setTermsChecked] = useState(false);
  const [typedName, setTypedName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const contractRef = useRef<HTMLDivElement>(null);

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

  const handleScroll = () => {
    const el = contractRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) {
      setScrolledToBottom(true);
    }
  };

  const handleSign = async () => {
    if (typedName.trim().toLowerCase() !== signerName.toLowerCase()) {
      setError("Your typed name must match exactly: " + signerName);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/sign/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ typedName, consent: consentChecked, terms: termsChecked }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Signing failed");
      }
      setStep("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "An error occurred");
      setSubmitting(false);
    }
  };

  if (step === "done") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Contract Signed!</h1>
          <p className="text-gray-500 mt-2">
            Thank you, <strong>{signerName}</strong>. Your electronic signature has been recorded.
          </p>
          <div className="bg-gray-50 rounded-xl p-4 mt-6 text-left space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Contract</span>
              <span className="font-mono font-medium">{contract.contractNumber}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Project</span>
              <span className="font-medium text-right">{contract.projectName}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Amount</span>
              <span className="font-bold text-[#F97316]">{fmt(contract.total)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Signed by</span>
              <span className="font-medium">{signerName} ({signerRole})</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Date</span>
              <span className="font-medium">{new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</span>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-4">A copy has been sent to {signerEmail}. Keep this confirmation for your records.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-[#0A1628] text-white px-6 py-4 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="font-bold text-base">DADA HOUSE LLC</h1>
            <p className="text-xs text-blue-200 mt-0.5">Electronic Signature — {contract.contractNumber}</p>
          </div>
          <div className="text-right">
            <div className="text-xs text-blue-200">Signing as</div>
            <div className="text-sm font-medium">{signerName}</div>
          </div>
        </div>
      </div>

      {/* Steps indicator */}
      <div className="bg-white border-b border-gray-200 px-6 py-3">
        <div className="max-w-3xl mx-auto flex gap-6">
          {(["read", "identity", "sign"] as const).map((s, i) => {
            const labels = ["Read Contract", "Verify Identity", "Sign"];
            const stepIdx = ["read", "identity", "sign"].indexOf(step);
            const done = i < stepIdx;
            const active = s === step;
            return (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${done ? "bg-green-500 text-white" : active ? "bg-[#1B3FA8] text-white" : "bg-gray-200 text-gray-500"}`}>
                  {done ? "✓" : i + 1}
                </div>
                <span className={`text-sm hidden sm:inline ${active ? "font-semibold text-gray-900" : "text-gray-500"}`}>{labels[i]}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4 md:p-6">
        {/* STEP 1: READ */}
        {step === "read" && (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h2 className="font-semibold text-blue-900">Please Read Your Contract</h2>
                  <p className="text-sm text-blue-700 mt-0.5">Read the full contract before signing. Scroll to the bottom to continue.</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="p-4 border-b border-gray-100">
                <h3 className="font-bold text-gray-900">{contract.projectName}</h3>
                <p className="text-sm text-gray-500">{contract.projectAddress}</p>
                <p className="text-sm font-medium text-[#F97316] mt-1">{fmt(contract.total)}</p>
              </div>
              <div
                ref={contractRef}
                onScroll={handleScroll}
                className="p-5 h-[60vh] overflow-y-auto text-sm text-gray-700 leading-relaxed whitespace-pre-wrap font-mono"
                style={{ fontSize: "13px" }}
              >
                {contract.contractText || "Contract document loading..."}
              </div>
              {!scrolledToBottom && (
                <div className="p-3 bg-gray-50 border-t border-gray-100 flex items-center justify-center gap-2 text-sm text-gray-500">
                  <ChevronDown className="w-4 h-4 animate-bounce" /> Scroll down to read the full contract
                </div>
              )}
            </div>

            <button
              onClick={() => setStep("identity")}
              disabled={!scrolledToBottom}
              className="w-full py-3.5 bg-[#1B3FA8] text-white font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed hover:bg-blue-800 transition-colors"
            >
              I Have Read the Contract — Continue
            </button>
          </div>
        )}

        {/* STEP 2: IDENTITY */}
        {step === "identity" && (
          <div className="space-y-5">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-5">
              <h2 className="text-lg font-bold text-gray-900">Verify Your Identity</h2>
              <p className="text-sm text-gray-500">Confirm that you are the authorized signer for this contract.</p>

              <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Name on file</span>
                  <span className="font-semibold">{signerName}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Email</span>
                  <span className="font-medium">{signerEmail}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Role</span>
                  <span className="font-medium">{signerRole}</span>
                </div>
              </div>

              <label className="flex items-start gap-3 cursor-pointer p-3 bg-blue-50 rounded-xl border border-blue-200">
                <input
                  type="checkbox"
                  checked={identityConfirmed}
                  onChange={(e) => setIdentityConfirmed(e.target.checked)}
                  className="mt-0.5 w-5 h-5 accent-[#1B3FA8]"
                />
                <span className="text-sm text-blue-800">
                  I confirm that I am <strong>{signerName}</strong> and I am authorized to sign this contract on behalf of the customer or property owner.
                </span>
              </label>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setStep("read")} className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors">
                Back
              </button>
              <button
                onClick={() => setStep("sign")}
                disabled={!identityConfirmed}
                className="flex-[2] py-3 bg-[#1B3FA8] text-white font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed hover:bg-blue-800 transition-colors"
              >
                Continue to Sign
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: SIGN */}
        {step === "sign" && (
          <div className="space-y-5">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-5">
              <div className="flex items-center gap-2">
                <PenLine className="w-5 h-5 text-[#1B3FA8]" />
                <h2 className="text-lg font-bold text-gray-900">Sign the Contract</h2>
              </div>

              <div className="bg-[#0A1628] text-white rounded-xl p-4 space-y-1.5">
                <div className="flex justify-between text-sm"><span className="text-gray-400">Contract</span><span className="font-mono">{contract.contractNumber}</span></div>
                <div className="flex justify-between text-sm"><span className="text-gray-400">Project</span><span>{contract.projectName}</span></div>
                <div className="flex justify-between text-sm"><span className="text-gray-400">Total</span><span className="text-[#F97316] font-bold">{fmt(contract.total)}</span></div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Type your full name to sign electronically *
                </label>
                <input
                  type="text"
                  value={typedName}
                  onChange={(e) => setTypedName(e.target.value)}
                  placeholder={signerName}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl text-base focus:outline-none focus:border-[#1B3FA8] transition-colors"
                  style={{ fontFamily: "cursive", fontSize: "18px" }}
                />
                <p className="text-xs text-gray-400 mt-1">Must match exactly: <strong>{signerName}</strong></p>
              </div>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 w-5 h-5 accent-[#1B3FA8]"
                />
                <span className="text-sm text-gray-700">
                  I consent to use an electronic signature. I understand this electronic signature is legally binding and equivalent to a handwritten signature under the ESIGN Act.
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsChecked}
                  onChange={(e) => setTermsChecked(e.target.checked)}
                  className="mt-0.5 w-5 h-5 accent-[#1B3FA8]"
                />
                <span className="text-sm text-gray-700">
                  I have read, understand, and agree to all the terms and conditions in this contract, including the scope of work, payment terms, warranty, and cancellation policy.
                </span>
              </label>

              {error && (
                <div className="flex items-start gap-2 p-3 bg-red-50 rounded-xl border border-red-200 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {error}
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button onClick={() => setStep("identity")} className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors">
                Back
              </button>
              <button
                onClick={handleSign}
                disabled={submitting || !consentChecked || !termsChecked || typedName.trim().length === 0}
                className="flex-[2] py-3 bg-[#F97316] text-white font-bold rounded-xl text-base disabled:opacity-40 disabled:cursor-not-allowed hover:bg-orange-600 transition-colors flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Signing...</>
                ) : (
                  <><PenLine className="w-5 h-5" /> Sign Contract</>
                )}
              </button>
            </div>

            <p className="text-xs text-gray-400 text-center">
              By signing, you agree that your electronic signature is legally binding. Date: {new Date().toLocaleDateString()}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
