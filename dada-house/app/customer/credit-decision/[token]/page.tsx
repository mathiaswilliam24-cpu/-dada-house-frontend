"use client";

import { useEffect, useState, use } from "react";
import Image from "next/image";
import {
  CheckCircle2, RefreshCcw, Wallet,
  AlertCircle, Loader2,
} from "lucide-react";

type AdjustmentData = {
  adjustmentNumber: string;
  serviceName: string | null;
  propertyAddress: string | null;
  customerExplanation: string | null;
  originalContractAmount: number;
  totalAlreadyPaid: number;
  completedWorkAmount: number;
  additionalMaterialsApproved: number;
  additionalLaborApproved: number;
  discounts: number;
  applicableTaxes: number;
  revisedInvoiceTotal: number;
  availableCredit: number;
};

type Customer = { firstName: string; lastName: string | null };
type PageData = {
  request: { id: string; expiresAt: string };
  adjustment: AdjustmentData;
  customer: Customer;
};

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

type DecisionType = "REFUND" | "KEEP_WALLET" | null;

export default function CreditDecisionPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);

  const [status, setStatus] = useState<"loading" | "ready" | "expired" | "done" | "already_done" | "error">("loading");
  const [data, setData] = useState<PageData | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [decisionType, setDecisionType] = useState<DecisionType>(null);
  const [customerName, setCustomerName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);


  useEffect(() => {
    fetch(`/api/customer/credit-decision/${token}`)
      .then(async (res) => {
        if (res.status === 409) { setStatus("already_done"); return; }
        if (res.status === 410) { setStatus("expired"); return; }
        if (!res.ok) throw new Error(await res.text());
        const d = await res.json();
        setData(d);
        setStatus("ready");
      })
      .catch((e) => {
        setErrorMsg(e.message);
        setStatus("error");
      });
  }, [token]);

  const availableCredit = data?.adjustment.availableCredit ?? 0;

  const canSubmit = !!(customerName.trim() && agreed && decisionType);

  const handleSubmit = async () => {
    if (!canSubmit || !data) return;
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = { decisionType, customerName };
      if (decisionType === "REFUND") payload.refundAmount = availableCredit;
      if (decisionType === "KEEP_WALLET") payload.walletAmount = availableCredit;

      const res = await fetch(`/api/customer/credit-decision/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(await res.text());
      setSubmitted(true);
      setStatus("done");
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Error submitting your decision");
    } finally {
      setSubmitting(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-[#0A1628] flex items-center justify-center">
        <Loader2 className="text-white animate-spin" size={36} />
      </div>
    );
  }

  if (status === "expired") {
    return (
      <ErrorPage
        title="Link Expired"
        message="This credit decision link has expired. Please contact DADA HOUSE to request a new one."
      />
    );
  }

  if (status === "already_done") {
    return (
      <ErrorPage
        title="Already Submitted"
        message="You have already submitted your credit decision. Please contact DADA HOUSE if you have questions."
        success
      />
    );
  }

  if (status === "error") {
    return <ErrorPage title="Invalid Link" message={errorMsg || "This link is not valid."} />;
  }

  if (status === "done") {
    const doneMessage = decisionType === "KEEP_WALLET"
      ? "Your credit has been added to your DADA HOUSE wallet instantly. You can use it on your next service — no waiting."
      : "Your refund request has been received. Processing typically takes 5–10 business days depending on your payment method.";

    return (
      <div className="min-h-screen bg-[#0A1628] flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={32} className="text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Thank You!</h1>
          <p className="text-gray-600 mb-6">{doneMessage}</p>
          <div className="bg-gray-50 rounded-xl p-4 text-left space-y-1 text-sm mb-6">
            <p><span className="text-gray-500">Adjustment:</span> <span className="font-medium">{data?.adjustment.adjustmentNumber}</span></p>
            <p><span className="text-gray-500">Amount:</span> <span className="font-medium text-green-700">{fmt(availableCredit)}</span></p>
            <p><span className="text-gray-500">Decision:</span> <span className="font-medium">{decisionType?.replace(/_/g, " ")}</span></p>
          </div>
          <p className="text-xs text-gray-400">DADA HOUSE · TX &amp; NC · (844) 928-0875</p>
        </div>
      </div>
    );
  }

  if (!data) return null;
  const adj = data.adjustment;
  const cust = data.customer;

  return (
    <div className="min-h-screen bg-[#0A1628]" style={{ color: "inherit" }}>
      {/* Header */}
      <header className="bg-[#0A1628] border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#F97316] rounded-xl flex items-center justify-center">
            <span className="text-white font-black text-sm">DH</span>
          </div>
          <span className="text-white font-bold text-lg">DADA HOUSE</span>
        </div>
        <span className="text-white/60 text-sm">{adj.adjustmentNumber}</span>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Greeting */}
        <div className="text-center pt-2">
          <h1 className="text-3xl font-black text-white mb-2">
            You have a credit of <span className="text-[#F97316]">{fmt(adj.availableCredit)}</span>
          </h1>
          <p className="text-white/70">Hi {cust.firstName}, please choose how you&apos;d like to use it.</p>
        </div>

        {/* Summary Card */}
        <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-5 text-white space-y-3">
          {adj.serviceName && <p className="font-semibold text-lg">{adj.serviceName}</p>}
          {adj.propertyAddress && <p className="text-white/70 text-sm">{adj.propertyAddress}</p>}
          <div className="border-t border-white/10 pt-3 grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-white/50">Amount Paid</p>
              <p className="font-semibold">{fmt(adj.totalAlreadyPaid)}</p>
            </div>
            <div>
              <p className="text-white/50">Revised Invoice</p>
              <p className="font-semibold">{fmt(adj.revisedInvoiceTotal)}</p>
            </div>
            <div>
              <p className="text-white/50">Your Credit</p>
              <p className="font-black text-[#F97316] text-xl">{fmt(adj.availableCredit)}</p>
            </div>
          </div>
        </div>

        {/* Options */}
        <div className="space-y-3">
          <p className="text-white/70 text-sm font-medium uppercase tracking-wider">Choose an option</p>

          {/* Option A — Refund */}
          <OptionCard
            letter="A"
            title="Request a Refund"
            desc={`Receive ${fmt(adj.availableCredit)} back to your original payment method. Processing time: 5–10 business days.`}
            icon={<RefreshCcw size={20} />}
            selected={decisionType === "REFUND"}
            onClick={() => setDecisionType("REFUND")}
          />

          {/* Option B — Keep in Wallet */}
          <OptionCard
            letter="B"
            title="Keep Credit for Future Services"
            desc={`Store ${fmt(adj.availableCredit)} in your DADA HOUSE wallet. Use it on any future service.`}
            icon={<Wallet size={20} />}
            selected={decisionType === "KEEP_WALLET"}
            onClick={() => setDecisionType("KEEP_WALLET")}
          />

        </div>

        {/* Confirmation */}
        {decisionType && (
          <div className="bg-white rounded-2xl p-6 space-y-4">
            <h2 className="font-bold text-gray-900 text-lg">Confirm Your Selection</h2>

            {adj.customerExplanation && (
              <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
                <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-1">Note from DADA HOUSE</p>
                <p className="text-sm text-blue-900">{adj.customerExplanation}</p>
              </div>
            )}

            <div className="bg-gray-50 rounded-xl p-4 text-sm space-y-1">
              <p className="font-medium text-gray-900">Summary</p>
              <p className="text-gray-600">Customer: {cust.firstName} {cust.lastName}</p>
              <p className="text-gray-600">Adjustment: {adj.adjustmentNumber}</p>
              <p className="text-gray-600">Total Credit: <span className="font-semibold text-green-700">{fmt(adj.availableCredit)}</span></p>
              <p className="text-gray-600">Your Choice: <span className="font-semibold">{decisionType.replace(/_/g, " ")}</span></p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your Full Name *</label>
              <input
                type="text"
                placeholder="Type your full name to confirm"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A1628]"
              />
            </div>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 rounded"
              />
              <span className="text-sm text-gray-600">
                I confirm my selection and understand that this decision is final. DADA HOUSE will process my request accordingly.
              </span>
            </label>

            <button
              onClick={handleSubmit}
              disabled={!canSubmit || submitting}
              className="w-full py-3.5 bg-[#0A1628] text-white font-bold rounded-xl hover:bg-[#0d1f38] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
              {submitting ? "Submitting…" : "Confirm My Selection"}
            </button>
          </div>
        )}

        <p className="text-center text-white/40 text-xs pb-8">
          DADA HOUSE · TX &amp; NC · (844) 928-0875 · This link expires on {data ? new Date(data.request.expiresAt).toLocaleDateString() : ""}
        </p>
      </main>
    </div>
  );
}

function OptionCard({
  letter, title, desc, icon, selected, onClick, children,
}: {
  letter: string;
  title: string;
  desc: string;
  icon: React.ReactNode;
  selected: boolean;
  onClick: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-2xl border-2 cursor-pointer transition-all ${selected ? "border-[#F97316] bg-[#F97316]/10" : "border-white/10 bg-white/5 hover:bg-white/10"}`}
      onClick={onClick}
    >
      <div className="p-4 flex items-start gap-4">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${selected ? "bg-[#F97316]" : "bg-white/10"}`}>
          <span className="text-white font-black text-sm">{letter}</span>
        </div>
        <div className="flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className={`font-semibold ${selected ? "text-white" : "text-white/90"}`}>{title}</h3>
            <div className={`mt-0.5 ${selected ? "text-[#F97316]" : "text-white/40"}`}>{icon}</div>
          </div>
          <p className="text-white/60 text-sm mt-0.5">{desc}</p>
        </div>
      </div>
      {children && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}

function ErrorPage({ title, message, success = false }: { title: string; message: string; success?: boolean }) {
  return (
    <div className="min-h-screen bg-[#0A1628] flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full text-center">
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${success ? "bg-green-100" : "bg-red-100"}`}>
          {success
            ? <CheckCircle2 size={32} className="text-green-600" />
            : <AlertCircle size={32} className="text-red-500" />}
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{title}</h1>
        <p className="text-gray-600 mb-6">{message}</p>
        <p className="text-xs text-gray-400">DADA HOUSE · TX &amp; NC · (844) 928-0875</p>
      </div>
    </div>
  );
}
