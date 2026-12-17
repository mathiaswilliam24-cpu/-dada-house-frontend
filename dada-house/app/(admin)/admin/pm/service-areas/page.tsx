import { db } from "@/lib/db";
import { MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPMServiceAreas() {
  const areas = await db.pMServiceArea.findMany({ orderBy: { city: "asc" } });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Service Areas</h1>
        <span className="text-sm text-gray-500">{areas.length} areas</span>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">City</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">State</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">ZIP Codes</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">Travel Fee</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">Min. Order</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {areas.map((a) => (
              <tr key={a.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-semibold text-gray-800 flex items-center gap-2">
                  <MapPin size={14} className="text-orange-500" /> {a.city}
                </td>
                <td className="px-4 py-3 text-gray-600">{a.state}</td>
                <td className="px-4 py-3 text-gray-500 text-xs">{a.zipCodes.join(", ") || "—"}</td>
                <td className="px-4 py-3 text-right text-gray-700">${a.travelFee.toFixed(2)}</td>
                <td className="px-4 py-3 text-right text-gray-700">${a.minimumOrder.toFixed(2)}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${a.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                    {a.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
              </tr>
            ))}
            {areas.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-400">No service areas configured.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
