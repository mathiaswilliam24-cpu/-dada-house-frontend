import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const DEFAULTS = {
  "ambassador.defaultCommissionRate": "5",        // %
  "ambassador.validationDays": "14",              // days before PENDING → AVAILABLE
  "ambassador.minimumPayout": "50",               // $
  "ambassador.attributionDuration": "lifetime",   // lifetime|30|60|90|180|365
  "ambassador.programEnabled": "true",
  "ambassador.selfReferralPrevention": "true",
  "ambassador.newCustomersOnly": "false",
  "ambassador.maxPayoutPerMonth": "0",            // 0 = no limit
  "ambassador.autoApproval": "false",             // auto-approve applications
  "ambassador.mentorEnabled": "false",            // 2-level mentor commissions
  "ambassador.directShare": "80",                 // % of commission pool to direct ambassador
  "ambassador.mentorShare": "20",                 // % of commission pool to mentor
  "ambassador.promoCredit": "200",               // $ credit shown in ambassador promo SMS
};

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const keys = Object.keys(DEFAULTS);
  const rows = await db.setting.findMany({ where: { key: { in: keys } } });
  const map: Record<string, string> = { ...DEFAULTS };
  for (const row of rows) map[row.key] = row.value;

  return NextResponse.json({ settings: map });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const updates: { key: string; value: string }[] = [];

  for (const [key, def] of Object.entries(DEFAULTS)) {
    if (key in body) {
      const value = String(body[key]);
      updates.push({ key, value });
    }
  }

  for (const { key, value } of updates) {
    await db.setting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
  }

  return NextResponse.json({ success: true, updated: updates.length });
}
