import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const approvals = await db.materialApproval.findMany({
    where: { contractId: id },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ approvals });
}

export async function POST(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  const contract = await db.smartContract.findUnique({
    where: { id },
    select: { id: true, customerId: true, appointmentId: true },
  });
  if (!contract) return NextResponse.json({ error: "Contract not found" }, { status: 404 });

  type OptionInput = {
    id?: string;
    productName: string;
    brand?: string;
    model?: string;
    sku?: string;
    color?: string;
    dimensions?: string;
    thickness?: string;
    imageUrl?: string;
    unitPrice?: number;
    notes?: string;
  };
  type ItemInput = {
    productName: string;
    brand?: string;
    model?: string;
    sku?: string;
    color?: string;
    dimensions?: string;
    thickness?: string;
    imageUrl?: string;
    installLocation?: string;
    quantity?: number;
    unit?: string;
    materialId?: string;
    options?: OptionInput[];
  };

  const approval = await db.materialApproval.create({
    data: {
      contractId: id,
      customerId: contract.customerId ?? null,
      appointmentId: contract.appointmentId ?? null,
      status: "PENDING",
      items: {
        create: (body.items ?? []).map((item: ItemInput) => ({
          productName: item.productName,
          brand: item.brand ?? null,
          model: item.model ?? null,
          sku: item.sku ?? null,
          color: item.color ?? null,
          dimensions: item.dimensions ?? null,
          thickness: item.thickness ?? null,
          imageUrl: item.imageUrl ?? null,
          installLocation: item.installLocation ?? null,
          quantity: Number(item.quantity ?? 1),
          unit: item.unit ?? "Each",
          materialId: item.materialId ?? null,
          status: "PENDING",
          options: item.options ?? [],
        })),
      },
    },
    include: { items: true },
  });

  return NextResponse.json({ approval }, { status: 201 });
}
