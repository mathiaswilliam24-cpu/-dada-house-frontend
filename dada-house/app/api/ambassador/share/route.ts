import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ambassador = await db.ambassador.findFirst({
    where: {
      OR: [
        { userId: session.user.id },
        { email: session.user.email ?? "" },
      ],
    },
    select: {
      firstName: true,
      qrCodeUrl: true,
      referralLinks: {
        where: { status: "ACTIVE" },
        select: { code: true },
        orderBy: { createdAt: "asc" },
        take: 1,
      },
    },
  });

  if (!ambassador) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const code = ambassador.referralLinks[0]?.code ?? "";
  const baseUrl = process.env.NEXTAUTH_URL ?? "https://dada-house.com";
  const referralLink = code ? `${baseUrl}/claim?ref=${code}` : "";
  const qrCodeUrl = ambassador.qrCodeUrl
    ?? (code ? `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(referralLink)}` : null);

  return NextResponse.json({
    firstName: ambassador.firstName,
    referralCode: code,
    referralLink,
    qrCodeUrl,
  });
}
