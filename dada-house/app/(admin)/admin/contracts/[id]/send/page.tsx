import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { SendContractClient } from "./SendContractClient";

export const dynamic = "force-dynamic";

export default async function SendContractPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");

  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"];
  if (!ADMIN_ROLES.includes(session.user.role)) redirect("/admin");

  const { id } = await params;

  const contract = await db.smartContract.findUnique({
    where: { id },
    select: {
      id: true,
      contractNumber: true,
      projectName: true,
      projectAddress: true,
      customerName: true,
      customerEmail: true,
      customerPhone: true,
      total: true,
      status: true,
      contractText: true,
    },
  });

  if (!contract) notFound();

  if (!contract.contractText) {
    redirect(`/admin/contracts/${id}`);
  }

  return (
    <SendContractClient
      contract={{
        id: contract.id,
        contractNumber: contract.contractNumber,
        projectName: contract.projectName,
        projectAddress: contract.projectAddress,
        customerName: contract.customerName,
        customerEmail: contract.customerEmail ?? "",
        customerPhone: contract.customerPhone ?? "",
        total: Number(contract.total),
        status: contract.status,
      }}
    />
  );
}
