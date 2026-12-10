import type { Metadata } from "next";
import { db } from "@/lib/db";
import AdminHomePlansClient from "./AdminHomePlansClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Home Maintenance Plans — Admin | DADA HOUSE" };

export default async function AdminHomePlansPage() {
  const [contracts, stats] = await Promise.all([
    db.maintenanceContract.findMany({
      where: {
        planType: { annualPrice: { gte: 300 } },
        OR: [
          { selfEnrolled: true },
          { selfEnrolled: false, membershipNumber: { not: null } },
        ],
      },
      include: {
        customer: { select: { firstName: true, lastName: true, phone: true, userId: true } },
        properties: { select: { id: true, address: true, city: true, state: true } },
        planType: { select: { name: true, annualPrice: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.maintenanceContract.aggregate({
      where: {
        planType: { annualPrice: { gte: 300 } },
        status: "ACTIVE",
      },
      _count: { id: true },
      _sum: { annualTotal: true },
    }),
  ]);

  return (
    <AdminHomePlansClient
      contracts={contracts.map((c) => ({
        ...c,
        paidAt: c.paidAt?.toISOString() ?? null,
        createdAt: c.createdAt.toISOString(),
        renewalDate: c.renewalDate?.toISOString() ?? null,
        membershipStartDate: c.membershipStartDate?.toISOString() ?? null,
      }))}
      stats={{
        activeCount: stats._count.id,
        annualRevenue: stats._sum.annualTotal ?? 0,
      }}
    />
  );
}
