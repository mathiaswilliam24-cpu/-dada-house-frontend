import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const sequences = await db.mktSequence.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      steps: { orderBy: { stepNumber: "asc" } },
      _count: { select: { enrollments: true } },
    },
  });

  return NextResponse.json({ sequences });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const { name, description, conversionGoal, restDaysBefore, steps } = body as {
    name: string;
    description?: string;
    conversionGoal?: string;
    restDaysBefore?: number;
    steps: Array<{
      stepNumber: number;
      stepType?: string;
      subject: string;
      htmlContent: string;
      smsContent?: string;
      delayDays: number;
      sendHour?: number;
    }>;
  };

  if (!name || !steps?.length) {
    return NextResponse.json({ error: "Name and at least one step are required" }, { status: 400 });
  }

  const sequence = await db.mktSequence.create({
    data: {
      name,
      description,
      conversionGoal: conversionGoal ?? "REGISTER",
      restDaysBefore: restDaysBefore ?? 90,
      isActive: true,
      steps: {
        create: steps.map(s => ({
          stepNumber: s.stepNumber,
          stepType: s.stepType ?? "EMAIL",
          subject: s.subject,
          htmlContent: s.htmlContent,
          smsContent: s.smsContent ?? null,
          delayDays: s.delayDays,
          sendHour: s.sendHour ?? 9,
        })),
      },
    },
    include: { steps: true },
  });

  return NextResponse.json({ sequence }, { status: 201 });
}
