"use client";
import { useEffect, useState, useCallback } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Image from "next/image";
import { Loader2, CheckCircle2, CreditCard, DollarSign, Smartphone, Wallet, Star, ChevronDown, ChevronUp } from "lucide-react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, CardNumberElement, CardExpiryElement, CardCvcElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { formatCurrency } from "@/lib/utils";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "pk_test_placeholder");

type Invoice = {
  id: string;
  estimateNumber: string;
  clientName: string;
  clientEmail?: string | null;
  total: number;
  loyaltyDiscount?: number;
  walletCredit?: number;
  lineItems: Array<{ desc: string; rate: number; qty: number; amount: number }>;
  additionalDetails: string | null;
  templateColor: string;
  paidAt: string | null;
  paymentMethod: string | null;
  sentByName: string | null;
};

// ── Rewards Bar (auto-loads, zero input required) ─────────────────────────────

type Perks = { loyaltyPoints: number; loyaltyDollarValue: number; walletCredit: number };
type RewardStatus = "idle" | "loading" | "none" | "ready";

function RewardsBar({ token, onApplied }: { token: string; onApplied: () => void }) {
  const [status, setStatus]       = useState<RewardStatus>("loading");
  const [perks, setPerks]         = useState<Perks>({ loyaltyPoints: 0, loyaltyDollarValue: 0, walletCredit: 0 });
  const [pointsInput, setPointsInput] = useState("");
  const [walletInput, setWalletInput] = useState("");
  const [applying, setApplying]   = useState<"points" | "wallet" | null>(null);
  const [error, setError]         = useState("");
  const [appliedMsg, setAppliedMsg] = useState("");

  useEffect(() => {
    fetch(`/api/pay/${token}/perks`)
      .then((r) => r.json())
      .then((d: Perks) => {
        if (d.loyaltyPoints === 0 && d.walletCredit === 0) { setStatus("none"); return; }
        setPerks(d);
        setPointsInput(String(d.loyaltyPoints));
        setWalletInput(d.walletCredit > 0 ? d.walletCredit.toFixed(2) : "");
        setStatus("ready");
      })
      .catch(() => setStatus("none"));
  }, [token]);

  const applyPoints = async () => {
    const pts = parseInt(pointsInput, 10);
    if (!pts || pts <= 0) { setError("Enter a valid number of points."); return; }
    setApplying("points"); setError("");
    const res = await fetch(`/api/pay/${token}/loyalty`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points: pts }),
    });
    const data = await res.json();
    setApplying(null);
    if (!res.ok) { setError(data.error ?? "Could not apply points."); return; }
    setAppliedMsg(`✓ ${pts.toLocaleString()} pts (${formatCurrency(data.discount)}) applied!`);
    setPerks((p) => ({ ...p, loyaltyPoints: data.remainingPoints ?? 0, loyaltyDollarValue: data.remainingDollarValue ?? 0 }));
    setPointsInput(String(data.remainingPoints ?? 0));
    onApplied();
  };

  const applyWallet = async () => {
    const amt = parseFloat(walletInput);
    if (!amt || amt <= 0) { setError("Enter a valid amount."); return; }
    setApplying("wallet"); setError("");
    const res = await fetch(`/api/pay/${token}/wallet`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: amt }),
    });
    const data = await res.json();
    setApplying(null);
    if (!res.ok) { setError(data.error ?? "Could not apply credit."); return; }
    setAppliedMsg((prev) => prev + (prev ? "  •  " : "") + `✓ ${formatCurrency(data.discount)} wallet applied!`);
    setPerks((p) => ({ ...p, walletCredit: data.newWalletBalance ?? 0 }));
    setWalletInput(data.newWalletBalance > 0 ? String(data.newWalletBalance) : "");
    onApplied();
  };

  if (status === "loading") return (
    <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex items-center gap-2 text-xs text-amber-700">
      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />Checking your DADA HOUSE rewards…
    </div>
  );
  if (status === "none") return null;

  return (
    <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-orange-200 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-orange-100">
        <Star className="w-4 h-4 text-orange-500 shrink-0" />
        <p className="text-sm font-black text-orange-900">Your DADA HOUSE Rewards</p>
        {appliedMsg && <span className="ml-auto text-xs font-semibold text-green-700 bg-green-100 rounded-full px-2 py-0.5">{appliedMsg}</span>}
      </div>

      <div className="p-4 space-y-3">
        {/* Wallet credit row */}
        {perks.walletCredit > 0 && (
          <div className="bg-white rounded-xl border border-orange-200 p-3 flex items-center gap-3">
            <Wallet className="w-8 h-8 text-orange-400 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-500 font-medium">Wallet Credit</p>
              <p className="text-lg font-black text-orange-700">{formatCurrency(perks.walletCredit)}</p>
              <div className="flex items-center gap-2 mt-1">
                <div className="relative flex-1">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
                  <input
                    type="number" min="0.01" step="0.01" max={perks.walletCredit}
                    value={walletInput}
                    onChange={(e) => setWalletInput(e.target.value)}
                    className="w-full pl-5 pr-2 py-1.5 border border-orange-200 rounded-lg text-xs focus:outline-none focus:border-orange-400"
                  />
                </div>
                <button
                  onClick={applyWallet}
                  disabled={!!applying}
                  className="shrink-0 px-3 py-1.5 bg-orange-500 text-white rounded-lg text-xs font-bold hover:bg-orange-600 disabled:opacity-50 transition-colors flex items-center gap-1"
                >
                  {applying === "wallet" ? <Loader2 className="w-3 h-3 animate-spin" /> : "Apply"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Loyalty points row */}
        {perks.loyaltyPoints > 0 && (
          <div className="bg-white rounded-xl border border-purple-200 p-3 flex items-center gap-3">
            <Star className="w-8 h-8 text-purple-400 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-500 font-medium">Reward Points</p>
              <p className="text-lg font-black text-purple-700">{perks.loyaltyPoints.toLocaleString()} pts <span className="text-sm font-semibold text-purple-500">= {formatCurrency(perks.loyaltyDollarValue)}</span></p>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="number" min={1} max={perks.loyaltyPoints}
                  value={pointsInput}
                  onChange={(e) => setPointsInput(e.target.value)}
                  placeholder="pts"
                  className="flex-1 px-2 py-1.5 border border-purple-200 rounded-lg text-xs focus:outline-none focus:border-purple-400"
                />
                <button
                  onClick={applyPoints}
                  disabled={!!applying}
                  className="shrink-0 px-3 py-1.5 bg-purple-600 text-white rounded-lg text-xs font-bold hover:bg-purple-700 disabled:opacity-50 transition-colors flex items-center gap-1"
                >
                  {applying === "points" ? <Loader2 className="w-3 h-3 animate-spin" /> : "Apply"}
                </button>
              </div>
              {pointsInput && !isNaN(parseInt(pointsInput)) && parseInt(pointsInput) > 0 && (
                <p className="text-xs text-purple-500 mt-1">= {formatCurrency(parseInt(pointsInput) / 100)} off</p>
              )}
            </div>
          </div>
        )}

        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    </div>
  );
}

type Method = "zelle" | "card" | "cash" | "cashapp" | null;

function PayPage() {
  const { token } = useParams<{ token: string }>();
  const searchParams = useSearchParams();
  const initMethod = (searchParams.get("method") as Method) ?? null;

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [method, setMethod] = useState<Method>(initMethod);
  const [paid, setPaid] = useState(false);

  const reloadInvoice = useCallback(() => {
    fetch(`/api/pay/${token}`)
      .then((r) => r.json())
      .then((d) => { if (d.invoice) setInvoice(d.invoice); })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    fetch(`/api/pay/${token}`)
      .then((r) => r.json())
      .then(async (d) => {
        if (d.error) { setError("Invoice not found or link is invalid."); setLoading(false); return; }
        setInvoice(d.invoice);
        if (d.invoice.paidAt) { setPaid(true); setLoading(false); return; }

        // Cash App Pay can complete via a full redirect back to this page (app-switch
        // on mobile) rather than resolving in-page — finalize it here if so.
        const redirectStatus = searchParams.get("redirect_status");
        const paymentIntentId = searchParams.get("payment_intent");
        if (redirectStatus === "succeeded" && paymentIntentId) {
          await fetch(`/api/pay/${token}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "cashapp-paid", paymentIntentId }),
          }).catch(() => {});
          setPaid(true);
        }
        setLoading(false);
      })
      .catch(() => { setError("Failed to load invoice."); setLoading(false); });
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#1B3FA8]" />
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-gray-500 text-lg">{error || "Invoice not found."}</p>
          <p className="text-gray-400 text-sm mt-2">Please contact DADA HOUSE at (844) 928-0875</p>
        </div>
      </div>
    );
  }

  if (paid || invoice.paidAt) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-sm w-full text-center">
          <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-black text-gray-900 mb-2">All Paid!</h1>
          <p className="text-gray-500 mb-1">Invoice #{invoice.estimateNumber}</p>
          <p className="text-3xl font-black text-green-600 mb-4">{formatCurrency(invoice.total)}</p>
          <p className="text-sm text-gray-400">Thank you, {invoice.clientName}! 🎉</p>
          <p className="text-xs text-gray-400 mt-4">DADA HOUSE · (844) 928-0875</p>
        </div>
      </div>
    );
  }

  const color = invoice.templateColor || "#1B3FA8";

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div style={{ backgroundColor: color }} className="px-4 py-6 text-white text-center">
        <div className="inline-block bg-white rounded-xl px-4 py-2 mb-2">
          <Image src="/logo dada house.png" alt="DADA HOUSE" width={120} height={56} className="object-contain" />
        </div>
        <p className="text-sm opacity-70">Invoice #{invoice.estimateNumber}</p>
        <p className="text-4xl font-black mt-3">{formatCurrency(invoice.total)}</p>
        <p className="text-sm opacity-80 mt-1">Due from {invoice.clientName}</p>
        {!!invoice.walletCredit && invoice.walletCredit > 0 && (
          <p className="inline-block mt-2 mr-1 text-xs font-semibold bg-white/15 rounded-full px-3 py-1">Wallet credit applied: −{formatCurrency(invoice.walletCredit)}</p>
        )}
        {!!invoice.loyaltyDiscount && invoice.loyaltyDiscount > 0 && (
          <p className="inline-block mt-2 text-xs font-semibold bg-white/15 rounded-full px-3 py-1">Reward points applied: −{formatCurrency(invoice.loyaltyDiscount)}</p>
        )}
      </div>

      <div className="max-w-md mx-auto px-4 py-6 space-y-4">
        {/* Line items summary */}
        <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
          {invoice.lineItems.filter((i) => i.desc).map((item, idx) => (
            <div key={idx} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="text-sm font-medium text-gray-900">{item.desc}</p>
                <p className="text-xs text-gray-400">Qty: {item.qty} × {formatCurrency(item.rate)}</p>
              </div>
              <p className="text-sm font-bold text-gray-900">{formatCurrency(item.amount)}</p>
            </div>
          ))}
          <div className="flex items-center justify-between px-4 py-3">
            <p className="font-bold text-gray-900">Total</p>
            <p className="text-lg font-black" style={{ color }}>{formatCurrency(invoice.total)}</p>
          </div>
        </div>

        {/* Rewards bar — auto-detects points & wallet, zero input required */}
        {!paid && invoice.total > 0 && (
          <RewardsBar token={token} onApplied={reloadInvoice} />
        )}

        {/* Fully covered by wallet/points — no card needed */}
        {!paid && invoice.total <= 0 && (
          <WalletCoveredButton token={token} onPaid={() => setPaid(true)} />
        )}

        {/* Payment method selection */}
        {!paid && invoice.total > 0 && !method && (
          <div className="space-y-3">
            <p className="text-sm font-bold text-gray-600 text-center">Choose how you'd like to pay</p>
            <button
              onClick={() => setMethod("zelle")}
              className="w-full flex items-center gap-4 p-4 bg-purple-600 text-white rounded-2xl font-bold text-left hover:bg-purple-700 transition-colors"
            >
              <Smartphone className="w-7 h-7 shrink-0" />
              <div>
                <p className="font-bold">Pay with Zelle</p>
                <p className="text-xs font-normal opacity-80">Send directly from your bank app</p>
              </div>
            </button>
            <button
              onClick={() => setMethod("card")}
              className="w-full flex items-center gap-4 p-4 bg-green-600 text-white rounded-2xl font-bold text-left hover:bg-green-700 transition-colors"
            >
              <CreditCard className="w-7 h-7 shrink-0" />
              <div>
                <p className="font-bold">Pay with Credit/Debit Card</p>
                <p className="text-xs font-normal opacity-80">Secure payment via Stripe · credit cards +3% fee, debit no fee</p>
              </div>
            </button>
            <button
              onClick={() => setMethod("cashapp")}
              className="w-full flex items-center gap-4 p-4 text-white rounded-2xl font-bold text-left transition-colors"
              style={{ backgroundColor: "#00D632" }}
            >
              <Wallet className="w-7 h-7 shrink-0" />
              <div>
                <p className="font-bold">Pay with Cash App</p>
                <p className="text-xs font-normal opacity-80">Scan or approve in the Cash App · no fee</p>
              </div>
            </button>
            <button
              onClick={() => setMethod("cash")}
              className="w-full flex items-center gap-4 p-4 bg-gray-600 text-white rounded-2xl font-bold text-left hover:bg-gray-700 transition-colors"
            >
              <DollarSign className="w-7 h-7 shrink-0" />
              <div>
                <p className="font-bold">Pay with Cash</p>
                <p className="text-xs font-normal opacity-80">Pay your technician directly</p>
              </div>
            </button>
          </div>
        )}

        {/* Zelle flow */}
        {method === "zelle" && (
          <div className="bg-white rounded-2xl border border-purple-200 p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <button onClick={() => setMethod(null)} className="text-xs text-gray-400 hover:text-gray-600">← Back</button>
            </div>
            <h2 className="font-black text-gray-900 text-lg">Pay via Zelle</h2>
            <div className="bg-purple-50 rounded-xl p-4 space-y-2">
              <p className="text-xs font-bold text-purple-700 uppercase tracking-wider">Send payment to</p>
              <p className="text-base font-bold text-gray-900">payment@dada-house.com</p>
              <p className="text-sm text-gray-600">Company name: <span className="font-semibold">DADA HOUSE LLC</span></p>
              <p className="text-xl font-black text-purple-700 mt-2">{formatCurrency(invoice.total)}</p>
            </div>
            <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
              <p className="text-sm text-amber-800 font-medium">
                After sending payment, please show the Zelle confirmation screen to your technician for verification.
              </p>
            </div>
            <p className="text-xs text-gray-400 text-center">
              Your technician will mark the invoice as paid once confirmed.
            </p>
          </div>
        )}

        {/* Card flow */}
        {method === "card" && (
          <div className="bg-white rounded-2xl border border-green-200 p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <button onClick={() => setMethod(null)} className="text-xs text-gray-400 hover:text-gray-600">← Back</button>
            </div>
            <h2 className="font-black text-gray-900 text-lg">Pay by Card</h2>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
              A 3% processing fee applies to <strong>credit</strong> cards only, added automatically to the charge. Debit cards have no fee.
            </div>
            <Elements stripe={stripePromise}>
              <StripeForm
                token={token}
                total={invoice.total}
                onSuccess={() => { setPaid(true); }}
              />
            </Elements>
          </div>
        )}

        {/* Cash App flow */}
        {method === "cashapp" && (
          <div className="bg-white rounded-2xl border border-green-200 p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <button onClick={() => setMethod(null)} className="text-xs text-gray-400 hover:text-gray-600">← Back</button>
            </div>
            <h2 className="font-black text-gray-900 text-lg">Pay with Cash App</h2>
            <CashAppPanel token={token} total={invoice.total} onSuccess={() => { setPaid(true); }} />
          </div>
        )}

        {/* Cash flow */}
        {method === "cash" && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <button onClick={() => setMethod(null)} className="text-xs text-gray-400 hover:text-gray-600">← Back</button>
            </div>
            <h2 className="font-black text-gray-900 text-lg">Pay with Cash</h2>
            <div className="bg-gray-50 rounded-xl p-4 space-y-2">
              <p className="text-sm text-gray-700">
                Pay <span className="font-bold text-gray-900">{formatCurrency(invoice.total)}</span> in cash directly to your DADA HOUSE technician at the time of service.
              </p>
            </div>
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
              <p className="text-sm text-blue-800 font-medium">
                Your technician will mark the invoice as paid and you'll receive a receipt by email.
              </p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center pt-2">
          <p className="text-xs text-gray-400">TX: 7001 South Texas 6 STE 246, Houston, TX 77083</p>
          <p className="text-xs text-gray-400">NC: 106 Thompson Street, Jacksonville, NC 28540</p>
          <p className="text-xs text-gray-400 mt-1">(844) 928-0875 · customerservice@dada-house.com</p>
          {invoice.sentByName && <p className="text-xs text-gray-300 mt-1">Prepared by {invoice.sentByName}</p>}
        </div>
      </div>
    </div>
  );
}

function StripeForm({ token, total, onSuccess }: { token: string; total: number; onSuccess: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [stripeError, setStripeError] = useState("");
  const [succeeded, setSucceeded] = useState(false);
  const [fee, setFee] = useState<number | null>(null);
  const [cardholderName, setCardholderName] = useState("");
  const [zip, setZip] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    if (!cardholderName.trim() || !zip.trim()) {
      setStripeError("Please enter the name on the card and billing ZIP code.");
      return;
    }
    setProcessing(true);
    setStripeError("");

    const cardNumberElement = elements.getElement(CardNumberElement);
    if (!cardNumberElement) { setProcessing(false); return; }

    const { paymentMethod, error: pmError } = await stripe.createPaymentMethod({
      type: "card",
      card: cardNumberElement,
      billing_details: { name: cardholderName.trim(), address: { postal_code: zip.trim() } },
    });
    if (pmError || !paymentMethod) {
      setStripeError(pmError?.message ?? "Failed to process card");
      setProcessing(false);
      return;
    }

    const res = await fetch(`/api/pay/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "charge-card", paymentMethodId: paymentMethod.id }),
    });
    const d = await res.json();

    if (!res.ok) {
      setStripeError(d.error ?? "Payment failed. Please try again.");
      setProcessing(false);
      return;
    }

    if (d.status === "requires_action") {
      const { error, paymentIntent } = await stripe.confirmCardPayment(d.clientSecret);
      if (error) {
        setStripeError(error.message ?? "Payment failed. Please try again.");
        setProcessing(false);
        return;
      }
      if (paymentIntent?.status === "succeeded") {
        await fetch(`/api/pay/${token}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "card-paid", paymentIntentId: paymentIntent.id }),
        });
      }
    }

    setFee(d.cardFee ?? 0);
    setSucceeded(true);
    onSuccess();
    setProcessing(false);
  };

  if (succeeded) {
    return (
      <div className="text-center py-6">
        <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
        <p className="font-bold text-gray-900">Payment successful!</p>
        {fee !== null && (
          <p className="text-sm text-gray-500 mt-1">
            {fee > 0 ? `Includes a ${formatCurrency(fee)} credit card processing fee.` : "No card fee applied — paid by debit card."}
          </p>
        )}
        <p className="text-sm text-gray-500 mt-1">A receipt has been sent to your email.</p>
      </div>
    );
  }

  const elementStyle = { style: { base: { fontSize: "16px" } } };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="text-xs text-gray-500 font-medium mb-1 block">Name on Card</label>
        <input
          type="text"
          value={cardholderName}
          onChange={(e) => setCardholderName(e.target.value)}
          placeholder="Jane Doe"
          className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-[#1B3FA8]"
        />
      </div>
      <div>
        <label className="text-xs text-gray-500 font-medium mb-1 block">Card Number</label>
        <div className="border border-gray-200 rounded-xl p-3">
          <CardNumberElement options={elementStyle} />
        </div>
      </div>
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="text-xs text-gray-500 font-medium mb-1 block">Expiry</label>
          <div className="border border-gray-200 rounded-xl p-3">
            <CardExpiryElement options={elementStyle} />
          </div>
        </div>
        <div className="flex-1">
          <label className="text-xs text-gray-500 font-medium mb-1 block">CVC</label>
          <div className="border border-gray-200 rounded-xl p-3">
            <CardCvcElement options={elementStyle} />
          </div>
        </div>
      </div>
      <div>
        <label className="text-xs text-gray-500 font-medium mb-1 block">Billing ZIP Code</label>
        <input
          type="text"
          inputMode="numeric"
          value={zip}
          onChange={(e) => setZip(e.target.value)}
          placeholder="77083"
          className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-[#1B3FA8]"
        />
      </div>
      {stripeError && <p className="text-xs text-red-600">{stripeError}</p>}
      <button
        type="submit"
        disabled={!stripe || processing}
        className="w-full py-3.5 bg-green-600 text-white rounded-xl font-bold text-base hover:bg-green-700 disabled:opacity-60 transition-colors"
      >
        {processing ? <><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Processing…</> : `Pay ${formatCurrency(total)} (+3% if credit)`}
      </button>
      <p className="text-[11px] text-gray-400 text-center">Credit cards: +3% processing fee, added automatically. Debit cards: no fee. The exact fee charged is shown on your receipt.</p>
    </form>
  );
}

function CashAppPanel({ token, total, onSuccess }: { token: string; total: number; onSuccess: () => void }) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    fetch(`/api/pay/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create-cashapp-intent" }),
    })
      .then((r) => r.json())
      .then((d) => { if (d.clientSecret) setClientSecret(d.clientSecret); else setLoadError(true); })
      .catch(() => setLoadError(true));
  }, [token]);

  if (loadError) return <p className="text-sm text-red-500">Failed to initialize Cash App Pay. Please try again.</p>;
  if (!clientSecret) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>;

  return (
    <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: "stripe" } }}>
      <CashAppForm token={token} total={total} onSuccess={onSuccess} />
    </Elements>
  );
}

