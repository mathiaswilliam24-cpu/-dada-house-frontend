"use client";
import { useEffect, useState, useCallback } from "react";
import { Award, Plus, X, Loader2, Star, DollarSign, Percent, Gift, Edit } from "lucide-react";

type Campaign = {
  id: string; name: string; publicHeadline: string | null;
  rewardType: string; rewardAmount: number; status: string;
  newCustomersOnly: boolean; existingCustomersAllowed: boolean;
  totalRegistrations: number; totalRewardsGranted: number;
  startDate: string | null; endDate: string | null;
  defaultCommissionRate: number | null; createdAt: string;
  _count: { referralLinks: number; attributions: number };
};

const REWARD_TYPES = [
  { value: "loyalty_points", label: "Loyalty Points", icon: Star },
  { value: "promo_credit", label: "Promotional Credit ($)", icon: DollarSign },
  { value: "percentage_discount", label: "% Discount", icon: Percent },
  { value: "fixed_discount", label: "Fixed Discount ($)", icon: DollarSign },
  { value: "free_service", label: "Free Service", icon: Gift },
  { value: "custom", label: "Custom Reward", icon: Award },
];

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-500",
  ACTIVE: "bg-green-100 text-green-700",
  PAUSED: "bg-yellow-100 text-yellow-700",
  ENDED: "bg-gray-100 text-gray-500",
};

function rewardLabel(type: string, amount: number): string {
  switch (type) {
    case "loyalty_points": return `${amount.toLocaleString()} pts`;
    case "promo_credit": return `$${amount.toFixed(2)} credit`;
    case "percentage_discount": return `${amount}% off`;
    case "fixed_discount": return `$${amount.toFixed(2)} off`;
    case "free_service": return "Free service";
    default: return `${amount}`;
  }
}

