import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

async function getPMCompany(userId: string) {
  const member = await db.pMCompanyMember.findFirst({ where: { userId } });
  return member?.companyId ?? null;
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const companyId = await getPMCompany(session.user.id);
  if (!companyId) return NextResponse.json({ error: "No company" }, { status: 404 });

  const search = req.nextUrl.searchParams.get("q") ?? "";
  const status = req.nextUrl.searchParams.get("status") ?? "";

  const bookings = await db.pMBooking.findMany({
    where: {
      companyId,
      ...(status ? { status: status as never } : {}),
      ...(search ? {
        OR: [
          { bookingNumber: { contains: search, mode: "insensitive" } },
          { property: { address: { contains: search, mode: "insensitive" } } },
          { property: { city: { contains: search, mode: "insensitive" } } },
        ],
      } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: { property: { select: { address: true, city: true } } },
  });

  return NextResponse.json({
    bookings: bookings.map((b) => ({
      id: b.id,
      bookingNumber: b.bookingNumber,
      status: b.status,
      paymentStatus: b.paymentStatus,
      propertyAddress: b.property.address,
      propertyCity: b.property.city,
      scheduledStart: b.scheduledStart,
      total: b.total,
      createdAt: b.createdAt,
    })),
  });
}
