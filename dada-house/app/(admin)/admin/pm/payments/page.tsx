import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const STATUS_COLOR: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  PAID: "bg-green-100 text-green-700",
  OVERDUE: "bg-red-100 text-red-700",
  PARTIAL: "bg-blue-100 text-blue-700",
  REFUNDED: "bg-slate-100 text-slate-600",
};

export default async function AdminPMPayments() {
  const invoices = await db.pMInvoice.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      company: { select: { companyName: true } },
    },
  });

  const totalRevenue = invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.total, 0);
  const outstanding = invoices.filter((i) => i.status !== "PAID").reduce((s, i) => s + i.balanceDue, 0);

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">PM Payments</h1>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
          <p className="text-xs text-green-600 font-semibold">Total Collected</p>
          <p className="text-2xl font-black text-green-700">${totalRevenue.toFixed(2)}</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <p className="text-xs text-amber-600 font-semibold">Outstanding</p>
          <p className="text-2xl font-black text-amber-700">${outstanding.toFixed(2)}</p>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Invoice #</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Agency</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">Total</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">Paid</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">Balance</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {invoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs text-gray-600">{inv.invoiceNumber}</td>
                <td className="px-4 py-3 text-gray-700">{inv.company.companyName}</td>
                <td className="px-4 py-3 text-right font-bold text-gray-800">${inv.total.toFixed(2)}</td>
                <td className="px-4 py-3 text-right text-green-600">${inv.amountPaid.toFixed(2)}</td>
                <td className="px-4 py-3 text-right text-amber-600">${inv.balanceDue.toFixed(2)}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${STATUS_COLOR[inv.status] ?? "bg-slate-100 text-slate-600"}`}>{inv.status}</span>
                </td>
              </tr>
            ))}
            {invoices.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-400">No invoices yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
