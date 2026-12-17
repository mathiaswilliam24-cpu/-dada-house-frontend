import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const member = await db.pMCompanyMember.findFirst({
    where: { userId: session.user.id },
    select: { companyId: true },
  });
  if (!member) return NextResponse.json({ error: "No company" }, { status: 403 });

  const members = await db.pMCompanyMember.findMany({
    where: { companyId: member.companyId },
    select: { id: true, isOwner: true, jobTitle: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ members });
}
