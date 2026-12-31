"use client";
import { useEffect, useState } from "react";
import { Users, Loader2 } from "lucide-react";

type Attribution = {
  id: string; customerId: string; ambassadorId: string | null;
  rewardGranted: boolean; rewardType: string | null; rewardAmount: number | null;
  rewardGrantedAt: string | null; registeredAt: string; status: string;
  customer: { firstName: string; lastName: string | null; email: string | null; phone: string };
  ambassador: { firstName: string; lastName: string } | null;
  campaign: { name: string } | null;
};

export const dynamic = "force-dynamic";

export default function AttributionsPage() {
  const [attributions, setAttributions] = useState<Attribution[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/ambassador/attributions")
      .then(r => r.json())
      .then(d => setAttributions(d.attributions ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-[#1B3FA8]" /> Referred Customers
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">Customers who registered via a referral link</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#1B3FA8]" /></div>
      ) : attributions.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No referred customers yet.</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3 text-left">Customer</th>
                <th className="px-4 py-3 text-left">Ambassador</th>
                <th className="px-4 py-3 text-left">Campaign</th>
                <th className="px-4 py-3 text-left">Reward</th>
                <th className="px-4 py-3 text-left">Registered</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {attributions.map(a => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <p className="font-medium text-gray-900">{a.customer.firstName} {a.customer.lastName}</p>
                    <p className="text-xs text-gray-400">{a.customer.phone}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {a.ambassador ? `${a.ambassador.firstName} ${a.ambassador.lastName}` : <span className="text-gray-400">None</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{a.campaign?.name ?? "—"}</td>
                  <td className="px-4 py-3">
                    {a.rewardGranted ? (
                      <span className="text-xs text-green-700 font-medium">✓ Granted</span>
                    ) : (
                      <span className="text-xs text-gray-400">Pending</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">
                    {new Date(a.registeredAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${a.status === "ACTIVE" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                      {a.status}
                    </span>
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
