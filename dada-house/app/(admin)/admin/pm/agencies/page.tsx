import { db } from "@/lib/db";
import Link from "next/link";
import { Building2, Users, Mail, Phone } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPMAgencies() {
  const companies = await db.pMCompany.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { members: true, properties: true, bookings: true } },
    },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Real Estate Agencies</h1>
        <span className="text-sm text-gray-500">{companies.length} total</span>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Company</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Contact</th>
              <th className="text-center px-4 py-3 font-semibold text-gray-600">Members</th>
              <th className="text-center px-4 py-3 font-semibold text-gray-600">Properties</th>
              <th className="text-center px-4 py-3 font-semibold text-gray-600">Bookings</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {companies.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Building2 size={14} className="text-orange-500 shrink-0" />
                    <div>
                      <p className="font-semibold text-gray-800">{c.companyName}</p>
                      <p className="text-xs text-gray-400">{c.accountNumber}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <p className="flex items-center gap-1 text-gray-600"><Mail size={12} /> {c.email}</p>
                  {c.phone && <p className="flex items-center gap-1 text-gray-400 text-xs"><Phone size={11} /> {c.phone}</p>}
                </td>
                <td className="px-4 py-3 text-center text-gray-700">{c._count.members}</td>
                <td className="px-4 py-3 text-center text-gray-700">{c._count.properties}</td>
                <td className="px-4 py-3 text-center text-gray-700">{c._count.bookings}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${c.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                    {c.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
              </tr>
            ))}
            {companies.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-400">No agencies registered yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
