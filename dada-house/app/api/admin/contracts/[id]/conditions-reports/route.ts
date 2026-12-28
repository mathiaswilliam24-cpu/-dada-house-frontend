import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const reports = await db.existingConditionsReport.findMany({
    where: { contractId: id },
    include: { items: { orderBy: { sortOrder: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(reports);
}

export async function POST(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER", "TECHNICIAN"];
  if (!ADMIN_ROLES.includes(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();

  const contract = await db.smartContract.findUnique({ where: { id }, select: { id: true, projectAddress: true, customerId: true } });
  if (!contract) return NextResponse.json({ error: "Contract not found" }, { status: 404 });

  const { items = [], ...reportFields } = body;

  const report = await db.existingConditionsReport.create({
    data: {
      contractId: id,
      customerId: contract.customerId ?? null,
      propertyAddress: reportFields.propertyAddress ?? contract.projectAddress,
      technicianId: session.user.id,
      status: "DRAFT",
      items: {
        create: (items as Array<{
          propertyArea?: string;
          roomName?: string;
          damageType: string;
          description: string;
          severity?: string;
          photos?: string[];
          notes?: string;
          sortOrder?: number;
        }>).map((item, idx) => ({
          propertyArea: item.propertyArea ?? null,
          roomName: item.roomName ?? null,
          damageType: item.damageType,
          description: item.description,
          severity: item.severity ?? "MINOR",
          photos: item.photos ?? [],
          notes: item.notes ?? null,
          sortOrder: item.sortOrder ?? idx,
        })),
      },
    },
    include: { items: true },
  });

  return NextResponse.json(report, { status: 201 });
}
