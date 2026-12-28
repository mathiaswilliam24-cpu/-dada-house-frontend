import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { resend, FROM_EMAIL } from "@/lib/resend";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const approval = await db.materialApproval.findUnique({
    where: { id },
    include: {
      items: { orderBy: { id: "asc" } },
      contract: { select: { contractNumber: true, projectName: true, customerName: true, customerEmail: true } },
    },
  });
  if (!approval) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ approval });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  const existing = await db.materialApproval.findUnique({
    where: { id },
    include: { contract: { select: { customerEmail: true, customerName: true, contractNumber: true, projectName: true } } },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Admin sends to customer
  if (body.action === "send") {
    const email = body.customerEmail ?? existing.contract?.customerEmail;
    if (!email) return NextResponse.json({ error: "No customer email on file" }, { status: 400 });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://dada-house.com";
    const reviewUrl = `${appUrl}/material-approval/${id}`;

    await db.materialApproval.update({
      where: { id },
      data: { status: "SENT", sentAt: new Date() },
    });

    try {
      await resend.emails.send({
        from: FROM_EMAIL,
        to: email,
        subject: `Action Required: Review Your Material Selections — ${existing.contract?.contractNumber ?? "Contract"}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: #0A1628; padding: 24px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 20px;">DADA HOUSE LLC</h1>
            </div>
            <div style="padding: 32px 24px;">
              <p>Hello ${existing.contract?.customerName ?? "Valued Customer"},</p>
              <p>We have prepared material selections for your project <strong>${existing.contract?.projectName ?? ""}</strong> and need your approval before we proceed.</p>
              <p>Please click the button below to review each material, see product details, and approve or flag any concerns.</p>
              <div style="text-align: center; margin: 32px 0;">
                <a href="${reviewUrl}" style="background: #1B3FA8; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 15px;">
                  Review Materials →
                </a>
              </div>
              <p style="color: #6b7280; font-size: 13px;">This link is unique to your project. If you have questions, call us at <strong>(713) 820-1442</strong>.</p>
            </div>
          </div>
        `,
      });
    } catch (err) {
      console.error("Failed to send material approval email:", err);
    }

    return NextResponse.json({ success: true });
  }

  // Generic status update
  const updated = await db.materialApproval.update({
    where: { id },
    data: {
      ...(body.status && { status: body.status }),
    },
  });
  return NextResponse.json({ approval: updated });
}
