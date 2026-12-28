import { auth } from "@/auth";
import { db } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import MaterialApprovalForm from "@/components/contracts/MaterialApprovalForm";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function NewMaterialApprovalPage({ params }: Props) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/login");

  const { id } = await params;

  const contract = await db.smartContract.findUnique({
    where: { id },
    select: {
      id: true,
      contractNumber: true,
      projectName: true,
      customerEmail: true,
      status: true,
    },
  });

  if (!contract) return notFound();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
          <Link href={`/admin/contracts/${id}`} className="text-gray-500 hover:text-gray-700">←</Link>
          <div>
            <h1 className="text-lg font-bold text-gray-900">New Material Approval</h1>
            <p className="text-xs text-gray-500">{contract.contractNumber} · {contract.projectName}</p>
          </div>
        </div>
      </div>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <MaterialApprovalForm
          contractId={contract.id}
          contractNumber={contract.contractNumber}
          projectName={contract.projectName}
          customerEmail={contract.customerEmail ?? null}
        />
      </div>
    </div>
  );
}
