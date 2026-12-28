import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const report = await db.existingConditionsReport.findUnique({
    where: { id },
    include: { items: { orderBy: { sortOrder: "asc" } }, contract: { select: { id: true, contractNumber: true, customerName: true, customerEmail: true } } },
  });
  if (!report) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(report);
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"];
  if (!ADMIN_ROLES.includes(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();

  const report = await db.existingConditionsReport.findUnique({
    where: { id },
    include: { contract: { select: { customerEmail: true, customerName: true, projectAddress: true } } },
  });
  if (!report) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (body.action === "send" && report.contract?.customerEmail) {
    const { resend, FROM_EMAIL } = await import("@/lib/resend");
    const propertyAddr = report.propertyAddress ?? report.contract.projectAddress ?? "your property";
    await resend.emails.send({
      from: FROM_EMAIL,
      to: report.contract.customerEmail,
      subject: `Pre-Work Property Condition Report — ${propertyAddr}`,
      html: `<p>Dear ${report.contract.customerName ?? "Customer"},</p>
<p>Before starting work at <strong>${propertyAddr}</strong>, our technician documented the existing conditions of the property. Please review this report to confirm the pre-existing conditions noted.</p>
<p>This report protects both you and DADA HOUSE by clearly establishing what was present before work began.</p>
<p>If you have any questions about the documented conditions, please contact us before work begins.</p>
<p><strong>DADA HOUSE LLC</strong><br/>Houston, TX</p>`,
    });
    await db.existingConditionsReport.update({ where: { id }, data: { status: "SENT", sentAt: new Date() } });
    return NextResponse.json({ success: true });
  }

  const { action: _a, ...data } = body;
  const updated = await db.existingConditionsReport.update({ where: { id }, data });
  return NextResponse.json(updated);
}
