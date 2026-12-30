import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { History } from "lucide-react";

export const dynamic = "force-dynamic";

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

const TX_LABELS: Record<string, { label: string; color: string }> = {
  CREDIT_ADDED: { label: "Credit Added", color: "text-green-700" },
  CREDIT_APPLIED: { label: "Applied to Invoice", color: "text-blue-700" },
  REFUND_ISSUED: { label: "Refund Issued", color: "text-orange-700" },
  REFUND_REVERSED: { label: "Refund Reversed", color: "text-red-700" },
  ADJUSTMENT: { label: "Manual Adjustment", color: "text-gray-700" },
  RESERVED: { label: "Reserved", color: "text-purple-700" },
  RESERVATION_RELEASED: { label: "Reservation Released", color: "text-gray-500" },
};

export default async function TransactionHistoryPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const transactions = await db.customerCreditTransaction.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      wallet: {
        include: { customer: { select: { firstName: true, lastName: true } } },
      },
    },
  });

  const auditLogs = await db.financialAuditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Transaction History</h1>
        <p className="text-sm text-gray-500 mt-1">Complete audit trail of all credit transactions</p>
      </div>

      {/* Credit Transactions */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Credit Transactions ({transactions.length})</h2>
        </div>
        {transactions.length === 0 ? (
          <div className="px-6 py-12 text-center text-gray-400">
            <History size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No transactions yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wider">
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium">Customer</th>
                  <th className="px-6 py-3 font-medium">Type</th>
                  <th className="px-6 py-3 font-medium">Description</th>
                  <th className="px-6 py-3 font-medium text-right">Amount</th>
                  <th className="px-6 py-3 font-medium text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {transactions.map((tx) => {
                  const txInfo = TX_LABELS[tx.type] ?? { label: tx.type, color: "text-gray-700" };
                  return (
                    <tr key={tx.id} className="hover:bg-gray-50">
                      <td className="px-6 py-3 text-gray-500 whitespace-nowrap">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-3 font-medium text-gray-900 whitespace-nowrap">
                        {tx.wallet.customer.firstName} {tx.wallet.customer.lastName}
                      </td>
                      <td className={`px-6 py-3 font-medium whitespace-nowrap ${txInfo.color}`}>
                        {txInfo.label}
                      </td>
                      <td className="px-6 py-3 text-gray-600">{tx.description}</td>
                      <td className={`px-6 py-3 text-right font-semibold whitespace-nowrap ${tx.amount >= 0 ? "text-green-700" : "text-red-600"}`}>
                        {tx.amount >= 0 ? "+" : ""}{fmt(tx.amount)}
                      </td>
                      <td className="px-6 py-3 text-right text-gray-700 whitespace-nowrap">
                        {fmt(tx.balanceAfter)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Audit Log */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">System Audit Log</h2>
        </div>
        <div className="divide-y divide-gray-50">
          {auditLogs.map((log) => (
            <div key={log.id} className="flex items-start gap-3 px-6 py-3 text-sm">
              <div className="w-1.5 h-1.5 mt-2 rounded-full bg-blue-400 shrink-0" />
              <div className="flex-1">
                <span className="font-medium text-gray-900">{log.entity} · {log.action}</span>
                <span className="text-gray-500 ml-2">{log.description}</span>
                {log.userName && <span className="text-gray-400 ml-2">by {log.userName}</span>}
              </div>
              <span className="text-xs text-gray-400 shrink-0 whitespace-nowrap">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
