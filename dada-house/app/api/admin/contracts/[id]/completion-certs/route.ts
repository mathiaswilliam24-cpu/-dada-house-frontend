import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { randomBytes } from "crypto";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const certs = await db.completionCertificate.findMany({
    where: { contractId: id },
    include: { punchListItems: { orderBy: { createdAt: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(certs);
}

export async function POST(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER", "TECHNICIAN"];
  if (!ADMIN_ROLES.includes(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();

  const contract = await db.smartContract.findUnique({
    where: { id },
    select: { id: true, total: true },
  });
  if (!contract) return NextResponse.json({ error: "Contract not found" }, { status: 404 });

  const existing = await db.completionCertificate.findUnique({ where: { contractId: id } });
  if (existing) return NextResponse.json({ error: "A completion certificate already exists for this contract", certId: existing.id }, { status: 409 });

  const { punchListItems = [], ...certFields } = body;
  const reportToken = randomBytes(16).toString("hex");

  const cert = await db.completionCertificate.create({
    data: {
      contractId: id,
      technicianId: session.user.id,
      status: "DRAFT",
      reportToken,
      completedWork: certFields.completedWork ?? [],
      installedMaterials: certFields.installedMaterials ?? [],
      beforePhotos: certFields.beforePhotos ?? [],
      afterPhotos: certFields.afterPhotos ?? [],
      technicianNotes: certFields.technicianNotes ?? null,
      finalContractAmount: certFields.finalContractAmount ?? Number(contract.total),
      punchListItems: {
        create: (punchListItems as Array<{
          description: string;
          location?: string;
          photos?: string[];
          deadline?: string;
          notes?: string;
        }>).map((item) => ({
          description: item.description,
          location: item.location ?? null,
          photos: item.photos ?? [],
          deadline: item.deadline ? new Date(item.deadline) : null,
          notes: item.notes ?? null,
          status: "OPEN",
        })),
      },
    },
    include: { punchListItems: true },
  });

  return NextResponse.json(cert, { status: 201 });
}
