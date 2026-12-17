import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

async function getCompanyId(userId: string) {
  const member = await db.pMCompanyMember.findFirst({
    where: { userId },
    select: { companyId: true },
  });
  return member?.companyId ?? null;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const companyId = await getCompanyId(session.user.id);
  if (!companyId) return NextResponse.json({ error: "No company" }, { status: 403 });

  const { id } = await params;

  const booking = await db.pMBooking.findFirst({
    where: { id, companyId },
    include: {
      property: { select: { address: true, city: true, state: true, propertyType: true } },
      package: { select: { name: true, description: true } },
      workOrder: {
        include: {
          tasks: { select: { id: true, description: true, status: true }, orderBy: { sortOrder: "asc" } },
          additionalWork: { orderBy: { requestedAt: "asc" } },
        },
      },
      invoice: { select: { id: true, invoiceNumber: true, status: true, total: true } },
      statusHistory: { orderBy: { changedAt: "asc" } },
    },
  });

  if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ booking });
}
