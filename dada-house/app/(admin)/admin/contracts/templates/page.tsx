import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ContractTemplatesPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  if (!["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(session.user.role)) redirect("/admin");

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Contract Templates</h1>
      <p className="text-gray-500">Reusable contract templates for common project types.</p>
      <div className="bg-purple-50 border border-purple-200 rounded-xl p-5 text-center">
        <p className="text-purple-700 font-medium">Coming Soon</p>
        <Link href="/admin/contracts" className="mt-3 inline-block text-sm text-[#1B3FA8] hover:underline">← Back to Contracts</Link>
      </div>
    </div>
  );
}
