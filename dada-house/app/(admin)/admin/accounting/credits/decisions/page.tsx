import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { Hourglass, CheckCircle2, Clock } from "lucide-react";

export const dynamic = "force-dynamic";

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

export default async function PendingDecisionsPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const now = new Date();

  const [pending, confirmed] = await Promise.all([
    db.creditDecisionRequest.findMany({
      where: { confirmedAt: null, revokedAt: null, expiresAt: { gt: now } },
      orderBy: { createdAt: "desc" },
      include: {
        adjustment: {
          include: { customer: { select: { firstName: true, lastName: true, phone: true } } },
        },
      },
    }),
    db.creditDecisionRequest.findMany({
      where: { confirmedAt: { not: null } },
      orderBy: { confirmedAt: "desc" },
      take: 20,
      include: {
        adjustment: {
          include: { customer: { select: { firstName: true, lastName: true } } },
        },
        decision: true,
      },
    }),
  ]);

  const DECISION_LABELS: Record<string, string> = {
    REFUND: "Refund",
    KEEP_WALLET: "Keep in Wallet",
    APPLY_TO_PROJECT: "Apply to Project",
    SPLIT: "Split",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Customer Decisions</h1>
        <p className="text-sm text-gray-500 mt-1">Track credit decision requests and customer responses</p>
      </div>

      {/* Pending */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
          <Hourglass size={16} className="text-purple-500" />
          <h2 className="font-semibold text-gray-900">Awaiting Response ({pending.length})</h2>
        </div>
        {pending.length === 0 ? (
          <div className="px-6 py-10 text-center text-gray-400 text-sm">No pending decisions</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {pending.map((r) => {
              const daysLeft = Math.ceil((new Date(r.expiresAt).getTime() - now.getTime()) / 86400000);
              return (
                <div key={r.id} className="flex items-center justify-between px-6 py-4">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {r.adjustment.customer.firstName} {r.adjustment.customer.lastName}
                    </p>
                    <p className="text-xs text-gray-500">
                      {r.adjustment.adjustmentNumber} ·{" "}
                      Sent {new Date(r.sentAt ?? r.createdAt).toLocaleDateString()} ·{" "}
                      Expires in {daysLeft}d
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-bold text-green-700">
                      {fmt(r.adjustment.availableCredit)}
                    </span>
                    <Link
                      href={`/admin/accounting/credits/${r.adjustmentId}`}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      View
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirmed */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
          <CheckCircle2 size={16} className="text-green-500" />
          <h2 className="font-semibold text-gray-900">Confirmed Decisions</h2>
        </div>
        {confirmed.length === 0 ? (
          <div className="px-6 py-10 text-center text-gray-400 text-sm">No confirmed decisions yet</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {confirmed.map((r) => (
              <div key={r.id} className="flex items-center justify-between px-6 py-4">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {r.adjustment.customer.firstName} {r.adjustment.customer.lastName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {r.adjustment.adjustmentNumber} ·{" "}
                    {r.confirmedAt && new Date(r.confirmedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs px-2 py-0.5 bg-green-100 text-green-800 rounded-full font-medium">
                    {r.decision ? DECISION_LABELS[r.decision.decisionType] ?? r.decision.decisionType : "Confirmed"}
                  </span>
                  <span className="text-sm font-bold text-gray-700">
                    {fmt(r.adjustment.availableCredit)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
