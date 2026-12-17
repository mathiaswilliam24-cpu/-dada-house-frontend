import { db } from "@/lib/db";
import { Package } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPMPackages() {
  const packages = await db.pMServicePackage.findMany({
    orderBy: { sortOrder: "asc" },
    include: { items: { orderBy: { sortOrder: "asc" } }, _count: { select: { bookings: true } } },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Service Packages</h1>
        <span className="text-sm text-gray-500">{packages.length} packages</span>
      </div>

      <div className="grid gap-4">
        {packages.map((pkg) => (
          <div key={pkg.id} className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Package size={16} className="text-orange-500" />
                  <h2 className="font-bold text-gray-800">{pkg.name}</h2>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${pkg.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                    {pkg.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                {pkg.description && <p className="text-gray-500 text-sm mb-3">{pkg.description}</p>}
                <ul className="space-y-1">
                  {pkg.items.map((item) => (
                    <li key={item.id} className="text-xs text-gray-500">· {item.description}</li>
                  ))}
                </ul>
              </div>
              <div className="text-right shrink-0">
                <p className="text-2xl font-black text-orange-500">${pkg.basePrice}</p>
                <p className="text-xs text-gray-400">{pkg._count.bookings} bookings</p>
              </div>
            </div>
          </div>
        ))}
        {packages.length === 0 && (
          <div className="text-center py-12 text-gray-400">No packages configured. Add packages via Prisma Studio or the seed script.</div>
        )}
      </div>
    </div>
  );
}
