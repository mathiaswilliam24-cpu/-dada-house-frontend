import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

async function getPMCompany(userId: string) {
  const member = await db.pMCompanyMember.findFirst({
    where: { userId },
    include: { company: true },
  });
  return member?.company ?? null;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const company = await getPMCompany(session.user.id);
  if (!company) return NextResponse.json({ error: "No company found" }, { status: 404 });

  const [
    totalProperties,
    upcomingJobs,
    activeJobs,
    completedJobs,
    pendingApprovals,
    recentBookings,
    totalSpent,
  ] = await Promise.all([
    db.pMProperty.count({ where: { companyId: company.id, isActive: true } }),
    db.pMBooking.count({
      where: {
        companyId: company.id,
        status: { in: ["CONFIRMED", "TEAM_ASSIGNED"] },
        scheduledStart: { gte: new Date() },
      },
    }),
    db.pMBooking.count({
      where: {
        companyId: company.id,
        status: { in: ["TEAM_EN_ROUTE", "TEAM_ARRIVED", "ASSESSMENT", "IN_PROGRESS", "QUALITY_INSPECTION", "FINAL_CLEANING"] },
      },
    }),
    db.pMBooking.count({
      where: { companyId: company.id, status: "COMPLETED" },
    }),
    db.pMBooking.count({
      where: { companyId: company.id, status: "APPROVAL_REQUIRED" },
    }),
    db.pMBooking.findMany({
      where: { companyId: company.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { property: true, package: true },
    }),
    db.pMPayment.aggregate({
      where: { companyId: company.id, status: "PAID" },
      _sum: { amount: true },
    }),
  ]);

  return NextResponse.json({
    company: {
      id: company.id,
      companyName: company.companyName,
      accountNumber: company.accountNumber,
      partnerLevel: company.partnerLevel,
    },
    stats: {
      totalProperties,
      upcomingJobs,
      activeJobs,
      completedJobs,
      pendingApprovals,
      totalSpent: totalSpent._sum.amount ?? 0,
    },
    recentBookings: recentBookings.map((b) => ({
      id: b.id,
      bookingNumber: b.bookingNumber,
      status: b.status,
      propertyAddress: b.property.address,
      propertyCity: b.property.city,
      scheduledStart: b.scheduledStart,
      total: b.total,
      createdAt: b.createdAt,
    })),
  });
}
