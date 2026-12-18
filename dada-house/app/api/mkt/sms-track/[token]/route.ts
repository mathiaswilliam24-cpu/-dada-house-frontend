import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const link = await db.smsTrackingLink.findUnique({
    where: { token },
    include: { delivery: true },
  });

  if (!link) {
    return NextResponse.redirect("https://dada-house.com");
  }

  const now = new Date();

  // Record click event
  await db.smsClickEvent.create({
    data: {
      linkId: link.id,
      ip: req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? null,
      userAgent: req.headers.get("user-agent") ?? null,
    },
  });

  // Update link stats
  await db.smsTrackingLink.update({
    where: { id: link.id },
    data: {
      totalClicks: { increment: 1 },
      firstClickedAt: link.firstClickedAt ?? now,
    },
  });

  // Update delivery clickedAt
  if (link.deliveryId && !link.delivery?.clickedAt) {
    await db.smsDelivery.update({
      where: { id: link.deliveryId },
      data: { clickedAt: now },
    });
  }

  // Update campaign totalClicked
  if (link.campaignId && link.totalClicks === 0) {
    await db.smsCampaign.update({
      where: { id: link.campaignId },
      data: { totalClicked: { increment: 1 } },
    });
  }

  return NextResponse.redirect(link.destinationUrl);
}
