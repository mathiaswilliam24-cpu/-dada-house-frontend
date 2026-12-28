import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ChangeOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  if (!["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"].includes(session.user.role)) redirect("/admin");

  const { id } = await params;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Change Order Detail</h1>
      <p className="text-gray-500 font-mono text-sm">{id}</p>
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5 text-center">
        <p className="text-yellow-700 font-medium">Coming Soon</p>
        <p className="text-sm text-yellow-600 mt-1">Change Order detail view is under development.</p>
        <Link href="/admin/contracts/change-orders" className="mt-3 inline-block text-sm text-[#1B3FA8] hover:underline">← All Change Orders</Link>
      </div>
    </div>
  );
}
