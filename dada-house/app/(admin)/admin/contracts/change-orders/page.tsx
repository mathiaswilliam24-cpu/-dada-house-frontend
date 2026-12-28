import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ChangeOrdersPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  if (!["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"].includes(session.user.role)) redirect("/admin");

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Change Orders</h1>
      <p className="text-gray-500">Track and manage all change orders across contracts.</p>
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5 text-center">
        <p className="text-yellow-700 font-medium">Coming Soon</p>
        <p className="text-sm text-yellow-600 mt-1">Change Order management is under development.</p>
        <Link href="/admin/contracts" className="mt-3 inline-block text-sm text-[#1B3FA8] hover:underline">← Back to Contracts</Link>
      </div>
    </div>
  );
}
