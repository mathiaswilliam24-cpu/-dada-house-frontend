import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const projects = await db.project.findMany({
    where: { customerId: id, status: { not: "CANCELED" } },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, address: true, contractAmount: true, depositAmount: true, status: true },
  });

  return NextResponse.json(projects);
}
