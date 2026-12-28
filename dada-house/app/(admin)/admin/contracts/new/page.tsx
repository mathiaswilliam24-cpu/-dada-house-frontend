import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { ContractWizard } from "@/components/contracts/ContractWizard";

export const dynamic = "force-dynamic";

export default async function NewContractPage({ searchParams }: { searchParams: Promise<{ appointmentId?: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");

  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER", "CUSTOMER_SERVICE_REP"];
  if (!ADMIN_ROLES.includes(session.user.role)) redirect("/admin/contracts");

  const { appointmentId } = await searchParams;

  const [customers, technicians, appointment] = await Promise.all([
    db.customer.findMany({
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      select: { id: true, firstName: true, lastName: true, email: true, phone: true, address: true, city: true, state: true, zipCode: true },
    }),
    db.user.findMany({
      where: { role: { in: ["TECHNICIAN", "ADMIN", "MANAGER"] } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true },
    }),
    appointmentId
      ? db.appointment.findUnique({
          where: { id: appointmentId },
          select: { id: true, appointmentNumber: true, name: true, address: true, city: true, service: true, subservice: true, technicianId: true },
        })
      : Promise.resolve(null),
  ]);

  return (
    <ContractWizard
      customers={customers}
      technicians={technicians}
      linkedAppointmentId={appointment?.id ?? null}
      linkedAppointmentNumber={appointment?.appointmentNumber ?? null}
    />
  );
}
