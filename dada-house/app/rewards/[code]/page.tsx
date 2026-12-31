"use client";
import { use, useEffect, useState } from "react";
import { Star, DollarSign, CheckCircle, Loader2, AlertCircle, Gift, Home, Phone } from "lucide-react";

type CampaignInfo = {
  code: string;
  ambassadorName: string | null;
  campaign: {
    name: string;
    publicHeadline: string | null;
    publicDescription: string | null;
    imageUrl: string | null;
    rewardType: string;
    rewardAmount: number;
    rewardDescription: string | null;
    eligibleServices: string[];
    newCustomersOnly: boolean;
    endDate: string | null;
    customTerms: string | null;
  } | null;
};

type ClaimResult = {
  firstName: string;
  rewardGranted: boolean;
  rewardType: string | null;
  rewardAmount: number;
  campaign: { name: string; publicHeadline: string | null } | null;
};

const SERVICES = [
  { icon: "❄️", name: "Air Conditioning", desc: "Repair & installation" },
  { icon: "🔥", name: "Heating", desc: "Repair & installation" },
  { icon: "🏗️", name: "Remodeling", desc: "Bathroom, kitchen, flooring, painting" },
  { icon: "🔧", name: "Handyman", desc: "TV mounting, door repairs, fans" },
  { icon: "🧹", name: "Pressure Washing", desc: "Driveways, exterior, decks" },
  { icon: "🌬️", name: "Air Duct Cleaning", desc: "Ducts & dryer vent cleaning" },
  { icon: "🛡️", name: "HVAC Maintenance Plan", desc: "$199/year — priority service" },
  { icon: "🏠", name: "Home Maintenance Plan", desc: "Annual exterior care from $389/yr" },
];

function rewardLabel(type: string, amount: number): string {
  switch (type) {
    case "loyalty_points": return `${amount.toLocaleString()} Reward Points`;
    case "promo_credit": return `$${amount.toFixed(2)} Service Credit`;
    case "percentage_discount": return `${amount}% Discount`;
    case "fixed_discount": return `$${amount.toFixed(2)} Discount`;
    case "free_service": return "Free Service";
    default: return `${amount} in rewards`;
  }
}

