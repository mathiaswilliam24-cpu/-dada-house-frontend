"use client";
import { useEffect, useState } from "react";
import { use } from "react";
import { CheckCircle, Loader2, Star, AlertCircle } from "lucide-react";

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

type PageInfo = {
  points: number;
  claimExpiresAt: string | null;
  pointsExpireDays: number;
  prospectPhone: string | null;
};

type ClaimResult = {
  firstName: string;
  points: number;
  pointsExpiresAt: string;
};

export default function ClaimPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);

  const [info, setInfo] = useState<PageInfo | null>(null);
  const [pageError, setPageError] = useState("");
  const [alreadyClaimed, setAlreadyClaimed] = useState(false);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "" });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [claimed, setClaimed] = useState<ClaimResult | null>(null);

  useEffect(() => {
    fetch(`/api/claim/${token}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          if (d.claimed) setAlreadyClaimed(true);
          else setPageError(d.error);
        } else {
          setInfo(d);
          if (d.prospectPhone) {
            const digits = d.prospectPhone.replace(/\D/g, "");
            setForm((p) => ({ ...p, phone: digits.slice(-10) }));
          }
        }
      })
      .catch(() => setPageError("Unable to load. Please try again."))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.firstName.trim()) { setFormError("First name is required."); return; }
    if (!form.email.trim()) { setFormError("Email is required."); return; }
    if (!form.phone.trim() || form.phone.replace(/\D/g, "").length < 10) {
      setFormError("Please enter your 10-digit phone number."); return;
    }
    setSubmitting(true); setFormError("");
    try {
      const res = await fetch(`/api/claim/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "An error occurred.");
      setClaimed(d);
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

  if (alreadyClaimed) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A1628] to-[#1B3FA8] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900 mb-2">Points Already Claimed!</h1>
          <p className="text-gray-500 text-sm">Your rewards points have already been saved to your account.</p>
          <a href="tel:+18449280875" className="mt-6 block bg-[#1B3FA8] text-white py-3 rounded-xl font-semibold text-sm">
            Call DADA HOUSE: (844) 928-0875
          </a>
        </div>
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A1628] to-[#1B3FA8] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900 mb-2">Link Invalid or Expired</h1>
          <p className="text-gray-500 text-sm">This link is no longer valid. Please contact us to get your reward points.</p>
          <a href="tel:+18449280875" className="mt-6 block bg-[#1B3FA8] text-white py-3 rounded-xl font-semibold text-sm">
            Call DADA HOUSE: (844) 928-0875
          </a>
        </div>
      </div>
    );
  }

  if (claimed) {
    const expiry = new Date(claimed.pointsExpiresAt).toLocaleDateString("en-US", {
      month: "long", day: "numeric", year: "numeric",
    });
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A1628] to-[#1B3FA8] p-4 flex flex-col items-center justify-start py-10">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#1B3FA8] to-[#F97316] p-8 text-white text-center">
            <div className="text-5xl mb-3">🎉</div>
            <h1 className="text-2xl font-black mb-1">Congratulations, {claimed.firstName}!</h1>
            <p className="text-white/80 text-sm">Your reward points have been saved</p>
          </div>

          {/* Points badge */}
          <div className="text-center px-6 py-6 border-b border-gray-100">
            <div className="inline-flex items-center gap-2 bg-yellow-50 border border-yellow-200 rounded-2xl px-6 py-4">
              <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
              <div>
                <p className="text-3xl font-black text-gray-900">{claimed.points.toLocaleString()}</p>
                <p className="text-xs text-gray-500 font-medium">DADA HOUSE Reward Points</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-gray-400">
              Valid until <span className="font-semibold text-gray-700">{expiry}</span>
            </p>
          </div>

          {/* Use points on */}
          <div className="px-6 py-5">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Use your points on any service</p>
            <div className="grid grid-cols-2 gap-2">
              {SERVICES.map((s) => (
                <div key={s.name} className="bg-gray-50 rounded-xl p-3">
                  <span className="text-xl">{s.icon}</span>
                  <p className="text-xs font-semibold text-gray-800 mt-1">{s.name}</p>
                  <p className="text-[10px] text-gray-400">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="px-6 pb-6 space-y-3">
            <a
              href="https://dada-house.com/booking"
              className="block w-full bg-[#F97316] text-white text-center py-3.5 rounded-xl font-bold text-sm"
            >
              Book a Service Now →
            </a>
            <a
              href="tel:+18449280875"
              className="block w-full bg-[#0A1628] text-white text-center py-3.5 rounded-xl font-bold text-sm"
            >
              Call Us: (844) 928-0875
            </a>
          </div>
        </div>

        <p className="text-white/40 text-xs mt-6 text-center">
          DADA HOUSE · Houston, TX · dada-house.com
        </p>
      </div>
    );
  }

  // Claim form
  const expiryDate = info?.claimExpiresAt
    ? new Date(info.claimExpiresAt).toLocaleDateString("en-US", { month: "long", day: "numeric" })
    : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0A1628] to-[#1B3FA8] p-4 flex flex-col items-center justify-start py-10">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0A1628] to-[#1B3FA8] p-8 text-white text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-white/15 rounded-2xl mb-4">
            <Star className="w-7 h-7 text-yellow-300 fill-yellow-300" />
          </div>
          <h1 className="text-2xl font-black mb-1">
            {info?.points.toLocaleString()} Reward Points
          </h1>
          <p className="text-white/80 text-sm">Reserved for you by DADA HOUSE</p>
          {expiryDate && (
            <p className="mt-2 text-xs text-orange-300 font-medium">⏰ Claim by {expiryDate}</p>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-gray-600 text-center">
            Save your points by creating your free account — takes 30 seconds.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">First Name *</label>
              <input
                value={form.firstName}
                onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))}
                placeholder="John"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Last Name</label>
              <input
                value={form.lastName}
                onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))}
                placeholder="Smith"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Email *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="john@example.com"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Phone Number *</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="(713) 000-0000"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
            />
          </div>

          {formError && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{formError}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#F97316] text-white font-bold rounded-xl hover:bg-orange-600 disabled:opacity-60 text-sm"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Star className="w-4 h-4" />}
            Claim My {info?.points.toLocaleString()} Points
          </button>

          <p className="text-[10px] text-gray-400 text-center">
            Points expire {info?.pointsExpireDays} days after claiming. By claiming, you agree to receive
            service-related messages from DADA HOUSE. Reply STOP to opt out.
          </p>
        </form>
      </div>

      <p className="text-white/40 text-xs mt-6 text-center">
        DADA HOUSE · Houston, TX · dada-house.com
      </p>
    </div>
  );
}
