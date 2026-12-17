import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  PENDING: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-blue-100 text-blue-700",
  IN_PROGRESS: "bg-purple-100 text-purple-700",
  COMPLETED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default async function AdminPMBookings() {
  const bookings = await db.pMBooking.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      company: { select: { companyName: true } },
      property: { select: { address: true, city: true } },
      package: { select: { name: true } },
    },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">PM Bookings</h1>
        <span className="text-sm text-gray-500">{bookings.length} records</span>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Booking #</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Agency</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Property</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Package</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Date</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">Total</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {bookings.map((b) => (
              <tr key={b.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs text-gray-600">{b.bookingNumber}</td>
                <td className="px-4 py-3 text-gray-700">{b.company.companyName}</td>
                <td className="px-4 py-3 text-gray-600 text-xs">{b.property?.address}<br />{b.property?.city}</td>
                <td className="px-4 py-3 text-gray-700">{b.package?.name ?? "—"}</td>
                <td className="px-4 py-3 text-gray-500 text-xs">{b.preferredDate ? new Date(b.preferredDate).toLocaleDateString() : "—"}</td>
                <td className="px-4 py-3 text-right font-bold text-gray-800">${b.total.toFixed(2)}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${STATUS_COLOR[b.status] ?? "bg-slate-100 text-slate-600"}`}>{b.status}</span>
                </td>
              </tr>
            ))}
            {bookings.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-400">No bookings yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