function CashAppForm({ token, total, onSuccess }: { token: string; total: number; onSuccess: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [stripeError, setStripeError] = useState("");
  const [succeeded, setSucceeded] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setProcessing(true);
    setStripeError("");

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/pay/${token}?method=cashapp`,
      },
      redirect: "if_required",
    });

    if (error) {
      setStripeError(error.message ?? "Payment failed. Please try again.");
      setProcessing(false);
      return;
    }

    if (paymentIntent?.status === "succeeded") {
      await fetch(`/api/pay/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cashapp-paid", paymentIntentId: paymentIntent.id }),
      });
      setSucceeded(true);
      onSuccess();
    }
    setProcessing(false);
  };

  if (succeeded) {
    return (
      <div className="text-center py-6">
        <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
        <p className="font-bold text-gray-900">Payment successful!</p>
        <p className="text-sm text-gray-500 mt-1">A receipt has been sent to your email.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      {stripeError && <p className="text-xs text-red-600">{stripeError}</p>}
      <button
        type="submit"
        disabled={!stripe || processing}
        className="w-full py-3.5 text-white rounded-xl font-bold text-base disabled:opacity-60 transition-colors"
        style={{ backgroundColor: "#00D632" }}
      >
        {processing ? <><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Processing…</> : `Pay ${formatCurrency(total)} with Cash App`}
      </button>
    </form>
  );
}

function WalletCoveredButton({ token, onPaid }: { token: string; onPaid: () => void }) {
  const [loading, setLoading] = useState(false);

  const complete = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/pay/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete-with-wallet" }),
      });
      if (!res.ok) throw new Error(await res.text());
      onPaid();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Error completing payment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-green-50 border border-green-200 rounded-2xl p-6 text-center space-y-4">
      <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto" />
      <div>
        <p className="font-bold text-green-900 text-lg">Fully Covered!</p>
        <p className="text-green-700 text-sm mt-1">Your rewards (points and/or wallet credit) cover this invoice completely — no card needed.</p>
      </div>
      <button
        onClick={complete}
        disabled={loading}
        className="w-full py-3.5 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
        {loading ? "Processing…" : "Complete — $0.00 Due"}
      </button>
    </div>
  );
}

export default function PayPageWrapper() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-[#1B3FA8]" /></div>}>
      <PayPage />
    </Suspense>
  );
}
