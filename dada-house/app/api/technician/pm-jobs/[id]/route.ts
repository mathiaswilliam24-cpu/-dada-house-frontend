import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const userId = session.user.id;

  const job = await db.pMWorkOrder.findFirst({
    where: {
      id,
      OR: [
        { leadTechId: userId },
        { assignedTeam: { array_contains: userId } },
      ],
    },
    include: {
      tasks: { orderBy: { sortOrder: "asc" } },
      photos: { orderBy: { uploadedAt: "desc" } },
      booking: {
        include: {
          company: { select: { companyName: true } },
          property: { select: { address: true, city: true } },
          package: { select: { name: true } },
        },
      },
    },
  });

  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ job });
}
