import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { url, category, room, description } = await req.json();

  if (!url || !category) return NextResponse.json({ error: "url and category required" }, { status: 400 });

  const workOrder = await db.pMWorkOrder.findUnique({ where: { id }, select: { id: true } });
  if (!workOrder) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const photo = await db.pMWorkOrderPhoto.create({
    data: {
      workOrderId: id,
      category,
      room: room ?? undefined,
      url,
      description: description ?? undefined,
      uploadedBy: session.user.id,
    },
  });

  return NextResponse.json({ photo });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { photoId } = await req.json();

  await db.pMWorkOrderPhoto.deleteMany({ where: { id: photoId, workOrderId: id } });
  return NextResponse.json({ ok: true });
}
