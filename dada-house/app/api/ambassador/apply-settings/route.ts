import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Public endpoint: return only the commission rate for the landing page. */
export async function GET() {
  const setting = await db.setting.findUnique({ where: { key: "ambassador.defaultCommissionRate" } });
  const rate = parseFloat(setting?.value ?? "5");
  return NextResponse.json({ rate: isNaN(rate) ? 5 : rate });
}
