import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  // SMS templates: MktTemplate records with [SMS] prefix in name
  const templates = await db.mktTemplate.findMany({
    where: { name: { startsWith: "[SMS]" } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ templates });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { name, body, notes } = await req.json() as { name: string; body: string; notes?: string };
  if (!name || !body) return NextResponse.json({ error: "name and body required" }, { status: 400 });

  const template = await db.mktTemplate.create({
    data: {
      name: name.startsWith("[SMS]") ? name : `[SMS] ${name}`,
      subject: name,
      htmlContent: body,
      textContent: body,
      previewText: notes ?? null,
    },
  });
  return NextResponse.json({ template }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id, name, body, notes } = await req.json() as { id: string; name?: string; body?: string; notes?: string };
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const template = await db.mktTemplate.update({
    where: { id },
    data: {
      ...(name ? { name: name.startsWith("[SMS]") ? name : `[SMS] ${name}` } : {}),
      ...(body ? { textContent: body } : {}),
      ...(notes !== undefined ? { previewText: notes } : {}),
    },
  });
  return NextResponse.json({ template });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  await db.mktTemplate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
