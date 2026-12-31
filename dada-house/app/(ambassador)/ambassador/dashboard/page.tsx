"use client";
import { useEffect, useState } from "react";
import { Copy, Check, TrendingUp, DollarSign, Clock, Award } from "lucide-react";

type AmbassadorData = {
  ambassador: {
    firstName: string; lastName: string; status: string;
    commissionRate: number; pendingBalance: number;
    approvedBalance: number; paidBalance: number; totalEarned: number;
  };
  links: { id: string; code: string; totalClicks: number; totalRegistrations: number }[];
  recentCommissions: { id: string; paymentType: string; eligibleAmount: number; commissionAmount: number; status: string; createdAt: string }[];
  notifications: { id: string; title: string; body: string; createdAt: string }[];
};

function StatCard({ label, value, icon: Icon, color }: { label: string; value: string; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-white rounded-xl border p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div>
        <div className="text-xs text-gray-500">{label}</div>
        <div className="text-lg font-bold text-gray-900">{value}</div>
      </div>
    </div>
  );
}

export default function AmbassadorDashboardPage() {
  const [data, setData] = useState<AmbassadorData | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/ambassador/portal?section=overview")
      .then(r => r.json())
      .then(d => { if (d.error) setError(d.error); else setData(d); })
      .catch(() => setError("Failed to load dashboard"));
  }, []);

  function copyLink(url: string, id: string) {
    navigator.clipboard.writeText(url).catch(() => {});
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  }

  if (error) return <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">{error}</div>;
  if (!data) return <div className="animate-pulse text-gray-500 text-sm p-4">Loading dashboard…</div>;

  const { ambassador, links, recentCommissions, notifications } = data;
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome, {ambassador.firstName}!
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Commission rate: <span className="font-medium text-gray-700">{ambassador.commissionRate}%</span>
          </p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
          ambassador.status === "ACTIVE" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
        }`}>{ambassador.status}</span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Earned" value={`$${ambassador.totalEarned.toFixed(2)}`} icon={Award} color="bg-orange-500" />
        <StatCard label="Pending" value={`$${ambassador.pendingBalance.toFixed(2)}`} icon={Clock} color="bg-yellow-500" />
        <StatCard label="Available" value={`$${ambassador.approvedBalance.toFixed(2)}`} icon={DollarSign} color="bg-green-500" />
        <StatCard label="Paid Out" value={`$${ambassador.paidBalance.toFixed(2)}`} icon={TrendingUp} color="bg-blue-500" />
      </div>

      {/* Referral links */}
      {links.length > 0 && (
        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold text-gray-800 mb-3">Your Referral Links</h2>
          <div className="space-y-2">
            {links.map(link => {
              const url = `${baseUrl}/rewards/${link.code}`;
              return (
                <div key={link.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-800 truncate">{url}</div>
                    <div className="text-xs text-gray-500">{link.totalClicks} clicks · {link.totalRegistrations} registrations</div>
                  </div>
                  <button onClick={() => copyLink(url, link.id)}
                    className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-orange-600 text-white rounded-lg text-xs hover:bg-orange-700">
                    {copied === link.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied === link.id ? "Copied!" : "Copy"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Notifications */}
      {notifications.length > 0 && (
        <div className="bg-orange-50 border border-orange-100 rounded-xl p-5">
          <h2 className="font-semibold text-gray-800 mb-3">New Notifications</h2>
          <ul className="space-y-2">
            {notifications.map(n => (
              <li key={n.id} className="text-sm">
                <span className="font-medium text-gray-800">{n.title}</span>
                <span className="text-gray-600 ml-2">{n.body}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Recent commissions */}
      {recentCommissions.length > 0 && (
        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold text-gray-800 mb-3">Recent Commissions</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500 border-b">
                <th className="pb-2">Date</th>
                <th className="pb-2">Payment</th>
                <th className="pb-2">Commission</th>
                <th className="pb-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentCommissions.map(c => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="py-2 text-gray-500">{new Date(c.createdAt).toLocaleDateString()}</td>
                  <td className="py-2">${c.eligibleAmount.toFixed(2)}</td>
                  <td className="py-2 font-medium text-green-700">+${c.commissionAmount.toFixed(2)}</td>
                  <td className="py-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                      c.status === "AVAILABLE" ? "bg-green-100 text-green-700" :
                      c.status === "PENDING" ? "bg-yellow-100 text-yellow-700" :
                      c.status === "PAID" ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"
                    }`}>{c.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
