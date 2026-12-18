import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const raw = await db.mktTemplate.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, subject: true, previewText: true, htmlContent: true, textContent: true, category: true, createdAt: true, updatedAt: true },
  });
  const templates = raw.map(t => ({ ...t, htmlBody: t.htmlContent, textBody: t.textContent }));
  return NextResponse.json({ templates });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const template = await db.mktTemplate.create({
    data: {
      name: body.name,
      subject: body.subject,
      previewText: body.previewText,
      htmlContent: body.htmlBody ?? body.htmlContent ?? "",
      textContent: body.textBody ?? body.textContent,
      category: body.category ?? "GENERAL",
    },
  });
  return NextResponse.json({ template }, { status: 201 });
}
