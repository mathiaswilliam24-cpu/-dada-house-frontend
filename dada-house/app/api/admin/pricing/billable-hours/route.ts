import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "SUPER_ADMIN", "MANAGER"].includes(session.user.role))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  await db.billableHoursConfig.updateMany({ data: { isActive: false } });
  const config = await db.billableHoursConfig.create({ data: { ...body, isActive: true } });
  return NextResponse.json(config, { status: 201 });
}
