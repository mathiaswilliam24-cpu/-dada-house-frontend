import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;
  const body = await req.json();
  const template = await db.mktTemplate.update({
    where: { id },
    data: {
      name: body.name,
      subject: body.subject,
      previewText: body.previewText,
      htmlContent: body.htmlBody ?? body.htmlContent,
      textContent: body.textBody ?? body.textContent,
      category: body.category,
    },
  });
  return NextResponse.json({ template });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;
  await db.mktTemplate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
