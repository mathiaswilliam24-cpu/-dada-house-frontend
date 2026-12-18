import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;

  const company = await db.mktCompany.findUnique({
    where: { id },
    include: {
      contacts: true,
      enrollments: {
        include: { sequence: { select: { name: true, conversionGoal: true } } },
        orderBy: { startedAt: "desc" },
      },
      clickEvents: {
        where: { isBot: false },
        include: { trackingLink: { select: { label: true, destinationUrl: true } } },
        orderBy: { clickedAt: "desc" },
        take: 20,
      },
      conversions: {
        include: { campaign: { select: { name: true } } },
        orderBy: { occurredAt: "desc" },
      },
      revenueAttrs: {
        include: { campaign: { select: { name: true } } },
        orderBy: { attributedAt: "desc" },
      },
      websiteEvents: { orderBy: { occurredAt: "desc" }, take: 20 },
      auditLogs: { orderBy: { occurredAt: "desc" }, take: 20 },
      pmCompany: { select: { id: true, companyName: true, accountNumber: true, createdAt: true } },
    },
  });

  if (!company) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Build timeline from all events
  type TimelineEvent = {
    date: Date;
    type: string;
    label: string;
    detail?: string;
    color: string;
  };
  const timeline: TimelineEvent[] = [];

  timeline.push({ date: company.createdAt, type: "IMPORT", label: "Contact Imported", color: "slate" });

  for (const e of company.clickEvents) {
    timeline.push({ date: e.clickedAt, type: "CLICK", label: "Offer Link Clicked", detail: e.trackingLink?.label ?? undefined, color: "orange" });
  }
  for (const e of company.websiteEvents) {
    const labels: Record<string, string> = {
      LANDING: "Landing Page Viewed", PRICING: "Pricing Viewed",
      REGISTER_START: "Registration Started", REGISTER_COMPLETE: "Registration Completed",
      BOOKING_START: "Booking Started", PAYMENT: "Payment Completed",
    };
    timeline.push({ date: e.occurredAt, type: e.page, label: labels[e.page] ?? e.page, color: "blue" });
  }
  for (const e of company.conversions) {
    const labels: Record<string, string> = { REGISTER: "Account Created", BOOK: "First Booking", PAY: "Payment Completed" };
    timeline.push({ date: e.occurredAt, type: "CONVERSION", label: labels[e.conversionType] ?? e.conversionType, detail: e.campaign?.name ?? undefined, color: "green" });
  }
  for (const e of company.revenueAttrs) {
    timeline.push({ date: e.attributedAt, type: "REVENUE", label: `Revenue Attributed — $${e.netRevenue}`, detail: e.campaign?.name ?? undefined, color: "emerald" });
  }
  for (const e of company.auditLogs) {
    if (e.action === "ACQUISITION_STOPPED_ON_REGISTRATION") {
      timeline.push({ date: e.occurredAt, type: "STOP", label: "Acquisition Sequence Stopped", detail: "Company registered", color: "green" });
    }
  }

  timeline.sort((a, b) => b.date.getTime() - a.date.getTime());

  // Fetch email deliveries separately
  const primaryContact = company.contacts.find(c => c.isPrimary) ?? company.contacts[0];
  const deliveries = primaryContact?.email
    ? await db.mktEmailDelivery.findMany({
        where: { recipientEmail: primaryContact.email },
        orderBy: { sentAt: "desc" },
        take: 20,
        include: { campaign: { select: { name: true } } },
      })
    : [];

  for (const d of deliveries) {
    if (d.sentAt) timeline.push({ date: d.sentAt, type: "EMAIL_SENT", label: "Campaign Email Sent", detail: d.campaign?.name ?? d.subject, color: "blue" });
    if (d.deliveredAt) timeline.push({ date: d.deliveredAt, type: "EMAIL_DELIVERED", label: "Email Delivered", detail: d.subject, color: "blue" });
    if (d.openedAt) timeline.push({ date: d.openedAt, type: "EMAIL_OPENED", label: "Email Opened", detail: d.subject, color: "purple" });
  }

  timeline.sort((a, b) => b.date.getTime() - a.date.getTime());

  return NextResponse.json({ company, timeline: timeline.slice(0, 50), deliveries });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  const body = await req.json();

  const updated = await db.mktCompany.update({
    where: { id },
    data: {
      notes: body.notes !== undefined ? body.notes : undefined,
      status: body.status !== undefined ? body.status : undefined,
      tags: body.tags !== undefined ? body.tags : undefined,
    },
  });

  return NextResponse.json({ company: updated });
}
