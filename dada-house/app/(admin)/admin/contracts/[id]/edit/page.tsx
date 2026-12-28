import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ContractEditor } from "./ContractEditor";

export const dynamic = "force-dynamic";

export default async function EditContractPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  if (!["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(session.user.role)) redirect("/admin");

  const { id } = await params;
  const contract = await db.smartContract.findUnique({
    where: { id },
    select: {
      id: true, contractNumber: true, projectName: true, status: true,
      contractText: true, customerName: true, projectAddress: true, total: true,
    },
  });
  if (!contract) notFound();

  if (["SIGNED", "COMPLETED", "ARCHIVED"].includes(contract.status)) {
    redirect(`/admin/contracts/${id}`);
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <ContractEditor contract={contract} />
    </div>
  );
}
