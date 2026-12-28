import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

type Params = { params: Promise<{ token: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { token } = await params;
  const cert = await db.completionCertificate.findUnique({
    where: { reportToken: token },
    include: {
      punchListItems: { orderBy: { createdAt: "asc" } },
      contract: { select: { contractNumber: true, customerName: true, projectAddress: true, projectName: true } },
    },
  });
  if (!cert) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (cert.status === "DRAFT") {
    await db.completionCertificate.update({ where: { id: cert.id }, data: { status: "PENDING_CUSTOMER" } });
  }

  return NextResponse.json(cert);
}

export async function POST(req: NextRequest, { params }: Params) {
  const { token } = await params;
  const cert = await db.completionCertificate.findUnique({
    where: { reportToken: token },
    include: { contract: { select: { customerEmail: true, customerName: true, projectAddress: true } } },
  });
  if (!cert) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (cert.customerSignedAt) return NextResponse.json({ error: "Already signed" }, { status: 409 });

  const body = await req.json();
  const { acceptance, notes, typedName } = body as { acceptance: string; notes?: string; typedName: string };

  const newStatus = acceptance === "ACCEPTED" ? "CUSTOMER_ACCEPTED" : "CUSTOMER_DISPUTED";

  await db.completionCertificate.update({
    where: { id: cert.id },
    data: {
      status: newStatus,
      customerAcceptance: acceptance,
      customerNotes: notes ?? null,
      customerSignatureUrl: typedName,
      customerSignedAt: new Date(),
    },
  });

  if (cert.contract?.customerEmail && acceptance === "ACCEPTED") {
    const { resend, FROM_EMAIL } = await import("@/lib/resend");
    await resend.emails.send({
      from: FROM_EMAIL,
      to: cert.contract.customerEmail,
      subject: "Project Completion Confirmed — Thank You!",
      html: `<p>Dear ${cert.contract.customerName ?? "Customer"},</p>
<p>Thank you for confirming the completion of your project at <strong>${cert.contract.projectAddress}</strong>.</p>
<p>Signed by: <strong>${typedName}</strong></p>
<p>DADA HOUSE will follow up with your final invoice shortly.</p>
<p>Thank you for choosing DADA HOUSE!</p>
<p><strong>DADA HOUSE LLC</strong><br/>Houston, TX</p>`,
    });
  }

  return NextResponse.json({ success: true, status: newStatus });
}
