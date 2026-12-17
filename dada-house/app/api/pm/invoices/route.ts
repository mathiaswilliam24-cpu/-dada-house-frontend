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

  const invoices = await db.pMInvoice.findMany({
    where: {
      companyId,
      ...(status ? { status: status as never } : {}),
      ...(search ? {
        OR: [
          { invoiceNumber: { contains: search, mode: "insensitive" } },
          { booking: { property: { address: { contains: search, mode: "insensitive" } } } },
        ],
      } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      booking: {
        select: {
          bookingNumber: true,
          property: { select: { address: true } },
        },
      },
    },
  });

  return NextResponse.json({
    invoices: invoices.map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      status: inv.status,
      total: inv.total,
      amountPaid: inv.amountPaid,
      balanceDue: inv.balanceDue,
      createdAt: inv.createdAt,
      paidAt: inv.paidAt,
      pdfUrl: inv.pdfUrl,
      bookingNumber: inv.booking.bookingNumber,
      propertyAddress: inv.booking.property.address,
    })),
  });
}
