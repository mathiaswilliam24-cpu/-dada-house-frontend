import { NextRequest, NextResponse } from "next/server";
import { processEmailQueue, processSmsQueue } from "@/lib/mkt-engine";

export const dynamic = "force-dynamic";

// Called by Vercel Cron or an external scheduler every hour.
// Header: Authorization: Bearer <CRON_SECRET>
export async function GET(req: NextRequest) {
  const secret = req.headers.get("authorization")?.replace("Bearer ", "");
  if (secret !== process.env.CRON_SECRET && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [emailResult, smsResult] = await Promise.all([processEmailQueue(), processSmsQueue()]);

  return NextResponse.json({
    ok: true,
    email: emailResult,
    sms: smsResult,
    processedAt: new Date().toISOString(),
  });
}