export default function ReferralLandingPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);

  const [info, setInfo] = useState<CampaignInfo | null>(null);
  const [pageError, setPageError] = useState("");
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", zipCode: "", consentSms: true });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [result, setResult] = useState<ClaimResult | null>(null);

  useEffect(() => {
    // Track click
    fetch(`/api/rewards/${code}`).then(r => r.json()).then(d => {
      if (d.error) setPageError(d.error);
      else setInfo(d);
    }).catch(() => setPageError("Unable to load. Please try again.")).finally(() => setLoading(false));
  }, [code]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.firstName.trim()) { setFormError("First name is required."); return; }
    if (!form.email.trim()) { setFormError("Email is required."); return; }
    if (form.phone.replace(/\D/g, "").length < 10) { setFormError("Please enter a valid 10-digit phone number."); return; }
    setSubmitting(true); setFormError("");
    try {
      const res = await fetch(`/api/rewards/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "An error occurred.");
      setResult(d);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Error. Please try again.");
    } finally { setSubmitting(false); }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A1628] to-[#1B3FA8] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-white animate-spin" />
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A1628] to-[#1B3FA8] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900 mb-2">Link Unavailable</h1>
          <p className="text-gray-500 text-sm mb-6">{pageError}</p>
          <a href="tel:+18449280875" className="block bg-[#1B3FA8] text-white py-3 rounded-xl font-semibold text-sm">
            Call DADA HOUSE: (844) 928-0875
          </a>
        </div>
      </div>
    );
  }

  if (result) {
    const reward = result.rewardType ? rewardLabel(result.rewardType, result.rewardAmount) : null;
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A1628] to-[#1B3FA8] p-4 flex flex-col items-center justify-start py-10">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
          <div className="bg-gradient-to-r from-[#1B3FA8] to-[#F97316] p-8 text-white text-center">
            <div className="text-5xl mb-3">🎉</div>
            <h1 className="text-2xl font-black mb-1">Welcome, {result.firstName}!</h1>
            <p className="text-white/80 text-sm">You're now part of the DADA HOUSE family</p>
          </div>

          {reward && (
            <div className="text-center px-6 py-6 border-b border-gray-100">
              <div className="inline-flex items-center gap-2 bg-yellow-50 border border-yellow-200 rounded-2xl px-6 py-4">
                <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
                <div className="text-left">
                  <p className="text-2xl font-black text-gray-900">{reward}</p>
                  <p className="text-xs text-gray-500 font-medium">Added to your DADA HOUSE account</p>
                </div>
              </div>
            </div>
          )}

          <div className="px-6 py-5">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Our Services</p>
            <div className="grid grid-cols-2 gap-2">
              {SERVICES.map(s => (
                <div key={s.name} className="bg-gray-50 rounded-xl p-3">
                  <span className="text-xl">{s.icon}</span>
                  <p className="text-xs font-semibold text-gray-800 mt-1">{s.name}</p>
                  <p className="text-[10px] text-gray-400">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="px-6 pb-6 space-y-3">
            <a href="https://dada-house.com/booking"
              className="block w-full bg-[#F97316] text-white text-center py-3.5 rounded-xl font-bold text-sm">
              Book a Service Now →
            </a>
            <a href="tel:+18449280875"
              className="block w-full bg-[#0A1628] text-white text-center py-3.5 rounded-xl font-bold text-sm">
              Call Us: (844) 928-0875
            </a>
          </div>
        </div>
        <p className="text-white/40 text-xs mt-6 text-center">DADA HOUSE · Houston, TX · dada-house.com</p>
      </div>
    );
  }

  const campaign = info?.campaign;
  const reward = campaign ? rewardLabel(campaign.rewardType, campaign.rewardAmount) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0A1628] to-[#1B3FA8] p-4 flex flex-col items-center justify-start py-10">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0A1628] to-[#1B3FA8] p-8 text-white text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-white/15 rounded-2xl mb-4">
            <Home className="w-7 h-7 text-white" />
          </div>
          <p className="text-sm text-blue-200 font-medium mb-2">You've Been Invited!</p>
          <h1 className="text-2xl font-black leading-tight">
            {campaign?.publicHeadline ?? `Claim Your DADA HOUSE ${reward ?? "Reward"}`}
          </h1>
          {info?.ambassadorName && (
            <p className="text-white/60 text-xs mt-2">Referred by {info.ambassadorName}</p>
          )}
          {campaign?.endDate && (
            <p className="mt-2 text-xs text-orange-300">
              ⏰ Offer ends {new Date(campaign.endDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
            </p>
          )}
        </div>

        {/* Campaign details */}
        {campaign && (
          <div className="px-6 py-5 border-b border-gray-100">
            {reward && (
              <div className="flex items-center gap-3 bg-orange-50 border border-orange-200 rounded-xl px-4 py-3 mb-4">
                <Gift className="w-5 h-5 text-[#F97316] shrink-0" />
                <div>
                  <p className="font-bold text-gray-900">Receive {reward}</p>
                  {campaign.publicDescription && <p className="text-xs text-gray-600 mt-0.5">{campaign.publicDescription}</p>}
                </div>
              </div>
            )}
            {campaign.eligibleServices.length > 0 && (
              <p className="text-xs text-gray-500">
                <span className="font-medium">Eligible services:</span> {campaign.eligibleServices.join(", ")}
              </p>
            )}
            {campaign.newCustomersOnly && (
              <p className="text-xs text-orange-600 mt-1">★ New customers only</p>
            )}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-gray-600 text-center">
            {campaign ? "Create your free account to claim your reward — takes 30 seconds." : "Sign up for DADA HOUSE home services."}
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">First Name *</label>
              <input value={form.firstName} onChange={e => setForm(p => ({ ...p, firstName: e.target.value }))} placeholder="John"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Last Name</label>
              <input value={form.lastName} onChange={e => setForm(p => ({ ...p, lastName: e.target.value }))} placeholder="Smith"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Email *</label>
            <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="john@example.com"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Phone Number *</label>
            <input type="tel" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="(713) 000-0000"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">ZIP Code</label>
            <input value={form.zipCode} onChange={e => setForm(p => ({ ...p, zipCode: e.target.value }))} placeholder="77001"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
          </div>

          <label className="flex items-start gap-2 cursor-pointer">
            <input type="checkbox" checked={form.consentSms} onChange={e => setForm(p => ({ ...p, consentSms: e.target.checked }))}
              className="mt-0.5 rounded border-gray-300 text-[#1B3FA8]" />
            <span className="text-xs text-gray-500">
              I agree to receive service-related text messages from DADA HOUSE. Reply STOP to opt out.
              {campaign?.customTerms && ` ${campaign.customTerms}`}
            </span>
          </label>

          {formError && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{formError}</p>
          )}

          <button type="submit" disabled={submitting}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#F97316] text-white font-bold rounded-xl hover:bg-orange-600 disabled:opacity-60 text-sm">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gift className="w-4 h-4" />}
            {reward ? `Claim My ${reward}` : "Sign Up Free"}
          </button>

          <p className="text-[10px] text-gray-400 text-center">
            DADA HOUSE · Houston, TX · Licensed & Insured · (844) 928-0875
            {info?.ambassadorName && ` · Referred by ${info.ambassadorName}`}
          </p>
        </form>
      </div>
      <p className="text-white/40 text-xs mt-6 text-center">dada-house.com</p>
    </div>
  );
}
