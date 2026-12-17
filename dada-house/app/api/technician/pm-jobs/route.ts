import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;

  // Find work orders assigned to this technician (leadTechId) or in assignedTeam
  const jobs = await db.pMWorkOrder.findMany({
    where: {
      OR: [
        { leadTechId: userId },
        // assignedTeam is JSON array of userId strings
        // Prisma JSON contains filter
        { assignedTeam: { array_contains: userId } },
      ],
    },
    include: {
      booking: {
        include: {
          company: { select: { companyName: true } },
          property: { select: { address: true, city: true } },
          package: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ jobs });
}
