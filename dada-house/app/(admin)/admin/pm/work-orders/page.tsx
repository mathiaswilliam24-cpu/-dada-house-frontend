import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminPMWorkOrders() {
  const orders = await db.pMWorkOrder.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      booking: {
        include: {
          company: { select: { companyName: true } },
          property: { select: { address: true, city: true } },
        },
      },
      _count: { select: { tasks: true, photos: true } },
    },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Work Orders</h1>
        <span className="text-sm text-gray-500">{orders.length} total</span>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Order #</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Agency</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Property</th>
              <th className="text-center px-4 py-3 font-semibold text-gray-600">Tasks</th>
              <th className="text-center px-4 py-3 font-semibold text-gray-600">Photos</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Check-in</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Check-out</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs text-gray-600">{o.workOrderNumber}</td>
                <td className="px-4 py-3 text-gray-700">{o.booking.company.companyName}</td>
                <td className="px-4 py-3 text-gray-600 text-xs">{o.booking.property?.address}<br />{o.booking.property?.city}</td>
                <td className="px-4 py-3 text-center text-gray-700">{o._count.tasks}</td>
                <td className="px-4 py-3 text-center text-gray-700">{o._count.photos}</td>
                <td className="px-4 py-3 text-xs text-gray-500">{o.checkInAt ? new Date(o.checkInAt).toLocaleString() : "—"}</td>
                <td className="px-4 py-3 text-xs text-gray-500">{o.checkOutAt ? new Date(o.checkOutAt).toLocaleString() : "—"}</td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-400">No work orders yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
