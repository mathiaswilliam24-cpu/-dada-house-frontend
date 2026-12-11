import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// GET — fetch a specific year report
export async function GET(req: NextRequest, { params }: { params: Promise<{ year: string }> }) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { year: yearStr } = await params;
  const year = parseInt(yearStr);
  if (isNaN(year)) return NextResponse.json({ error: "Invalid year" }, { status: 400 });

  const report = await db.yearEndReport.findUnique({ where: { year } });
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

  return NextResponse.json(report);
}

// PATCH — close the report (lock it)
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ year: string }> }) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { year: yearStr } = await params;
  const year = parseInt(yearStr);
  const body = await req.json().catch(() => ({}));

  const report = await db.yearEndReport.findUnique({ where: { year } });
  if (!report) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await db.yearEndReport.update({
    where: { year },
    data: {
      status: body.status ?? "CLOSED",
      closedAt: body.status === "CLOSED" && !report.closedAt ? new Date() : report.closedAt,
    },
  });

  return NextResponse.json(updated);
}
