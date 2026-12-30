import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { RefundActions } from "./RefundActions";
import { RefreshCcw } from "lucide-react";

export const dynamic = "force-dynamic";

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

const STATUS_COLORS: Record<string, string> = {
  REQUESTED: "bg-yellow-100 text-yellow-800",
  PENDING_APPROVAL: "bg-orange-100 text-orange-800",
  APPROVED: "bg-blue-100 text-blue-800",
  PROCESSING: "bg-purple-100 text-purple-800",
  COMPLETED: "bg-green-100 text-green-800",
  FAILED: "bg-red-100 text-red-700",
  REJECTED: "bg-gray-100 text-gray-700",
  CANCELLED: "bg-gray-100 text-gray-500",
};

export default async function RefundRequestsPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const refunds = await db.refundRequest.findMany({
    orderBy: { requestedAt: "desc" },
    include: {
      decision: {
        include: {
          request: {
            include: {
              adjustment: {
                include: { customer: { select: { firstName: true, lastName: true, phone: true } } },
              },
            },
          },
        },
      },
    },
  });

  const totals = await db.refundRequest.groupBy({
    by: ["status"],
    _count: { id: true },
    _sum: { amount: true },
  });

  const requested = totals.find((t) => t.status === "REQUESTED");
  const completed = totals.find((t) => t.status === "COMPLETED");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Refund Requests</h1>
        <p className="text-sm text-gray-500 mt-1">Review, approve and process customer refunds</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {totals.map((t) => (
          <div key={t.status} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 mb-1">{t.status.replace(/_/g, " ")}</p>
            <p className="text-lg font-bold text-gray-900">{t._count.id}</p>
            <p className="text-xs text-gray-400">{fmt(t._sum.amount ?? 0)}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">All Refunds ({refunds.length})</h2>
        </div>
        {refunds.length === 0 ? (
          <div className="px-6 py-12 text-center text-gray-400">
            <RefreshCcw size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No refund requests yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {refunds.map((r) => {
              const customer = r.decision?.request?.adjustment?.customer;
              return (
                <div key={r.id} className="px-6 py-4 flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <p className="text-sm font-medium text-gray-900">{r.refundNumber}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[r.status]}`}>
                        {r.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">
                      {customer ? `${customer.firstName} ${customer.lastName} · ` : ""}
                      {new Date(r.requestedAt).toLocaleDateString()}
                      {r.method && ` · ${r.method}`}
                    </p>
                    {r.adminNotes && <p className="text-xs text-gray-400 mt-1 italic">{r.adminNotes}</p>}
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-sm font-bold text-gray-900">{fmt(r.amount)}</span>
                    <RefundActions refund={{ id: r.id, status: r.status }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
