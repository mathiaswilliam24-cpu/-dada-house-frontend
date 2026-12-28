import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { generateContractNumber, logContractEvent } from "@/lib/contracts";
import { ContractStatus } from "@/lib/generated/prisma/client";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "";
  const limit = parseInt(searchParams.get("limit") ?? "50");

  const contracts = await db.smartContract.findMany({
    where: {
      ...(q && {
        OR: [
          { contractNumber: { contains: q, mode: "insensitive" } },
          { customerName: { contains: q, mode: "insensitive" } },
          { projectName: { contains: q, mode: "insensitive" } },
          { projectAddress: { contains: q, mode: "insensitive" } },
          { customerEmail: { contains: q, mode: "insensitive" } },
        ],
      }),
      ...(status && { status: status as ContractStatus }),
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true, contractNumber: true, customerName: true, projectName: true,
      projectAddress: true, status: true, total: true, createdAt: true,
      categories: true, customerEmail: true, customerPhone: true,
    },
  });

  return NextResponse.json({ contracts });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER", "CUSTOMER_SERVICE_REP"];
  if (!ADMIN_ROLES.includes(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();

  const contractNumber = await generateContractNumber();

  const contract = await db.smartContract.create({
    data: {
      contractNumber,
      customerId: body.customerId || null,
      customerName: body.customerName,
      customerEmail: body.customerEmail || null,
      customerPhone: body.customerPhone || null,
      customerAddress: body.customerAddress || null,
      signerRole: body.signerRole || "Property Owner",
      categories: body.categories ?? [],
      projectName: body.projectName || "Home Services Project",
      projectAddress: body.projectAddress || body.customerAddress || "",
      propertyType: body.propertyType || null,
      occupancyStatus: body.occupancyStatus || null,
      estimatedStart: (body.startDate || body.estimatedStart) ? new Date(body.startDate || body.estimatedStart) : null,
      estimatedEnd: (body.completionDate || body.estimatedEnd) ? new Date(body.completionDate || body.estimatedEnd) : null,
      technicianId: body.technicianId || null,
      assignedTechName: body.assignedTechName || null,
      appointmentId: body.appointmentId || null,
      projectId: body.projectId || null,
      laborCost: body.laborCost ?? 0,
      materialCost: body.materialCost ?? 0,
      equipmentCost: body.equipmentCost ?? 0,
      disposalFee: body.disposalCost ?? body.disposalFee ?? 0,
      permitFee: body.permitCost ?? body.permitFee ?? 0,
      transportFee: body.transportCost ?? body.transportFee ?? 0,
      discount: body.discount ?? 0,
      taxRate: body.taxRate ?? 0,
      taxAmount: body.taxAmount ?? 0,
      subtotal: body.subtotal ?? 0,
      total: body.total ?? 0,
      depositAmount: body.depositAmount ?? 0,
      pricingMethod: body.pricingMethod ?? "FIXED_PRICE",
      paymentSchedule: body.paymentSchedule ?? [],
      workmanshipWarrantyMonths: body.workmanshipWarrantyMonths ?? null,
      manufacturerWarranty: body.manufacturerWarranty ?? null,
      warrantyExclusions: body.warrantyExclusions ?? null,
      cancellationTerms: body.cancellationPolicy ?? body.cancellationTerms ?? null,
      formData: {
        ...(body.formData ?? {}),
        projectDescription: body.projectDescription ?? null,
        specialInstructions: body.specialInstructions ?? null,
        workSpecs: body.workSpecs ?? {},
        rooms: body.rooms ?? [],
        materials: body.materials ?? [],
        flooringRooms: body.flooringRooms ?? [],
        includedServices: body.includedServices ?? [],
        excludedServices: body.excludedServices ?? [],
        pricingDisplay: body.pricingDisplay ?? "separate",
        governingLaw: body.governingLaw ?? null,
        disputeResolution: body.disputeResolution ?? null,
      },
      stateCode: body.projectState ?? body.stateCode ?? "TX",
      requireSignedContractBeforeStart: body.requireSignedContractBeforeStart ?? true,
      createdById: session.user.id,
      status: ContractStatus.DRAFT,
    },
  });

  await logContractEvent({
    contractId: contract.id,
    eventType: "CONTRACT_CREATED",
    description: `Contract ${contractNumber} created`,
    userId: session.user.id,
    userName: session.user.name ?? session.user.email ?? "Admin",
    userRole: session.user.role,
  });

  return NextResponse.json({ contract }, { status: 201 });
}
