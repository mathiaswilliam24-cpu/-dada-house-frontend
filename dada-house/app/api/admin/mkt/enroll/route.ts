import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { scheduleSequenceEmails } from "@/lib/mkt-engine";

export const dynamic = "force-dynamic";

// Enroll companies in a sequence (from list or manual IDs)
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { sequenceId, listId, companyIds } = await req.json() as {
    sequenceId: string;
    listId?: string;
    companyIds?: string[];
  };

  if (!sequenceId) return NextResponse.json({ error: "sequenceId required" }, { status: 400 });

  const sequence = await db.mktSequence.findUnique({
    where: { id: sequenceId },
    include: { steps: { orderBy: { stepNumber: "asc" } } },
  });
  if (!sequence) return NextResponse.json({ error: "Sequence not found" }, { status: 404 });

  // Gather companies
  let ids: string[] = companyIds ?? [];
  if (listId) {
    const members = await db.mktListMember.findMany({
      where: { listId },
      select: { companyId: true },
    });
    ids = [...new Set([...ids, ...members.map(m => m.companyId)])];
  }

  if (ids.length === 0) return NextResponse.json({ error: "No companies to enroll" }, { status: 400 });

  let enrolled = 0, skipped = 0;

  for (const companyId of ids) {
    // Skip already enrolled/active
    const existing = await db.mktEnrollment.findUnique({
      where: { companyId_sequenceId: { companyId, sequenceId } },
    });
    if (existing && existing.status === "ACTIVE") { skipped++; continue; }

    // Skip if conversion goal already met
    const company = await db.mktCompany.findUnique({ where: { id: companyId } });
    if (!company) { skipped++; continue; }
    if (sequence.conversionGoal === "REGISTER" && company.pmCompanyId) { skipped++; continue; }

    // Check cooldown
    if (existing && existing.stoppedAt) {
      const daysSince = (Date.now() - existing.stoppedAt.getTime()) / 86400000;
      if (daysSince < sequence.restDaysBefore) { skipped++; continue; }
    }

    // Check suppression on primary contact
    const primary = await db.mktContact.findFirst({
      where: { companyId, isPrimary: true },
    });
    if (primary?.suppressedAt) { skipped++; continue; }

    const enrollment = existing
      ? await db.mktEnrollment.update({
          where: { id: existing.id },
          data: { status: "ACTIVE", currentStep: 0, startedAt: new Date(), stoppedAt: null },
        })
      : await db.mktEnrollment.create({
          data: { companyId, sequenceId, status: "ACTIVE" },
        });

    await scheduleSequenceEmails(enrollment.id, companyId, sequence.steps);
    enrolled++;
  }

  return NextResponse.json({ enrolled, skipped });
}
