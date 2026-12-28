import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function PendingSignaturesPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  if (!["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"].includes(session.user.role)) redirect("/admin");

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Pending Signatures</h1>
      <p className="text-gray-500">Contracts awaiting customer or contractor signature.</p>
      <div className="bg-orange-50 border border-orange-200 rounded-xl p-5 text-center">
        <p className="text-orange-700 font-medium">Coming Soon</p>
        <p className="text-sm text-orange-600 mt-1">This feature is under development.</p>
        <Link href="/admin/contracts/all" className="mt-3 inline-block text-sm text-[#1B3FA8] hover:underline">View All Contracts →</Link>
      </div>
    </div>
  );
}
