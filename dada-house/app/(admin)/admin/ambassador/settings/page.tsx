"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";

type Settings = {
  "ambassador.defaultCommissionRate": string;
  "ambassador.validationDays": string;
  "ambassador.minimumPayout": string;
  "ambassador.attributionDuration": string;
  "ambassador.programEnabled": string;
  "ambassador.selfReferralPrevention": string;
  "ambassador.newCustomersOnly": string;
  "ambassador.maxPayoutPerMonth": string;
  "ambassador.autoApproval": string;
  "ambassador.mentorEnabled": string;
  "ambassador.directShare": string;
  "ambassador.mentorShare": string;
  "ambassador.promoCredit": string;
};

const ATTRIBUTION_OPTIONS = [
  { value: "lifetime", label: "Lifetime (forever)" },
  { value: "365", label: "1 year (365 days)" },
  { value: "180", label: "6 months (180 days)" },
  { value: "90", label: "90 days" },
  { value: "60", label: "60 days" },
  { value: "30", label: "30 days" },
];

export default function AmbassadorSettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/ambassador/settings")
      .then((r) => r.json())
      .then((d) => setSettings(d.settings))
      .catch(() => setError("Failed to load settings"));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/ambassador/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error("Save failed");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  function update(key: keyof Settings, value: string) {
    setSettings((s) => s ? { ...s, [key]: value } : s);
  }

  if (!settings) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-48" />
          <div className="h-4 bg-gray-100 rounded w-80" />
          <div className="h-32 bg-gray-100 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Program Settings</h1>
        <p className="text-sm text-gray-500 mt-1">
          Global configuration for the Ambassador & Referral Program.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Program Toggle */}
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Program Status</h2>
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <p className="text-sm font-medium text-gray-900">Ambassador Program Enabled</p>
              <p className="text-xs text-gray-500 mt-0.5">
                When disabled, no new referrals are tracked and ambassador portals show maintenance mode.
              </p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                className="sr-only"
                checked={settings["ambassador.programEnabled"] === "true"}
                onChange={(e) => update("ambassador.programEnabled", e.target.checked ? "true" : "false")}
              />
              <div
                onClick={() => update("ambassador.programEnabled", settings["ambassador.programEnabled"] === "true" ? "false" : "true")}
                className={`w-11 h-6 rounded-full cursor-pointer transition-colors ${
                  settings["ambassador.programEnabled"] === "true" ? "bg-green-500" : "bg-gray-300"
                }`}
              >
                <div
                  className={`w-5 h-5 bg-white rounded-full shadow mt-0.5 transition-transform ${
                    settings["ambassador.programEnabled"] === "true" ? "translate-x-5.5" : "translate-x-0.5"
                  }`}
                />
              </div>
            </div>
          </label>
        </div>

        {/* Commission Settings */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-5">
          <h2 className="text-sm font-semibold text-gray-700">Commission</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Default Commission Rate (%)
            </label>
            <p className="text-xs text-gray-500 mb-2">
              Applied to new ambassadors with no custom rate. Each ambassador can have their own rate.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={settings["ambassador.defaultCommissionRate"]}
                onChange={(e) => update("ambassador.defaultCommissionRate", e.target.value)}
                className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-500">% of actual payment amount (excluding wallet/promo credits)</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Validation Period (days)
            </label>
            <p className="text-xs text-gray-500 mb-2">
              Commissions stay PENDING for this many days before becoming AVAILABLE for payout.
              Protects against refunds and chargebacks.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="90"
                value={settings["ambassador.validationDays"]}
                onChange={(e) => update("ambassador.validationDays", e.target.value)}
                className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-500">days (0 = immediately available)</span>
            </div>
          </div>
        </div>

        {/* Payout Settings */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-5">
          <h2 className="text-sm font-semibold text-gray-700">Payouts</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Minimum Payout Amount ($)
            </label>
            <p className="text-xs text-gray-500 mb-2">
              Ambassadors cannot request a payout below this amount.
            </p>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">$</span>
              <input
                type="number"
                min="0"
                step="5"
                value={settings["ambassador.minimumPayout"]}
                onChange={(e) => update("ambassador.minimumPayout", e.target.value)}
                className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Maximum Payout Per Month ($)
            </label>
            <p className="text-xs text-gray-500 mb-2">
              Set to 0 for no limit. Caps total payout requests per ambassador per calendar month.
            </p>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">$</span>
              <input
                type="number"
                min="0"
                step="50"
                value={settings["ambassador.maxPayoutPerMonth"]}
                onChange={(e) => update("ambassador.maxPayoutPerMonth", e.target.value)}
                className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-500">(0 = unlimited)</span>
            </div>
          </div>
        </div>

        {/* Attribution Settings */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-5">
          <h2 className="text-sm font-semibold text-gray-700">Attribution</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Attribution Duration
            </label>
            <p className="text-xs text-gray-500 mb-2">
              How long a referral attribution stays active after a customer first books.
              Commissions apply to all subsequent payments within this window.
            </p>
            <select
              value={settings["ambassador.attributionDuration"]}
              onChange={(e) => update("ambassador.attributionDuration", e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {ATTRIBUTION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={settings["ambassador.selfReferralPrevention"] === "true"}
                onChange={(e) => update("ambassador.selfReferralPrevention", e.target.checked ? "true" : "false")}
              />
              <div>
                <p className="text-sm font-medium text-gray-900">Prevent Self-Referral</p>
                <p className="text-xs text-gray-500">
                  Ambassadors cannot refer themselves (detected by email/phone match).
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={settings["ambassador.newCustomersOnly"] === "true"}
                onChange={(e) => update("ambassador.newCustomersOnly", e.target.checked ? "true" : "false")}
              />
              <div>
                <p className="text-sm font-medium text-gray-900">New Customers Only</p>
                <p className="text-xs text-gray-500">
                  Only award commission for first-time customers. Existing customers referred don&apos;t earn commission.
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Promotional Credit — promo SMS amount */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700">Promotional Credit</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              New Customer Promo Credit ($)
            </label>
            <p className="text-xs text-gray-500 mb-2">
              Credit amount advertised in the ambassador welcome SMS. Ambassadors share this message to attract new customers.
            </p>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">$</span>
              <input
                type="number"
                min="0"
                step="10"
                value={settings["ambassador.promoCredit"]}
                onChange={(e) => update("ambassador.promoCredit", e.target.value)}
                className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Applications */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700">Applications</h2>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={settings["ambassador.autoApproval"] === "true"}
              onChange={(e) => update("ambassador.autoApproval", e.target.checked ? "true" : "false")}
            />
            <div>
              <p className="text-sm font-medium text-gray-900">Auto-Approve Applications</p>
              <p className="text-xs text-gray-500">
                Automatically approve and activate new ambassador applications without manual review.
              </p>
            </div>
          </label>
        </div>

        {/* Mentor Commissions */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-sm font-semibold text-gray-700">Mentor Commissions (2-Level)</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                When enabled, ambassadors who recruited another ambassador earn a share of that recruit&apos;s commissions.
              </p>
            </div>
            <div
              onClick={() => update("ambassador.mentorEnabled", settings["ambassador.mentorEnabled"] === "true" ? "false" : "true")}
              className={`w-11 h-6 rounded-full cursor-pointer transition-colors flex-shrink-0 ${
                settings["ambassador.mentorEnabled"] === "true" ? "bg-green-500" : "bg-gray-300"
              }`}
            >
              <div className={`w-5 h-5 bg-white rounded-full shadow mt-0.5 transition-transform ${
                settings["ambassador.mentorEnabled"] === "true" ? "translate-x-5.5" : "translate-x-0.5"
              }`} />
            </div>
          </div>

          {settings["ambassador.mentorEnabled"] === "true" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Direct Ambassador Share (%)</label>
                <input
                  type="number" min="1" max="99" step="1"
                  value={settings["ambassador.directShare"]}
                  onChange={(e) => update("ambassador.directShare", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Mentor Share (%)</label>
                <input
                  type="number" min="1" max="99" step="1"
                  value={settings["ambassador.mentorShare"]}
                  onChange={(e) => update("ambassador.mentorShare", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <p className="text-xs text-gray-400 col-span-2">
                Both shares must add up to 100%. Direct = {settings["ambassador.directShare"]}%, Mentor = {settings["ambassador.mentorShare"]}%, Total = {Number(settings["ambassador.directShare"]) + Number(settings["ambassador.mentorShare"])}%
              </p>
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {saved && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-sm text-green-700">
            Settings saved successfully.
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {saving ? "Saving…" : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
