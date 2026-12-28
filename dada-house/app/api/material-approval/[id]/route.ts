import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { resend, FROM_EMAIL } from "@/lib/resend";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const approval = await db.materialApproval.findUnique({
    where: { id },
    include: {
      items: { orderBy: { id: "asc" } },
      contract: { select: { contractNumber: true, projectName: true, customerName: true } },
    },
  });
  if (!approval) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!["SENT", "VIEWED", "PARTIALLY_APPROVED"].includes(approval.status)) {
    return NextResponse.json({ error: "This approval is not active" }, { status: 410 });
  }
  // Mark viewed
  if (approval.status === "SENT") {
    await db.materialApproval.update({ where: { id }, data: { status: "VIEWED" } });
  }
  return NextResponse.json({ approval });
}

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await req.json();

  const approval = await db.materialApproval.findUnique({
    where: { id },
    include: {
      items: true,
      contract: { select: { contractNumber: true, projectName: true, customerName: true, customerEmail: true } },
    },
  });
  if (!approval) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!["SENT", "VIEWED", "PARTIALLY_APPROVED"].includes(approval.status)) {
    return NextResponse.json({ error: "This approval is not active" }, { status: 410 });
  }

  // body.responses: Array<{ itemId: string; status: "APPROVED" | "REJECTED" | "SUBSTITUTION_REQUESTED"; comment?: string }>
  type Response = { itemId: string; status: string; comment?: string };
  const responses: Response[] = body.responses ?? [];

  await Promise.all(
    responses.map((r) =>
      db.materialApprovalItem.update({
        where: { id: r.itemId },
        data: {
          status: r.status,
          customerComment: r.comment ?? null,
          approvedAt: r.status === "APPROVED" ? new Date() : null,
        },
      })
    )
  );

  // Recalculate overall status
  const updatedItems = await db.materialApprovalItem.findMany({ where: { approvalId: id } });
  const allApproved = updatedItems.every((i) => i.status === "APPROVED");
  const anyRejected = updatedItems.some((i) => i.status === "REJECTED" || i.status === "SUBSTITUTION_REQUESTED");
  const overallStatus = allApproved
    ? "FULLY_APPROVED"
    : anyRejected
    ? "PARTIALLY_APPROVED"
    : "VIEWED";

  await db.materialApproval.update({
    where: { id },
    data: { status: overallStatus, respondedAt: new Date() },
  });

  // Notify admin
  try {
    const adminEmail = process.env.ADMIN_EMAIL ?? "admin@dada-house.com";
    const approvedCount  = updatedItems.filter((i) => i.status === "APPROVED").length;
    const rejectedCount  = updatedItems.filter((i) => i.status === "REJECTED").length;
    const subCount       = updatedItems.filter((i) => i.status === "SUBSTITUTION_REQUESTED").length;

    await resend.emails.send({
      from: FROM_EMAIL,
      to: adminEmail,
      subject: `Material Approval Response — ${approval.contract?.contractNumber ?? "Contract"}`,
      html: `
        <p><strong>${approval.contract?.customerName}</strong> has responded to the material approval for <strong>${approval.contract?.projectName}</strong>.</p>
        <p>Results: ${approvedCount} approved, ${rejectedCount} rejected, ${subCount} substitution requested.</p>
        <p>Overall status: <strong>${overallStatus.replace(/_/g, " ")}</strong></p>
      `,
    });
  } catch (err) {
    console.error("Failed to send admin notification:", err);
  }

  return NextResponse.json({ success: true, status: overallStatus });
}
