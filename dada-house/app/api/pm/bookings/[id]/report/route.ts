import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  // Resolve company
  const member = await db.pMCompanyMember.findFirst({
    where: { userId: session.user.id },
    select: { companyId: true },
  });
  if (!member) return NextResponse.json({ error: "Not a PM company member" }, { status: 403 });

  // Verify booking belongs to this company
  const booking = await db.pMBooking.findFirst({
    where: { id, companyId: member.companyId },
    select: { id: true, workOrder: { select: { id: true, completionReport: true } } },
  });
  if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!booking.workOrder?.completionReport) return NextResponse.json({ report: null });

  const report = booking.workOrder.completionReport;
  // Don't expose internal supervisor notes or cost data to PM company
  return NextResponse.json({
    report: {
      status: report.status,
      propertyCondition: report.propertyCondition,
      workCompleted: report.workCompleted,
      workNotCompleted: report.workNotCompleted,
      issuesFound: report.issuesFound,
      recommendations: report.recommendations,
      sentAt: report.sentAt,
      pdfUrl: report.pdfUrl,
      createdAt: report.createdAt,
    },
  });
}
