import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getLinkedCustomer } from "@/lib/portal-access";

export const dynamic = "force-dynamic";

/** Returns the customer's referral attribution and reward info, if any. */
export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth instanceof NextResponse) return auth;

  const customer = await getLinkedCustomer(auth.id);
  if (!customer) return NextResponse.json({ linked: false });

  const attribution = await db.referralAttribution.findUnique({
    where: { customerId: customer.id },
    include: {
      ambassador: { select: { firstName: true, lastName: true } },
      campaign: { select: { name: true, rewardType: true, rewardAmount: true, rewardExpirationDays: true } },
    },
  });

  if (!attribution) return NextResponse.json({ linked: true, referred: false });

  return NextResponse.json({
    linked: true,
    referred: true,
    rewardGranted: attribution.rewardGranted,
    rewardType: attribution.rewardType ?? attribution.campaign?.rewardType,
    rewardAmount: attribution.rewardAmount ?? attribution.campaign?.rewardAmount,
    rewardGrantedAt: attribution.rewardGrantedAt,
    rewardExpirationDays: attribution.campaign?.rewardExpirationDays ?? null,
    campaignName: attribution.campaign?.name,
    ambassadorName: attribution.ambassador
      ? `${attribution.ambassador.firstName} ${attribution.ambassador.lastName ?? ""}`.trim()
      : null,
    registeredAt: attribution.registeredAt,
    status: attribution.status,
  });
}
