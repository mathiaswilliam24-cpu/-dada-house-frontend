import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { ExistingConditionsForm } from "@/components/contracts/ExistingConditionsForm";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function NewConditionsReportPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  const { id } = await params;

  const contract = await db.smartContract.findUnique({
    where: { id },
    select: { id: true, contractNumber: true, customerName: true, projectAddress: true },
  });
  if (!contract) notFound();

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Link href={`/admin/contracts/${id}`} className="hover:text-[#1B3FA8]">{contract.contractNumber}</Link>
            <span>/</span>
            <span>Existing Conditions Report</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">New Conditions Report</h1>
          <p className="text-gray-500 text-sm mt-1">{contract.customerName} — {contract.projectAddress}</p>
        </div>
        <Link href={`/admin/contracts/${id}`} className="text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg px-3 py-1.5">Cancel</Link>
      </div>

      <ExistingConditionsForm contractId={id} contractAddress={contract.projectAddress ?? ""} />
    </div>
  );
}
