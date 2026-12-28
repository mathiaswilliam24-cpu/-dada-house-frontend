import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { SendSignatureForm } from "./SendSignatureForm";

export const dynamic = "force-dynamic";

export default async function SendContractPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");
  if (!["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"].includes(session.user.role)) redirect("/admin");

  const { id } = await params;
  const contract = await db.smartContract.findUnique({
    where: { id },
    select: {
      id: true, contractNumber: true, projectName: true, projectAddress: true,
      customerName: true, customerEmail: true, customerPhone: true,
      contractText: true, status: true, total: true,
    },
  });
  if (!contract) notFound();

  if (!contract.contractText) redirect(`/admin/contracts/${id}`);

  return (
    <div className="max-w-2xl mx-auto p-6">
      <SendSignatureForm contract={contract} />
    </div>
  );
}
