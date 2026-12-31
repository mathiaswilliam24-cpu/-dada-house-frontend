"use client";

import { useEffect, useState } from "react";
import { Users, TrendingUp, DollarSign, User, ChevronRight, Award } from "lucide-react";

type MentorInfo = {
  firstName: string;
  lastName: string;
  email: string;
  startedAt: string;
};

type MenteeRow = {
  id: string;
  firstName: string;
  lastName: string;
  status: string;
  startedAt: string;
  totalEarned: number;
  commissions: number;
};

type NetworkData = {
  mentor: MentorInfo | null;
  mentees: MenteeRow[];
  stats: {
    totalMentees: number;
    activeMentees: number;
    totalMentorCommissions: number;
  };
  mentorEnabled: boolean;
  mentorShare: number;
};

function StatCard({ label, value, icon: Icon, color }: { label: string; value: string; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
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

export default function AmbassadorNetworkPage() {
  const [data, setData] = useState<NetworkData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/ambassador/network")
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-center text-gray-400">Loading...</div>;
  if (!data) return <div className="p-8 text-center text-gray-500">Network data unavailable.</div>;

  const { mentor, mentees, stats, mentorEnabled, mentorShare } = data;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Network</h1>
        <p className="text-gray-500 mt-1">Your ambassador team and mentor commission earnings.</p>
      </div>

      {/* Mentor commission badge */}
      {mentorEnabled && (
        <div className="bg-gradient-to-r from-[#0D1D5E] to-[#1B3FA8] rounded-xl p-4 text-white flex items-center gap-3">
          <Award className="h-8 w-8 text-[#F7921A] flex-shrink-0" />
          <div>
            <div className="font-semibold">Mentor Commissions Active</div>
            <div className="text-sm text-blue-200">You earn {mentorShare}% on every commission your direct referrals generate.</div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard label="Total Recruits" value={String(stats.totalMentees)} icon={Users} color="bg-blue-500" />
        <StatCard label="Active Recruits" value={String(stats.activeMentees)} icon={TrendingUp} color="bg-green-500" />
        <StatCard label="Mentor Earnings" value={`$${stats.totalMentorCommissions.toFixed(2)}`} icon={DollarSign} color="bg-orange-500" />
      </div>

      {/* My Mentor */}
      {mentor && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-3">My Mentor</h2>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-semibold text-sm">
              {mentor.firstName[0]}{mentor.lastName[0]}
            </div>
            <div>
              <div className="font-medium text-gray-900">{mentor.firstName} {mentor.lastName}</div>
              <div className="text-sm text-gray-400">Member since {new Date(mentor.startedAt).toLocaleDateString()}</div>
            </div>
          </div>
        </div>
      )}

      {/* My Recruits */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">My Recruits ({mentees.length})</h2>
        </div>
        {mentees.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="h-12 w-12 text-gray-200 mx-auto mb-3" />
            <div className="font-medium text-gray-500">No recruits yet</div>
            <p className="text-sm text-gray-400 mt-1 max-w-xs mx-auto">
              When someone applies as an ambassador using your referral link, they appear here. You earn {mentorEnabled ? `${mentorShare}%` : "mentor commissions (when enabled)"} on their sales.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {mentees.map(m => (
              <div key={m.id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-semibold">
                    {m.firstName[0]}{m.lastName[0]}
                  </div>
                  <div>
                    <div className="font-medium text-sm text-gray-900">{m.firstName} {m.lastName}</div>
                    <div className="text-xs text-gray-400">Joined {new Date(m.startedAt).toLocaleDateString()}</div>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <div className="text-sm font-semibold text-gray-900">${m.totalEarned.toFixed(2)}</div>
                    <div className="text-xs text-gray-400">{m.commissions} commissions</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    m.status === "ACTIVE" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                  }`}>
                    {m.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* How mentor commissions work */}
      {mentorEnabled && (
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-800">
          <div className="font-semibold mb-1">How Mentor Commissions Work</div>
          <p className="text-blue-700 leading-relaxed">
            When an ambassador you recruited earns a commission, {mentorShare}% of their commission pool is credited to you automatically.
            Both you and your recruit earn — it's a win-win.
          </p>
        </div>
      )}
    </div>
  );
}
