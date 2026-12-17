import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const member = await db.pMCompanyMember.findFirst({
    where: { userId: session.user.id },
    select: { companyId: true },
  });
  if (!member) return NextResponse.json({ error: "Not a PM member" }, { status: 403 });

  const invoice = await db.pMInvoice.findFirst({
    where: { id, companyId: member.companyId },
    include: {
      booking: { select: { bookingNumber: true, property: { select: { address: true } } } },
    },
  });
  if (!invoice) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ invoice });
}
