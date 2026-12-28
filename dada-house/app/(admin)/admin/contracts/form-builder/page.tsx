import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function FormBuilderPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  if (!["ADMIN", "SUPER_ADMIN"].includes(session.user.role)) redirect("/admin");

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Contract Form Builder</h1>
      <p className="text-gray-500">Build and customize contract forms for each service type.</p>
      <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-5 text-center">
        <p className="text-indigo-700 font-medium">Coming Soon</p>
        <p className="text-sm text-indigo-600 mt-1">The Form Builder allows you to create custom contract forms for each service category.</p>
        <Link href="/admin/contracts" className="mt-3 inline-block text-sm text-[#1B3FA8] hover:underline">← Back to Contracts</Link>
      </div>
    </div>
  );
}
