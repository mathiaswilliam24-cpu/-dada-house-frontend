import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { autoEnrollOnLinkClick } from "@/lib/mkt-engine";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const link = await db.mktTrackingLink.findUnique({ where: { token } });
  if (!link) {
    return NextResponse.redirect(new URL("/property-management", req.url));
  }

  // Bot detection: skip clicks from known email scanner user agents
  const ua = req.headers.get("user-agent") ?? "";
  const isBot = /bot|scanner|preview|check|validator|crawler|spider/i.test(ua);

  if (!isBot) {
    // Record click event
    await db.mktClickEvent.create({
      data: {
        trackingLinkId: link.id,
        companyId: link.companyId ?? null,
        contactId: null,
        userAgent: ua.slice(0, 500),
        isBot: false,
      },
    });

    // Update link counters
    await db.mktTrackingLink.update({
      where: { id: link.id },
      data: { totalClicks: { increment: 1 } },
    });

    // Update company last click date
    if (link.companyId) {
      await db.mktCompany.update({
        where: { id: link.companyId },
        data: {
          status: "LINK_CLICKED",
          leadScore: { increment: 10 },
        },
      }).catch(() => {});

      // Update contact last click date
      if (link.contactEmail) {
        await db.mktContact.updateMany({
          where: { companyId: link.companyId, email: link.contactEmail },
          data: { lastLinkClickedAt: new Date() },
        });
      }

      // Auto-enroll in LINK_CLICKED sequences (fire-and-forget)
      autoEnrollOnLinkClick(link.companyId).catch(() => {});
    }
  }

  // Build destination URL with UTM params
  const dest = new URL(link.destinationUrl);
  if (link.utmSource) dest.searchParams.set("utm_source", link.utmSource);
  if (link.utmMedium) dest.searchParams.set("utm_medium", link.utmMedium);
  if (link.utmCampaign) dest.searchParams.set("utm_campaign", link.utmCampaign);
  if (link.utmContent) dest.searchParams.set("utm_content", link.utmContent);
  // Pass tracking token for website visitor attribution
  dest.searchParams.set("mkt", token);

  return NextResponse.redirect(dest, { status: 302 });
}
