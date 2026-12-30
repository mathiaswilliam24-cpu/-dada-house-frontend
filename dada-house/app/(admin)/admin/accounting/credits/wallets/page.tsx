import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { Wallet, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

export default async function CustomerWalletsPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const wallets = await db.customerWallet.findMany({
    where: { OR: [{ availableCredit: { gt: 0 } }, { pendingCredit: { gt: 0 } }] },
    orderBy: { availableCredit: "desc" },
    include: {
      customer: { select: { firstName: true, lastName: true, phone: true, email: true } },
      transactions: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  const totals = await db.customerWallet.aggregate({
    _sum: { availableCredit: true, pendingCredit: true, totalReceived: true, totalRefunded: true },
    _count: { id: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Customer Wallets</h1>
        <p className="text-sm text-gray-500 mt-1">DADA HOUSE credit balances per customer</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Available", value: fmt(totals._sum.availableCredit ?? 0), color: "blue" },
          { label: "Total Pending", value: fmt(totals._sum.pendingCredit ?? 0), color: "yellow" },
          { label: "Lifetime Received", value: fmt(totals._sum.totalReceived ?? 0), color: "green" },
          { label: "Total Refunded", value: fmt(totals._sum.totalRefunded ?? 0), color: "orange" },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 mb-1">{s.label}</p>
            <p className="text-xl font-bold text-gray-900">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Active Wallets ({wallets.length})</h2>
        </div>
        {wallets.length === 0 ? (
          <div className="px-6 py-12 text-center text-gray-400">
            <Wallet size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No customer wallets with credit yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {wallets.map((w) => (
              <div key={w.id} className="flex items-center justify-between px-6 py-4">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {w.customer.firstName} {w.customer.lastName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {w.customer.phone}
                    {w.transactions[0] && ` · Last activity ${new Date(w.transactions[0].createdAt).toLocaleDateString()}`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-green-700">{fmt(w.availableCredit)}</p>
                  {w.pendingCredit > 0 && (
                    <p className="text-xs text-yellow-600">{fmt(w.pendingCredit)} pending</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
