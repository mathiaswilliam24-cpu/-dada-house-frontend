import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ambassador = await db.ambassador.findFirst({
    where: {
      OR: [
        { userId: session.user.id },
        { email: session.user.email ?? "" },
      ],
    },
    select: {
      id: true,
      mentorRelationship: {
        select: {
          startedAt: true,
          mentor: { select: { firstName: true, lastName: true, email: true } },
        },
      },
      menteeRelationships: {
        where: { status: "ACTIVE" },
        select: {
          startedAt: true,
          ambassador: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              status: true,
              totalEarned: true,
              commissions: { select: { id: true }, take: 1000 },
            },
          },
        },
      },
    },
  });

  if (!ambassador) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Load settings
  const [mentorEnabledS, mentorShareS] = await Promise.all([
    db.setting.findUnique({ where: { key: "ambassador.mentorEnabled" } }),
    db.setting.findUnique({ where: { key: "ambassador.mentorShare" } }),
  ]);
  const mentorEnabled = mentorEnabledS?.value === "true";
  const mentorShare = parseFloat(mentorShareS?.value ?? "20");

  // Mentor commissions earned by this ambassador
  const mentorCommissions = await db.ambassadorCommission.aggregate({
    where: { ambassadorId: ambassador.id, type: "MENTOR" },
    _sum: { commissionAmount: true },
  });

  const mentees = (ambassador.menteeRelationships ?? []).map((rel: {
    startedAt: Date;
    ambassador: { id: string; firstName: string; lastName: string; status: string; totalEarned: number; commissions: { id: string }[] };
  }) => ({
    id: rel.ambassador.id,
    firstName: rel.ambassador.firstName,
    lastName: rel.ambassador.lastName,
    status: rel.ambassador.status,
    startedAt: rel.startedAt.toISOString(),
    totalEarned: rel.ambassador.totalEarned,
    commissions: rel.ambassador.commissions.length,
  }));

  return NextResponse.json({
    mentor: ambassador.mentorRelationship
      ? {
          firstName: ambassador.mentorRelationship.mentor.firstName,
          lastName: ambassador.mentorRelationship.mentor.lastName,
          email: ambassador.mentorRelationship.mentor.email,
          startedAt: ambassador.mentorRelationship.startedAt.toISOString(),
        }
      : null,
    mentees,
    stats: {
      totalMentees: mentees.length,
      activeMentees: mentees.filter((m: { status: string }) => m.status === "ACTIVE").length,
      totalMentorCommissions: mentorCommissions._sum?.commissionAmount ?? 0,
    },
    mentorEnabled,
    mentorShare,
  });
}
