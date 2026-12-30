"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Receipt, Loader2, CheckCircle2, Clock, ExternalLink, AlertCircle, Wallet, ChevronDown, ChevronUp, Minus } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

type ClientInvoice = {
  id: string;
  invoiceKind: "tech" | "appointment";
  type: "tech" | "appointment";
  number: string;
  amount: number;
  loyaltyDiscount: number;
  walletCredit: number;
  status: string;
  paidAt: string | null;
  paymentToken: string | null;
  paymentMethod: string | null;
  templateColor: string;
  createdAt: string;
  sentByName: string;
  description: string;
};

const methodLabel = (m: string | null) =>
  m === "ZELLE" ? "Zelle" : m === "CARD" ? "Card" : m === "CASH" ? "Cash" : "";

function WalletApplyPanel({
  invoice,
  walletBalance,
  onApplied,
}: {
  invoice: ClientInvoice;
  walletBalance: number;
  onApplied: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [inputAmount, setInputAmount] = useState("");
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const maxApplicable = Math.min(walletBalance, invoice.amount);

  const handleApply = async () => {
    const amt = parseFloat(inputAmount);
    if (!amt || amt <= 0) { setError("Enter a valid amount."); return; }
    if (amt > maxApplicable + 0.001) { setError(`Maximum applicable: ${formatCurrency(maxApplicable)}`); return; }

    setApplying(true);
    setError("");
    const res = await fetch("/api/client/wallet/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: invoice.invoiceKind === "tech" ? "estimate" : "invoice", id: invoice.id, amount: amt }),
    });
    const data = await res.json();
    setApplying(false);
    if (!res.ok) { setError(data.error ?? "Failed to apply credit."); return; }
    setSuccess(true);
    setTimeout(onApplied, 1200);
  };

  if (success) {
    return (
      <div className="mt-3 flex items-center gap-2 text-sm text-green-700 font-medium bg-green-50 rounded-xl px-4 py-3">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        Wallet credit applied! Refreshing…
      </div>
    );
  }

  return (
    <div className="mt-3">
      <button
        onClick={() => setExpanded((p) => !p)}
        className="w-full flex items-center justify-between gap-2 text-sm font-semibold text-[#F97316] bg-orange-50 border border-orange-200 rounded-xl px-4 py-2.5 hover:bg-orange-100 transition-colors"
      >
        <span className="flex items-center gap-1.5">
          <Wallet className="w-4 h-4" />
          Use wallet credit ({formatCurrency(walletBalance)} available)
        </span>
        {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      {expanded && (
        <div className="mt-2 bg-orange-50 border border-orange-200 rounded-xl p-4 space-y-3">
          <p className="text-xs text-orange-800">
            Your wallet credit will be deducted from this invoice. You can apply up to{" "}
            <span className="font-bold">{formatCurrency(maxApplicable)}</span>.
          </p>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                max={maxApplicable}
                value={inputAmount}
                onChange={(e) => setInputAmount(e.target.value)}
                placeholder={maxApplicable.toFixed(2)}
                className="w-full pl-6 pr-3 py-2.5 border border-orange-300 rounded-xl text-sm focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <button
              onClick={() => setInputAmount(maxApplicable.toFixed(2))}
              className="text-xs font-semibold text-[#F97316] border border-orange-300 rounded-xl px-3 hover:bg-orange-100 transition-colors"
            >
              Max
            </button>
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            onClick={handleApply}
            disabled={applying || !inputAmount}
            className="w-full py-2.5 bg-[#F97316] text-white rounded-xl font-bold text-sm hover:bg-orange-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            {applying ? <><Loader2 className="w-4 h-4 animate-spin" />Applying…</> : <>
              <Minus className="w-4 h-4" />
              Apply {inputAmount ? formatCurrency(parseFloat(inputAmount) || 0) : "credit"}
            </>}
          </button>
        </div>
      )}
    </div>
  );
}

