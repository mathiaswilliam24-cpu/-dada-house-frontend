"use client";
import { useEffect, useState } from "react";
import {
  UserCheck, Link2, MousePointerClick, Users, DollarSign,
  TrendingUp, Clock, Award, Loader2, ArrowRight,
} from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

type Overview = {
  totalAmbassadors: number;
  activeAmbassadors: number;
  totalLinks: number;
  totalClicks: number;
  uniqueClicks: number;
  totalRegistrations: number;
  totalPayingCustomers: number;
  conversionRate: string;
  totalRevenue: number;
  totalCommissions: number;
  pendingCommissions: number;
  topAmbassadors: Array<{
    id: string; firstName: string; lastName: string;
    commissionRate: number; totalEarned: number; pendingBalance: number;
    _count: { attributions: number; commissions: number };
    referralLinks: Array<{ totalClicks: number; totalRegistrations: number }>;
  }>;
};

function StatCard({ icon: Icon, label, value, sub, color = "text-[#1B3FA8]" }: {
  icon: React.ComponentType<{ className?: string }>;
  label: string; value: string | number; sub?: string; color?: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center gap-3 mb-3">
        <div className={`p-2 rounded-lg bg-blue-50`}>
          <Icon className={`w-5 h-5 ${color}`} />
        </div>
        <span className="text-sm text-gray-500">{label}</span>
      </div>
      <p className="text-2xl font-black text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

export default function AmbassadorOverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/ambassador/overview")
      .then(r => r.json())
      .then(d => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[#1B3FA8]" />
      </div>
    );
  }

  if (!data) return null;

  const fmt = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
            <Award className="w-6 h-6 text-[#1B3FA8]" />
            Ambassador & Referral Program
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">Overview dashboard — real-time stats</p>
        </div>
        <Link
          href="/admin/ambassador/ambassadors"
          className="flex items-center gap-2 px-4 py-2 bg-[#1B3FA8] text-white rounded-lg text-sm font-semibold hover:bg-[#1535A0]"
        >
          <UserCheck className="w-4 h-4" /> Manage Ambassadors
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={UserCheck} label="Total Ambassadors" value={data.totalAmbassadors} sub={`${data.activeAmbassadors} active`} />
        <StatCard icon={Link2} label="Referral Links" value={data.totalLinks} />
        <StatCard icon={MousePointerClick} label="Total Clicks" value={data.totalClicks.toLocaleString()} sub={`${data.uniqueClicks.toLocaleString()} unique`} />
        <StatCard icon={Users} label="Registered via Link" value={data.totalRegistrations.toLocaleString()} sub={`${data.totalPayingCustomers} paying`} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={TrendingUp} label="Conversion Rate" value={`${data.conversionRate}%`} color="text-green-600" />
        <StatCard icon={DollarSign} label="Revenue via Referrals" value={fmt(data.totalRevenue)} color="text-green-600" />
        <StatCard icon={Award} label="Total Commissions" value={fmt(data.totalCommissions)} color="text-orange-500" />
        <StatCard icon={Clock} label="Pending Commissions" value={fmt(data.pendingCommissions)} color="text-yellow-600" />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { href: "/admin/ambassador/ambassadors", label: "Ambassadors", desc: "Create & manage ambassadors", icon: UserCheck },
          { href: "/admin/ambassador/campaigns", label: "Reward Campaigns", desc: "Define referral rewards", icon: Award },
          { href: "/admin/ambassador/links", label: "Referral Links", desc: "Track & manage links", icon: Link2 },
        ].map(item => (
          <Link key={item.href} href={item.href}
            className="bg-white border border-gray-200 rounded-xl p-5 hover:border-[#1B3FA8] hover:shadow-sm transition-all group"
          >
            <item.icon className="w-6 h-6 text-[#1B3FA8] mb-3" />
            <p className="font-semibold text-gray-900 group-hover:text-[#1B3FA8]">{item.label}</p>
            <p className="text-xs text-gray-500 mt-1">{item.desc}</p>
            <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-[#1B3FA8] mt-3" />
          </Link>
        ))}
      </div>

      {/* Top Ambassadors */}
      {data.topAmbassadors.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="font-bold text-gray-900">Top Ambassadors</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3 text-left">Ambassador</th>
                <th className="px-4 py-3 text-right">Rate</th>
                <th className="px-4 py-3 text-right">Referrals</th>
                <th className="px-4 py-3 text-right">Total Earned</th>
                <th className="px-4 py-3 text-right">Pending</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.topAmbassadors.map((a) => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-medium text-gray-900">
                    <Link href={`/admin/ambassador/ambassadors/${a.id}`} className="hover:text-[#1B3FA8]">
                      {a.firstName} {a.lastName}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600">{a.commissionRate}%</td>
                  <td className="px-4 py-3 text-right text-gray-600">{a._count.attributions}</td>
                  <td className="px-4 py-3 text-right font-semibold text-green-700">{fmt(a.totalEarned)}</td>
                  <td className="px-4 py-3 text-right text-yellow-600">{fmt(a.pendingBalance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
