import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { z } from "zod";

export const dynamic = "force-dynamic";

const campaignSchema = z.object({
  name:                     z.string().min(1),
  description:              z.string().optional(),
  publicHeadline:           z.string().optional(),
  publicDescription:        z.string().optional(),
  imageUrl:                 z.string().optional(),
  startDate:                z.string().optional(),
  endDate:                  z.string().optional(),
  rewardType:               z.enum(["loyalty_points", "promo_credit", "percentage_discount", "fixed_discount", "free_service", "custom"]),
  rewardAmount:             z.number().min(0),
  rewardDescription:        z.string().optional(),
  eligibleServices:         z.array(z.string()).optional(),
  eligibleLocations:        z.array(z.string()).optional(),
  minimumPurchaseAmount:    z.number().optional(),
  maximumRewardPerInvoice:  z.number().optional(),
  maximumRewardPercentage:  z.number().optional(),
  maximumRegistrations:     z.number().int().optional(),
  totalBudget:              z.number().optional(),
  rewardExpirationDays:     z.number().int().optional(),
  newCustomersOnly:         z.boolean().optional(),
  existingCustomersAllowed: z.boolean().optional(),
  defaultCommissionRate:    z.number().optional(),
  customTerms:              z.string().optional(),
  status:                   z.enum(["DRAFT", "ACTIVE", "PAUSED", "ENDED"]).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const campaigns = await db.referralCampaign.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { referralLinks: true, attributions: true } } },
  });

  return NextResponse.json({ campaigns });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const parsed = campaignSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data", details: parsed.error.flatten() }, { status: 400 });

  const campaign = await db.referralCampaign.create({
    data: {
      ...parsed.data,
      startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : null,
      endDate:   parsed.data.endDate   ? new Date(parsed.data.endDate)   : null,
      eligibleServices: parsed.data.eligibleServices ?? [],
      eligibleLocations: parsed.data.eligibleLocations ?? [],
    },
  });

  return NextResponse.json({ campaign }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id, ...updates } = await req.json();
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const campaign = await db.referralCampaign.update({
    where: { id },
    data: {
      ...updates,
      startDate: updates.startDate ? new Date(updates.startDate) : undefined,
      endDate:   updates.endDate   ? new Date(updates.endDate)   : undefined,
    },
  });

  return NextResponse.json({ campaign });
}