export default function ClientInvoicesPage() {
  const [invoices, setInvoices] = useState<ClientInvoice[]>([]);
  const [totalOwed, setTotalOwed] = useState(0);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/client/invoices")
      .then((r) => r.json())
      .then((d) => {
        setInvoices(d.invoices ?? []);
        setTotalOwed(d.totalOwed ?? 0);
        setWalletBalance(d.walletBalance ?? 0);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const unpaid = invoices.filter((i) => i.status !== "PAID");
  const paid = invoices.filter((i) => i.status === "PAID");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Invoices</h1>
        <p className="text-gray-500 text-sm mt-0.5">Review and pay your DADA HOUSE invoices</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#1B3FA8]" /></div>
      ) : invoices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
          <Receipt className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-400">No invoices yet</p>
          <p className="text-gray-300 text-sm mt-1">Invoices will appear here once your technician sends them</p>
        </div>
      ) : (
        <>
          {/* Wallet balance banner */}
          {walletBalance > 0 && (
            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5 flex items-center gap-4">
              <Wallet className="w-8 h-8 text-[#F97316] shrink-0" />
              <div>
                <p className="font-bold text-orange-900">Wallet Credit Available</p>
                <p className="text-sm text-orange-700">
                  You have <span className="font-bold">{formatCurrency(walletBalance)}</span> in your DADA HOUSE wallet — apply it to any unpaid invoice below before paying.
                </p>
              </div>
            </div>
          )}

          {/* Outstanding balance banner */}
          {totalOwed > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-center gap-4">
              <AlertCircle className="w-8 h-8 text-amber-500 shrink-0" />
              <div className="flex-1">
                <p className="font-bold text-amber-900">Outstanding Balance</p>
                <p className="text-sm text-amber-700">You have {unpaid.length} unpaid invoice{unpaid.length !== 1 ? "s" : ""} totaling {formatCurrency(totalOwed)}</p>
              </div>
            </div>
          )}

          {/* Unpaid invoices */}
          {unpaid.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider">Unpaid</h2>
              {unpaid.map((inv) => (
                <div key={inv.id} className="bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden">
                  <div style={{ backgroundColor: inv.templateColor }} className="px-4 py-2 flex items-center justify-between">
                    <p className="text-white text-xs font-bold">Invoice #{inv.number}</p>
                    <p className="text-white/80 text-xs">{new Date(inv.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-gray-900">{inv.description}</p>
                        <p className="text-xs text-gray-500 mt-0.5">Prepared by {inv.sentByName}</p>
                        {inv.walletCredit > 0 && (
                          <p className="text-xs text-orange-600 mt-0.5 font-medium">Wallet credit applied: −{formatCurrency(inv.walletCredit)}</p>
                        )}
                        {inv.loyaltyDiscount > 0 && (
                          <p className="text-xs text-purple-600 mt-0.5 font-medium">Reward points applied: −{formatCurrency(inv.loyaltyDiscount)}</p>
                        )}
                        <div className="flex items-center gap-1 mt-2">
                          <Clock className="w-3.5 h-3.5 text-amber-500" />
                          <span className="text-xs text-amber-600 font-medium">Payment pending</span>
                        </div>
                      </div>
                      <p className="text-2xl font-black text-gray-900">{formatCurrency(inv.amount)}</p>
                    </div>

                    {/* Apply wallet credit */}
                    {walletBalance > 0 && inv.amount > 0 && (
                      <WalletApplyPanel
                        invoice={inv}
                        walletBalance={walletBalance}
                        onApplied={load}
                      />
                    )}

                    {inv.paymentToken && (
                      <Link
                        href={`/pay/${inv.paymentToken}`}
                        className="mt-3 flex items-center justify-center gap-2 w-full py-3 bg-[#1B3FA8] text-white rounded-xl font-bold text-sm hover:bg-[#1A3490] transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Pay Now — {formatCurrency(inv.amount)}
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Paid invoices */}
          {paid.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider">Paid</h2>
              {paid.map((inv) => (
                <div key={inv.id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                  <div className="px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">Invoice #{inv.number}</p>
                        <p className="text-xs text-gray-400">{inv.description}</p>
                        {inv.paidAt && (
                          <p className="text-xs text-green-600">
                            Paid {new Date(inv.paidAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                            {inv.paymentMethod ? ` via ${methodLabel(inv.paymentMethod)}` : ""}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="text-lg font-black text-green-600">{formatCurrency(inv.amount)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
