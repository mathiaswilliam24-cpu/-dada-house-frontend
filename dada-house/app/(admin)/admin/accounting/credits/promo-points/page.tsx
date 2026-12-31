"use client";
import { useEffect, useState, useCallback } from "react";
import { Star, Loader2, CheckCircle2, UserPlus, User, Gift, Megaphone } from "lucide-react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";

const PRESETS = [
  { label: "Welcome Bonus",   points: 500,  reason: "Welcome bonus — new customer" },
  { label: "Referral Reward", points: 1000, reason: "Referral bonus" },
  { label: "Spring Promo",    points: 2000, reason: "Spring 2026 promotion" },
  { label: "VIP Gift",        points: 5000, reason: "VIP loyalty gift" },
];

type RecentRow = {
  id: string;
  points: number;
  description: string;
  createdAt: string;
  customer: { id: string; name: string; email: string | null; phone: string | null };
};

type Result = {
  ok: boolean;
  isNew: boolean;
  customer: { id: string; name: string; email: string | null; phone: string | null };
  newBalance: number;
  dollarValue: number;
};

export default function PromoPointsPage() {
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [name, setName]                 = useState("");
  const [points, setPoints]             = useState(500);
  const [reason, setReason]             = useState(PRESETS[0].reason);
  const [submitting, setSubmitting]     = useState(false);
  const [error, setError]               = useState("");
  const [result, setResult]             = useState<Result | null>(null);
  const [recent, setRecent]             = useState<RecentRow[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(true);

  const loadRecent = useCallback(() => {
    fetch("/api/admin/loyalty/promo")
      .then((r) => r.json())
      .then((d) => { setRecent(d.rows ?? []); setLoadingRecent(false); })
      .catch(() => setLoadingRecent(false));
  }, []);

  useEffect(() => { loadRecent(); }, [loadRecent]);

  const applyPreset = (p: typeof PRESETS[0]) => {
    setPoints(p.points);
    setReason(p.reason);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOrPhone.trim()) { setError("Enter an email or phone number."); return; }
    if (points < 1) { setError("Enter at least 1 point."); return; }
    if (!reason.trim()) { setError("Enter a reason."); return; }

    setSubmitting(true);
    setError("");
    setResult(null);

    const res = await fetch("/api/admin/loyalty/promo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emailOrPhone: emailOrPhone.trim(), name: name.trim() || undefined, points, reason }),
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) { setError(data.error ?? "Failed to give points."); return; }
    setResult(data);
    setEmailOrPhone("");
    setName("");
    loadRecent();
  };

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Promo Points</h1>
          <p className="text-gray-500 text-sm mt-0.5">Give loyalty points to prospects or existing customers to attract them</p>
        </div>
        <Link
          href="/admin/mkt/sms/points"
          className="flex items-center gap-2 px-4 py-2.5 bg-[#1B3FA8] text-white text-sm font-semibold rounded-xl hover:bg-[#1535A0] shrink-0"
        >
          <Megaphone className="w-4 h-4" /> Launch as Campaign
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Form ── */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-purple-500" />
            <h2 className="font-bold text-gray-900">Give Points</h2>
          </div>

          {/* Quick presets */}
          <div>
            <p className="text-xs text-gray-500 font-medium mb-2">Quick presets</p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                    reason === p.reason
                      ? "bg-purple-600 text-white border-purple-600"
                      : "bg-white text-gray-600 border-gray-200 hover:border-purple-400 hover:text-purple-600"
                  }`}
                >
                  {p.label} · {p.points.toLocaleString()} pts
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Email or Phone *</label>
              <input
                type="text"
                value={emailOrPhone}
                onChange={(e) => setEmailOrPhone(e.target.value)}
                placeholder="wanda@email.com or (832) 555-0123"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-purple-400"
              />
              <p className="text-xs text-gray-400 mt-1">If not found, a prospect account will be created automatically.</p>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Customer Name <span className="font-normal text-gray-400">(optional — for new prospects)</span></label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Wanda Johnson"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Points to Give *</label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={points}
                  onChange={(e) => setPoints(parseInt(e.target.value) || 0)}
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-purple-400"
                />
                <div className="bg-purple-50 rounded-xl px-4 py-2.5 text-center min-w-[90px]">
                  <p className="text-xs text-purple-600 font-medium">= {formatCurrency(points / 100)}</p>
                  <p className="text-xs text-purple-400">off their bill</p>
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Campaign / Reason *</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Spring 2026 promotion"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-purple-400"
              />
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-purple-600 text-white rounded-xl font-bold text-sm hover:bg-purple-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              {submitting
                ? <><Loader2 className="w-4 h-4 animate-spin" />Sending…</>
                : <><Star className="w-4 h-4" />Give {points.toLocaleString()} Points</>}
            </button>
          </form>

          {/* Success result */}
          {result && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
                <p className="font-bold text-green-800">Points sent successfully!</p>
                {result.isNew && (
                  <span className="ml-auto text-xs font-semibold bg-blue-100 text-blue-700 rounded-full px-2 py-0.5 flex items-center gap-1">
                    <UserPlus className="w-3 h-3" />New account
                  </span>
                )}
              </div>
              <div className="bg-white rounded-lg p-3 text-sm space-y-1">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-gray-400" />
                  <span className="font-semibold text-gray-900">{result.customer.name}</span>
                </div>
                {result.customer.email && <p className="text-gray-500 text-xs">{result.customer.email}</p>}
                {result.customer.phone && <p className="text-gray-500 text-xs">{result.customer.phone}</p>}
                <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                  <span className="text-gray-500 text-xs">New balance</span>
                  <span className="font-black text-purple-700">{result.newBalance.toLocaleString()} pts = {formatCurrency(result.dollarValue)}</span>
                </div>
              </div>
              <p className="text-xs text-green-700">
                {result.isNew
                  ? "A prospect account was created. Points will appear automatically on their payment page when they book."
                  : "Points will appear automatically on their next payment link."}
              </p>
            </div>
          )}
        </div>

        {/* ── Recent distributions ── */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="font-bold text-gray-900 mb-4">Recent Distributions</h2>
          {loadingRecent ? (
            <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></div>
          ) : recent.length === 0 ? (
            <div className="text-center py-8">
              <Star className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No promo points distributed yet</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
              {recent.map((row) => (
                <div key={row.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">{row.customer.name}</p>
                    <p className="text-xs text-gray-400 truncate">{row.description}</p>
                    <p className="text-xs text-gray-300">{new Date(row.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <p className="text-sm font-black text-purple-700">+{row.points.toLocaleString()} pts</p>
                    <p className="text-xs text-purple-400">= {formatCurrency(row.points / 100)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
