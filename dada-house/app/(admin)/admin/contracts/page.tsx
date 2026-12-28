import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { ContractStatus, ChangeOrderStatus } from "@/lib/generated/prisma/client";
import { CONTRACT_STATUS_LABELS, CONTRACT_STATUS_COLORS, CHANGE_ORDER_STATUS_LABELS } from "@/lib/contracts/constants";
import { buttonVariants } from "@/components/ui/button";
import {
  FileSignature, FilePlus, PenTool, AlertTriangle, CheckSquare,
  DollarSign, Clock, TrendingUp, XCircle, Archive, FileText
} from "lucide-react";

export const dynamic = "force-dynamic";

function StatCard({ label, value, sub, icon: Icon, color }: {
  label: string; value: string | number; sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-start gap-4">
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-sm text-gray-500 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
      </div>
    </div>
  );
}

export default async function ContractsOverviewPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");

  const [
    totalContracts,
    draftContracts,
    pendingSig,
    signed,
    declined,
    expired,
    pendingCO,
    approvedCO,
    totalValueRes,
    coValueRes,
    recentContracts,
    recentChangeOrders,
  ] = await Promise.all([
    db.smartContract.count(),
    db.smartContract.count({ where: { status: ContractStatus.DRAFT } }),
    db.smartContract.count({ where: { status: { in: [ContractStatus.AWAITING_SIGNATURE, ContractStatus.PARTIALLY_SIGNED, ContractStatus.SENT, ContractStatus.VIEWED] } } }),
    db.smartContract.count({ where: { status: ContractStatus.SIGNED } }),
    db.smartContract.count({ where: { status: ContractStatus.DECLINED } }),
    db.smartContract.count({ where: { status: ContractStatus.EXPIRED } }),
    db.changeOrder.count({ where: { status: { in: [ChangeOrderStatus.DRAFT, ChangeOrderStatus.PENDING_APPROVAL, ChangeOrderStatus.SENT, ChangeOrderStatus.PENDING_SIGNATURE] } } }),
    db.changeOrder.count({ where: { status: ChangeOrderStatus.SIGNED } }),
    db.smartContract.aggregate({ _sum: { total: true } }),
    db.changeOrder.aggregate({ _sum: { totalAmount: true }, where: { status: ChangeOrderStatus.SIGNED } }),
    db.smartContract.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { changeOrders: { select: { id: true } } } }),
    db.changeOrder.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
  ]);

  const totalValue = totalValueRes._sum.total ?? 0;
  const coValue = coValueRes._sum.totalAmount ?? 0;

  const fmt = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Contracts & Agreements</h1>
          <p className="text-sm text-gray-500 mt-1">AI Smart Contracts — Change Orders — Electronic Signatures</p>
        </div>
        <Link href="/admin/contracts/new" className={buttonVariants({ variant: "default" })}>
          <FilePlus className="w-4 h-4 mr-2" /> Create Contract
        </Link>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Contracts" value={totalContracts} icon={FileSignature} color="bg-blue-50 text-blue-600" />
        <StatCard label="Pending Signatures" value={pendingSig} sub="Awaiting customer" icon={PenTool} color="bg-orange-50 text-orange-600" />
        <StatCard label="Signed Contracts" value={signed} icon={CheckSquare} color="bg-green-50 text-green-600" />
        <StatCard label="Pending Change Orders" value={pendingCO} icon={AlertTriangle} color="bg-yellow-50 text-yellow-600" />
        <StatCard label="Total Contract Value" value={fmt(totalValue)} icon={DollarSign} color="bg-indigo-50 text-indigo-600" />
        <StatCard label="Approved CO Value" value={fmt(coValue)} sub="Additional revenue" icon={TrendingUp} color="bg-purple-50 text-purple-600" />
        <StatCard label="Declined" value={declined} icon={XCircle} color="bg-red-50 text-red-600" />
        <StatCard label="Expired" value={expired} icon={Clock} color="bg-gray-50 text-gray-600" />
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { href: "/admin/contracts/new", label: "New Contract", icon: FilePlus, bg: "bg-[#1B3FA8] text-white" },
          { href: "/admin/contracts/pending-signatures", label: "Pending Signatures", icon: PenTool, bg: "bg-orange-500 text-white" },
          { href: "/admin/contracts/change-orders", label: "Change Orders", icon: AlertTriangle, bg: "bg-yellow-500 text-white" },
          { href: "/admin/contracts/all", label: "All Contracts", icon: FileText, bg: "bg-gray-700 text-white" },
        ].map(({ href, label, icon: Icon, bg }) => (
          <Link key={href} href={href} className={`${bg} rounded-xl p-4 flex items-center gap-3 hover:opacity-90 transition`}>
            <Icon className="w-5 h-5 shrink-0" />
            <span className="font-medium text-sm">{label}</span>
          </Link>
        ))}
      </div>

      {/* Recent contracts */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Contracts</h2>
          <Link href="/admin/contracts/all" className="text-sm text-[#1B3FA8] hover:underline">View all</Link>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Contract #</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Customer</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Project</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Amount</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentContracts.length === 0 && (
                <tr><td colSpan={6} className="text-center py-10 text-gray-400">No contracts yet. <Link href="/admin/contracts/new" className="text-[#1B3FA8] hover:underline">Create the first one</Link></td></tr>
              )}
              {recentContracts.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/contracts/${c.id}`} className="font-mono text-[#1B3FA8] hover:underline font-medium">
                      {c.contractNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{c.customerName}</td>
                  <td className="px-4 py-3 text-gray-500 max-w-[200px] truncate">{c.projectName}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${CONTRACT_STATUS_COLORS[c.status] ?? "bg-gray-100 text-gray-700"}`}>
                      {CONTRACT_STATUS_LABELS[c.status] ?? c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">{fmt(c.total)}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{c.createdAt.toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent change orders */}
      {recentChangeOrders.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Change Orders</h2>
            <Link href="/admin/contracts/change-orders" className="text-sm text-[#1B3FA8] hover:underline">View all</Link>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">CO #</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Contract</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Reason</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentChangeOrders.map((co) => (
                  <tr key={co.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/contracts/change-orders/${co.id}`} className="font-mono text-[#1B3FA8] hover:underline font-medium">
                        {co.changeOrderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{co.contractId.slice(-8)}</td>
                    <td className="px-4 py-3 text-gray-700 max-w-[200px] truncate">{co.reason}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
                        {CHANGE_ORDER_STATUS_LABELS[co.status] ?? co.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900">{fmt(co.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
