import { db } from "@/lib/db";
import { Home } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPMProperties() {
  const properties = await db.pMProperty.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      company: { select: { companyName: true } },
      _count: { select: { bookings: true } },
    },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Property Portfolio</h1>
        <span className="text-sm text-gray-500">{properties.length} properties</span>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Address</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Agency</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Type</th>
              <th className="text-center px-4 py-3 font-semibold text-gray-600">Bookings</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {properties.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Home size={14} className="text-orange-500 shrink-0" />
                    <div>
                      <p className="font-semibold text-gray-800">{p.address}</p>
                      <p className="text-xs text-gray-400">{p.city}, {p.state} {p.zipCode}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600">{p.company.companyName}</td>
                <td className="px-4 py-3 text-gray-500 text-xs">{p.propertyType.replace(/_/g, " ")}</td>
                <td className="px-4 py-3 text-center text-gray-700">{p._count.bookings}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${p.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                    {p.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
              </tr>
            ))}
            {properties.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-400">No properties yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
