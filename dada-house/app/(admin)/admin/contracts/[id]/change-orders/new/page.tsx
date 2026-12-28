import { auth } from "@/auth";
import { db } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import ChangeOrderForm from "@/components/contracts/ChangeOrderForm";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function NewChangeOrderPage({ params }: Props) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/login");

  const { id } = await params;

  const contract = await db.smartContract.findUnique({
    where: { id },
    select: {
      id: true,
      contractNumber: true,
      projectName: true,
      projectAddress: true,
      estimatedEnd: true,
      status: true,
    },
  });

  if (!contract) return notFound();

  if (["VOIDED", "DECLINED", "EXPIRED"].includes(contract.status)) {
    redirect(`/admin/contracts/${id}`);
  }

  const estimatedEndStr = contract.estimatedEnd
    ? contract.estimatedEnd.toISOString().slice(0, 10)
    : null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
          <Link
            href={`/admin/contracts/${id}`}
            className="text-gray-500 hover:text-gray-700 transition-colors"
            aria-label="Back"
          >
            ←
          </Link>
          <div>
            <h1 className="text-lg font-bold text-gray-900">New Change Order</h1>
            <p className="text-xs text-gray-500">{contract.contractNumber} · {contract.projectName}</p>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <ChangeOrderForm
          contractId={contract.id}
          contractNumber={contract.contractNumber}
          projectName={contract.projectName}
          projectAddress={contract.projectAddress}
          estimatedEnd={estimatedEndStr}
        />
      </div>
    </div>
  );
}
