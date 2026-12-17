import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

// DEV-ONLY: wipes all PM data for a given email so you can re-test registration
export async function GET(req: NextRequest) {
  return DELETE(req);
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const email = req.nextUrl.searchParams.get("email");
  if (!email) return NextResponse.json({ error: "email param required" }, { status: 400 });

  const user = await db.user.findUnique({
    where: { email },
    include: { pmMemberships: { include: { company: true } } },
  });

  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const deleted: string[] = [];

  for (const m of user.pmMemberships) {
    const cid = m.companyId;
    await db.pMAuditLog.deleteMany({ where: { companyId: cid } });
    await db.pMNotification.deleteMany({ where: { companyId: cid } });
    await db.pMCompanyMember.deleteMany({ where: { companyId: cid } });
    await db.pMCompany.delete({ where: { id: cid } });
    deleted.push(m.company.companyName);
  }

  await db.verificationToken.deleteMany({ where: { identifier: email } });
  await db.user.update({
    where: { id: user.id },
    data: { role: "CLIENT", emailVerified: null },
  });

  return NextResponse.json({ success: true, deleted, message: `PM data cleared for ${email}` });
}
