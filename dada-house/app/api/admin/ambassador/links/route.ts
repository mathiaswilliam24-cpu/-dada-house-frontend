import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { generateReferralCode } from "@/lib/ambassador";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  ambassadorId: z.string().optional(),
  campaignId:   z.string().optional(),
  code:         z.string().optional(),
  label:        z.string().optional(),
  expiresAt:    z.string().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const ambassadorId = searchParams.get("ambassadorId");

  const links = await db.referralLink.findMany({
    where: ambassadorId ? { ambassadorId } : {},
    include: {
      ambassador: { select: { firstName: true, lastName: true } },
      campaign:   { select: { name: true, rewardType: true, rewardAmount: true } },
      _count:     { select: { clicks: true, attributions: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ links });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  const d = parsed.data;
  let code = d.code;
  if (!code) {
    if (d.ambassadorId) {
      const amb = await db.ambassador.findUnique({ where: { id: d.ambassadorId }, select: { firstName: true, lastName: true } });
      code = await generateReferralCode(amb?.firstName ?? "DADA", amb?.lastName);
    } else {
      code = await generateReferralCode("DADA");
    }
  }

  // Ensure code is unique
  const existing = await db.referralLink.findUnique({ where: { code } });
  if (existing) return NextResponse.json({ error: "Code already in use." }, { status: 409 });

  const link = await db.referralLink.create({
    data: {
      code,
      ambassadorId: d.ambassadorId,
      campaignId:   d.campaignId,
      label:        d.label,
      expiresAt:    d.expiresAt ? new Date(d.expiresAt) : null,
    },
    include: {
      ambassador: { select: { firstName: true, lastName: true } },
      campaign:   { select: { name: true } },
    },
  });

  return NextResponse.json({ link }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id, ...updates } = await req.json();
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const link = await db.referralLink.update({
    where: { id },
    data: {
      ...updates,
      expiresAt: updates.expiresAt ? new Date(updates.expiresAt) : undefined,
    },
  });

  return NextResponse.json({ link });
}
