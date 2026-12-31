import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { adjustPoints } from "@/lib/loyalty";
import { sendOutboundSms } from "@/lib/messaging";
import { randomBytes } from "crypto";

export const dynamic = "force-dynamic";

const BASE_URL = process.env.NEXTAUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "https://dada-house.com";

function resolveVars(body: string, vars: Record<string, string>): string {
  return body.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
}

function normalizePhone(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `+${d}`;
  return raw.startsWith("+") ? raw : `+${d}`;
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const campaigns = await db.pointsCampaign.findMany({
    orderBy: { createdAt: "desc" },
  });

  const result = await Promise.all(
    campaigns.map(async (c) => {
      let redeemed = 0;
      let claimed = 0;
      if (c.sentAt) {
        const deliveries = await db.pointsCampaignDelivery.findMany({
          where: { campaignId: c.id },
          select: { customerId: true, claimedAt: true },
        });
        claimed = deliveries.filter((d) => d.claimedAt).length;
        const customerIds = deliveries.map((d) => d.customerId).filter(Boolean) as string[];
        if (customerIds.length > 0) {
          const accounts = await db.loyaltyAccount.findMany({
            where: { customerId: { in: customerIds } },
            select: {
              transactions: {
                where: { type: "REDEEM", createdAt: { gte: c.sentAt! } },
                select: { id: true },
              },
            },
          });
          redeemed = accounts.filter((a) => a.transactions.length > 0).length;
        }
      }
      return { ...c, redeemed, claimed };
    })
  );

  return NextResponse.json({ campaigns: result });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const { action, name, pointsAmount, smsBody, targetMode, targetFilter,
          targetCity, targetTag, claimWindowDays, importedPhones } = body;

  if (action === "preview") {
    if (targetMode === "import") {
      const phones: string[] = (importedPhones ?? "").split(/[\n,;]+/).map((p: string) => p.trim()).filter(Boolean);
      return NextResponse.json({ count: phones.length });
    }
    const count = await countEligible(targetFilter, targetCity, targetTag);
    return NextResponse.json({ count });
  }

  const pts = parseInt(pointsAmount) || 100;
  const windowDays = parseInt(claimWindowDays) || 7;

  const campaign = await db.pointsCampaign.create({
    data: {
      name: name ?? "Unnamed Points Campaign",
      pointsAmount: pts,
      smsBody: smsBody ?? defaultSms(targetMode === "import"),
      targetMode: targetMode ?? "customers",
      targetFilter: targetFilter ?? "all",
      targetCity: targetCity ?? null,
      targetTag: targetTag ?? null,
      claimWindowDays: windowDays,
      pointsExpireDays: 365,
      status: action === "launch" ? "SENDING" : "DRAFT",
    },
  });

  if (action === "launch") {
    const phones: string[] = targetMode === "import"
      ? (importedPhones ?? "").split(/[\n,;]+/).map((p: string) => p.trim()).filter(Boolean)
      : [];
    launchCampaign(campaign.id, phones).catch(console.error);
  }

  return NextResponse.json({ campaign }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const { id, action, importedPhones, shareEnabled } = body;
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  if (action === "launch") {
    const campaign = await db.pointsCampaign.findUnique({ where: { id } });
    await db.pointsCampaign.update({ where: { id }, data: { status: "SENDING" } });
    const phones: string[] = campaign?.targetMode === "import"
      ? (importedPhones ?? "").split(/[\n,;]+/).map((p: string) => p.trim()).filter(Boolean)
      : [];
    launchCampaign(id, phones).catch(console.error);
  }

  if (action === "toggle_share") {
    await db.pointsCampaign.update({ where: { id }, data: { shareEnabled: Boolean(shareEnabled) } });
  }

  return NextResponse.json({ ok: true });
}

function defaultSms(isProspect: boolean) {
  if (isProspect) {
    return "Hi! DADA HOUSE has reserved {{points}} Reward Points for you 🎁 Claim them before they expire: {{claim_link}}";
  }
  return "Hi {{name}}! 🌟 You just received {{points}} DADA HOUSE Reward Points. Use them on your next service — call (844) 928-0875 or book at dada-house.com";
}

async function countEligible(filter: string, city?: string, tag?: string): Promise<number> {
  return db.customer.count({ where: buildWhere(filter, city, tag) });
}

function buildWhere(filter: string, city?: string, tag?: string) {
  const base: Record<string, unknown> = {
    phone: { not: { startsWith: "+1_prospect_" } },
  };
  if (filter === "inactive_90") {
    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    base.appointments = { none: { createdAt: { gte: cutoff } } };
  } else if (filter === "inactive_180") {
    const cutoff = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);
    base.appointments = { none: { createdAt: { gte: cutoff } } };
  } else if (filter === "by_city" && city) {
    base.city = { equals: city, mode: "insensitive" };
  } else if (filter === "by_tag" && tag) {
    base.tags = { has: tag };
  }
  return base;
}

