import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import {
  BadgeDollarSign, FilePlus, Wallet, Hourglass,
  RefreshCcw, TrendingUp, Users, AlertCircle, CheckCircle2,
  Clock, DollarSign, ArrowRight,
} from "lucide-react";

export const dynamic = "force-dynamic";

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

export default async function CreditsOverviewPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const [
    adjustments,
    wallets,
    decisionRequests,
    refunds,
    recentAdjustments,
  ] = await Promise.all([
    db.financialAdjustment.groupBy({
      by: ["status"],
      _count: { id: true },
      _sum: { availableCredit: true },
    }),
    db.customerWallet.aggregate({
      _sum: { availableCredit: true, pendingCredit: true, totalRefunded: true },
      _count: { id: true },
      where: { availableCredit: { gt: 0 } },
    }),
    db.creditDecisionRequest.count({
      where: { confirmedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
    }),
    db.refundRequest.groupBy({
      by: ["status"],
      _count: { id: true },
      _sum: { amount: true },
    }),
    db.financialAdjustment.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: { customer: { select: { firstName: true, lastName: true } } },
    }),
  ]);

  const totalCredit = adjustments.reduce(
    (sum, r) => sum + (r._sum.availableCredit ?? 0), 0
  );
  const draftCount = adjustments.find((r) => r.status === "DRAFT")?._count.id ?? 0;
  const pendingApprovalCount = adjustments.find((r) => r.status === "PENDING_APPROVAL")?._count.id ?? 0;
  const completedCount = adjustments.find((r) => r.status === "COMPLETED")?._count.id ?? 0;

  const pendingRefunds = refunds.find((r) => r.status === "PENDING_APPROVAL");
  const completedRefunds = refunds.find((r) => r.status === "COMPLETED");

  const STATUS_COLORS: Record<string, string> = {
    DRAFT: "bg-gray-100 text-gray-700",
    PENDING_APPROVAL: "bg-yellow-100 text-yellow-800",
    APPROVED: "bg-blue-100 text-blue-800",
    DECISION_REQUESTED: "bg-purple-100 text-purple-800",
    DECISION_RECEIVED: "bg-indigo-100 text-indigo-800",
    COMPLETED: "bg-green-100 text-green-800",
    CANCELLED: "bg-red-100 text-red-700",
    VOIDED: "bg-gray-100 text-gray-500",
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Credits &amp; Refunds</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage financial adjustments, customer credits, refunds, and wallets
          </p>
        </div>
        <Link
          href="/admin/accounting/credits/create"
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
        >
          <FilePlus size={16} />
          Create Adjustment
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
              <BadgeDollarSign size={18} className="text-blue-600" />
            </div>
            <span className="text-sm text-gray-500">Total Available Credits</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">{fmt(totalCredit)}</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-purple-50 rounded-lg flex items-center justify-center">
              <Hourglass size={18} className="text-purple-600" />
            </div>
            <span className="text-sm text-gray-500">Pending Decisions</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">{decisionRequests}</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-orange-50 rounded-lg flex items-center justify-center">
              <RefreshCcw size={18} className="text-orange-600" />
            </div>
            <span className="text-sm text-gray-500">Pending Refunds</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">{pendingRefunds?._count.id ?? 0}</p>
          {(pendingRefunds?._sum.amount ?? 0) > 0 && (
            <p className="text-xs text-gray-400 mt-1">{fmt(pendingRefunds!._sum.amount!)}</p>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-green-50 rounded-lg flex items-center justify-center">
              <Wallet size={18} className="text-green-600" />
            </div>
            <span className="text-sm text-gray-500">Customer Wallets</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">{wallets._count.id}</p>
          {(wallets._sum.availableCredit ?? 0) > 0 && (
            <p className="text-xs text-gray-400 mt-1">{fmt(wallets._sum.availableCredit ?? 0)} total</p>
          )}
        </div>
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
          <Clock size={16} className="text-gray-400 shrink-0" />
          <div>
            <p className="text-xs text-gray-500">Drafts</p>
            <p className="font-semibold text-gray-900">{draftCount}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
          <AlertCircle size={16} className="text-yellow-500 shrink-0" />
          <div>
            <p className="text-xs text-gray-500">Awaiting Approval</p>
            <p className="font-semibold text-gray-900">{pendingApprovalCount}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
          <CheckCircle2 size={16} className="text-green-500 shrink-0" />
          <div>
            <p className="text-xs text-gray-500">Completed</p>
            <p className="font-semibold text-gray-900">{completedCount}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
          <DollarSign size={16} className="text-green-500 shrink-0" />
          <div>
            <p className="text-xs text-gray-500">Refunds Issued</p>
            <p className="font-semibold text-gray-900">{fmt(completedRefunds?._sum.amount ?? 0)}</p>
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[
          { href: "/admin/accounting/credits/wallets", label: "Customer Wallets", desc: "View wallet balances", icon: Wallet, color: "blue" },
          { href: "/admin/accounting/credits/decisions", label: "Pending Decisions", desc: "Awaiting customer response", icon: Hourglass, color: "purple" },
          { href: "/admin/accounting/credits/refunds", label: "Refund Requests", desc: "Review and process refunds", icon: RefreshCcw, color: "orange" },
          { href: "/admin/accounting/credits/history", label: "Transaction History", desc: "Full audit trail", icon: TrendingUp, color: "gray" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between hover:border-blue-300 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <item.icon size={18} className="text-gray-500" />
              <div>
                <p className="text-sm font-medium text-gray-900">{item.label}</p>
                <p className="text-xs text-gray-500">{item.desc}</p>
              </div>
            </div>
            <ArrowRight size={14} className="text-gray-300 group-hover:text-blue-500 transition-colors" />
          </Link>
        ))}
      </div>

      {/* Recent Adjustments */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Recent Adjustments</h2>
          <Link href="/admin/accounting/credits/history" className="text-sm text-blue-600 hover:underline">
            View all
          </Link>
        </div>
        {recentAdjustments.length === 0 ? (
          <div className="px-6 py-12 text-center text-gray-400">
            <BadgeDollarSign size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No adjustments yet.</p>
            <Link href="/admin/accounting/credits/create" className="text-sm text-blue-600 hover:underline mt-1 inline-block">
              Create the first one
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {recentAdjustments.map((adj) => (
              <Link
                key={adj.id}
                href={`/admin/accounting/credits/${adj.id}`}
                className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{adj.adjustmentNumber}</p>
                    <p className="text-xs text-gray-500">
                      {adj.customer.firstName} {adj.customer.lastName}
                      {adj.serviceName && ` · ${adj.serviceName}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">{fmt(adj.availableCredit)}</p>
                    <p className="text-xs text-gray-400">credit</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[adj.status] ?? "bg-gray-100 text-gray-600"}`}>
                    {adj.status.replace(/_/g, " ")}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
