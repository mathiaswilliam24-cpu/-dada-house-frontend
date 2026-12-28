import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const cert = await db.completionCertificate.findUnique({
    where: { id },
    include: {
      punchListItems: { orderBy: { createdAt: "asc" } },
      contract: { select: { id: true, contractNumber: true, customerName: true, customerEmail: true, customerPhone: true, projectAddress: true, projectName: true } },
    },
  });
  if (!cert) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(cert);
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER", "TECHNICIAN"];
  if (!ADMIN_ROLES.includes(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();

  const cert = await db.completionCertificate.findUnique({
    where: { id },
    include: { contract: { select: { customerEmail: true, customerName: true, projectAddress: true, projectName: true } } },
  });
  if (!cert) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (body.action === "send" && cert.contract?.customerEmail) {
    const appUrl = process.env.NEXTAUTH_URL ?? "https://dada-house.com";
    const reviewUrl = `${appUrl}/completion-cert/${cert.reportToken}`;

    const { resend, FROM_EMAIL } = await import("@/lib/resend");
    await resend.emails.send({
      from: FROM_EMAIL,
      to: cert.contract.customerEmail,
      subject: `Project Completion Certificate — ${cert.contract.projectName ?? cert.contract.projectAddress}`,
      html: `<p>Dear ${cert.contract.customerName ?? "Customer"},</p>
<p>The work at <strong>${cert.contract.projectAddress}</strong> has been completed. Please review the completion certificate and confirm your acceptance.</p>
<p><a href="${reviewUrl}" style="background:#1B3FA8;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;margin:16px 0;">Review & Sign Completion Certificate</a></p>
<p>This link will allow you to:</p>
<ul>
  <li>Review all completed work and installed materials</li>
  <li>View before/after photos</li>
  <li>Accept the work or note any concerns</li>
  <li>Sign the completion certificate</li>
</ul>
<p>Thank you for choosing DADA HOUSE!</p>
<p><strong>DADA HOUSE LLC</strong><br/>Houston, TX</p>`,
    });

    await db.completionCertificate.update({ where: { id }, data: { status: "PENDING_CUSTOMER", sentAt: new Date() } });
    return NextResponse.json({ success: true });
  }

  if (body.action === "update_punch_item") {
    const { itemId, status } = body;
    await db.completionPunchListItem.update({
      where: { id: itemId },
      data: { status, completedAt: status === "COMPLETED" ? new Date() : null },
    });
    return NextResponse.json({ success: true });
  }

  const { action: _a, ...data } = body;
  const updated = await db.completionCertificate.update({ where: { id }, data });
  return NextResponse.json(updated);
}