async function launchCampaign(campaignId: string, importPhones: string[] = []) {
  const campaign = await db.pointsCampaign.findUnique({ where: { id: campaignId } });
  if (!campaign) return;

  const isImport = campaign.targetMode === "import";
  let smsSent = 0;

  if (isImport) {
    // ── Prospect mode: send claim links ──────────────────────────────────
    const claimExpiresAt = new Date(Date.now() + campaign.claimWindowDays * 24 * 60 * 60 * 1000);

    await db.pointsCampaign.update({
      where: { id: campaignId },
      data: { totalRecipients: importPhones.length },
    });

    for (const rawPhone of importPhones) {
      const phone = normalizePhone(rawPhone);
      if (!phone || phone.length < 8) continue;
      const token = randomBytes(16).toString("hex");
      const claimUrl = `${BASE_URL}/claim/${token}`;

      const delivery = await db.pointsCampaignDelivery.create({
        data: {
          campaignId,
          isProspect: true,
          prospectPhone: phone,
          claimToken: token,
          claimExpiresAt,
          pointsGiven: campaign.pointsAmount,
          smsSent: false,
        },
      });

      const text = resolveVars(campaign.smsBody, {
        points: campaign.pointsAmount.toString(),
        claim_link: claimUrl,
        name: "there",
      });

      let ok = false;
      try {
        await sendOutboundSms(phone, text);
        ok = true;
        smsSent++;
      } catch { /* continue */ }

      await db.pointsCampaignDelivery.update({
        where: { id: delivery.id },
        data: { smsSent: ok },
      });
    }
  } else {
    // ── Existing customers mode: give points directly ─────────────────────
    const customers = await db.customer.findMany({
      where: buildWhere(campaign.targetFilter, campaign.targetCity ?? undefined, campaign.targetTag ?? undefined),
      select: { id: true, firstName: true, phone: true },
    });

    await db.pointsCampaign.update({
      where: { id: campaignId },
      data: { totalRecipients: customers.length },
    });

    for (const c of customers) {
      try {
        await adjustPoints(c.id, campaign.pointsAmount, `Points Campaign: ${campaign.name}`);
        let ok = false;
        if (c.phone && !c.phone.startsWith("+1_prospect_")) {
          const text = resolveVars(campaign.smsBody, {
            name: c.firstName,
            points: campaign.pointsAmount.toString(),
          });
          try { await sendOutboundSms(c.phone, text); ok = true; smsSent++; } catch { /* skip */ }
        }
        await db.pointsCampaignDelivery.create({
          data: { campaignId, customerId: c.id, pointsGiven: campaign.pointsAmount, smsSent: ok },
        });
      } catch { /* skip */ }
    }
  }

  await db.pointsCampaign.update({
    where: { id: campaignId },
    data: {
      status: "SENT",
      sentAt: new Date(),
      totalSmsSent: smsSent,
      totalPointsGiven: isImport ? 0 : importPhones.length * campaign.pointsAmount,
    },
  });
}