export default function RewardCampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    name: "", publicHeadline: "", publicDescription: "", rewardType: "promo_credit",
    rewardAmount: "500", minimumPurchaseAmount: "", maximumRegistrations: "",
    totalBudget: "", rewardExpirationDays: "365",
    newCustomersOnly: false, existingCustomersAllowed: true,
    defaultCommissionRate: "", startDate: "", endDate: "", customTerms: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ambassador/campaigns");
      const d = await res.json();
      setCampaigns(d.campaigns ?? []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  const f = (k: keyof typeof form, v: string | boolean) => setForm(p => ({ ...p, [k]: v }));

  async function create() {
    if (!form.name.trim()) { setErr("Campaign name required."); return; }
    setCreating(true); setErr("");
    try {
      const res = await fetch("/api/admin/ambassador/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          rewardAmount: parseFloat(form.rewardAmount) || 0,
          minimumPurchaseAmount: form.minimumPurchaseAmount ? parseFloat(form.minimumPurchaseAmount) : undefined,
          maximumRegistrations: form.maximumRegistrations ? parseInt(form.maximumRegistrations) : undefined,
          totalBudget: form.totalBudget ? parseFloat(form.totalBudget) : undefined,
          rewardExpirationDays: form.rewardExpirationDays ? parseInt(form.rewardExpirationDays) : undefined,
          defaultCommissionRate: form.defaultCommissionRate ? parseFloat(form.defaultCommissionRate) : undefined,
          status: "DRAFT",
        }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error ?? "Error"); }
      setShowCreate(false);
      await load();
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); }
    finally { setCreating(false); }
  }

  async function updateStatus(id: string, status: string) {
    await fetch("/api/admin/ambassador/campaigns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await load();
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-[#1B3FA8]" /> Reward Campaigns
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">Define what referred customers receive when they sign up</p>
        </div>
        <button onClick={() => { setShowCreate(true); setErr(""); }}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#1B3FA8] text-white rounded-lg text-sm font-semibold hover:bg-[#1535A0]">
          <Plus className="w-4 h-4" /> New Campaign
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#1B3FA8]" /></div>
      ) : campaigns.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Award className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No campaigns yet. Create your first reward campaign!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map(c => (
            <div key={c.id} className="bg-white border border-gray-200 rounded-xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-gray-900">{c.name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[c.status] ?? "bg-gray-100 text-gray-500"}`}>
                      {c.status}
                    </span>
                  </div>
                  {c.publicHeadline && <p className="text-sm text-gray-600 mb-2">{c.publicHeadline}</p>}
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span className="font-semibold text-[#1B3FA8]">{rewardLabel(c.rewardType, c.rewardAmount)}</span>
                    <span>{c._count.attributions} referrals</span>
                    <span>{c._count.referralLinks} links</span>
                    {c.defaultCommissionRate && <span>{c.defaultCommissionRate}% commission override</span>}
                    {c.newCustomersOnly && <span>New customers only</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {c.status === "DRAFT" && (
                    <button onClick={() => updateStatus(c.id, "ACTIVE")}
                      className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700">
                      Activate
                    </button>
                  )}
                  {c.status === "ACTIVE" && (
                    <button onClick={() => updateStatus(c.id, "PAUSED")}
                      className="px-3 py-1.5 bg-yellow-500 text-white rounded-lg text-xs font-medium hover:bg-yellow-600">
                      Pause
                    </button>
                  )}
                  {c.status === "PAUSED" && (
                    <button onClick={() => updateStatus(c.id, "ACTIVE")}
                      className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700">
                      Resume
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="font-bold text-gray-900 flex items-center gap-2"><Award className="w-4 h-4" /> New Reward Campaign</h2>
              <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Campaign Name *</label>
                <input value={form.name} onChange={e => f("name", e.target.value)} placeholder="Summer Referral 2026"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Public Headline</label>
                <input value={form.publicHeadline} onChange={e => f("publicHeadline", e.target.value)}
                  placeholder="Claim Your $500 DADA HOUSE Service Credit!"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Reward Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {REWARD_TYPES.map(rt => (
                    <button key={rt.value} onClick={() => f("rewardType", rt.value)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm text-left transition-colors ${form.rewardType === rt.value ? "bg-[#1B3FA8] text-white border-[#1B3FA8]" : "border-gray-200 text-gray-700 hover:border-[#1B3FA8]"}`}>
                      <rt.icon className="w-4 h-4 shrink-0" />{rt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Reward Amount {form.rewardType === "loyalty_points" ? "(points)" : form.rewardType === "percentage_discount" ? "(%)" : "($)"}
                  </label>
                  <input type="number" min="0" value={form.rewardAmount} onChange={e => f("rewardAmount", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Commission Rate Override (%)</label>
                  <input type="number" min="0" max="100" step="0.5" value={form.defaultCommissionRate}
                    onChange={e => f("defaultCommissionRate", e.target.value)} placeholder="Leave blank to use ambassador rate"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Max Registrations</label>
                  <input type="number" min="0" value={form.maximumRegistrations} onChange={e => f("maximumRegistrations", e.target.value)} placeholder="Unlimited"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Total Budget ($)</label>
                  <input type="number" min="0" value={form.totalBudget} onChange={e => f("totalBudget", e.target.value)} placeholder="Unlimited"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Start Date</label>
                  <input type="date" value={form.startDate} onChange={e => f("startDate", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">End Date</label>
                  <input type="date" value={form.endDate} onChange={e => f("endDate", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]" />
                </div>
              </div>

              <div className="space-y-2">
                {[
                  { key: "newCustomersOnly", label: "New customers only" },
                  { key: "existingCustomersAllowed", label: "Existing customers allowed" },
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form[key as keyof typeof form] as boolean}
                      onChange={e => f(key as keyof typeof form, e.target.checked)}
                      className="rounded border-gray-300 text-[#1B3FA8]" />
                    <span className="text-sm text-gray-700">{label}</span>
                  </label>
                ))}
              </div>

              {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}
            </div>

            <div className="flex gap-3 p-5 border-t">
              <button onClick={() => setShowCreate(false)}
                className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={create} disabled={creating}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#1B3FA8] text-white rounded-lg text-sm font-semibold hover:bg-[#1535A0]">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4" />}
                Create Campaign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
