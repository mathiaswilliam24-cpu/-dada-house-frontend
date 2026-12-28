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

  const [customerRecords, appointmentRows, technicians, appointment] = await Promise.all([
    db.customer.findMany({
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      select: { id: true, firstName: true, lastName: true, email: true, phone: true, address: true, city: true, state: true, zipCode: true },
    }),
    // Pull past appointment customers so anyone who booked but isn't a Customer record still appears
    db.appointment.findMany({
      orderBy: { createdAt: "desc" },
      select: { name: true, phone: true, email: true, address: true, city: true },
      distinct: ["phone"],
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

  // Merge: Customer records first, then appointment-only people not already in Customer table
  const customerPhones = new Set(customerRecords.map((c) => c.phone));
  const appointmentCustomers = appointmentRows
    .filter((a) => !customerPhones.has(a.phone))
    .map((a) => {
      const parts = a.name.trim().split(/\s+/);
      return {
        id: "",                       // no Customer record — customerId will be null on the contract
        firstName: parts[0] ?? a.name,
        lastName: parts.slice(1).join(" ") || null,
        email: a.email || null,
        phone: a.phone,
        address: a.address || null,
        city: a.city || null,
        state: null as string | null,
        zipCode: null as string | null,
      };
    });

  const customers = [
    ...customerRecords,
    ...appointmentCustomers,
  ].sort((a, b) => a.firstName.localeCompare(b.firstName));

  return (
    <ContractWizard
      customers={customers}
      technicians={technicians}
      linkedAppointmentId={appointment?.id ?? null}
      linkedAppointmentNumber={appointment?.appointmentNumber ?? null}
    />
  );
}
