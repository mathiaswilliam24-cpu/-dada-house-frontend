import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { CompletionCertForm } from "@/components/contracts/CompletionCertForm";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function NewCompletionCertPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  const { id } = await params;

  const contract = await db.smartContract.findUnique({
    where: { id },
    select: { id: true, contractNumber: true, customerName: true, projectAddress: true, projectName: true, total: true },
  });
  if (!contract) notFound();

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Link href={`/admin/contracts/${id}`} className="hover:text-[#1B3FA8]">{contract.contractNumber}</Link>
            <span>/</span>
            <span>Completion Certificate</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">New Completion Certificate</h1>
          <p className="text-gray-500 text-sm mt-1">{contract.customerName} — {contract.projectName ?? contract.projectAddress}</p>
        </div>
        <Link href={`/admin/contracts/${id}`} className="text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg px-3 py-1.5">Cancel</Link>
      </div>

      <CompletionCertForm
        contractId={id}
        contractTotal={Number(contract.total)}
        scopeOfWork={undefined}
      />
    </div>
  );
}
