import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { z } from "zod";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { adjustPoints, pointsToDollars, getOrCreateAccount } from "@/lib/loyalty";

export const dynamic = "force-dynamic";

const last10 = (p: string) => p.replace(/\D/g, "").slice(-10);

const giveSchema = z.object({
  emailOrPhone: z.string().min(3),
  name:         z.string().optional(), // "First Last"
  points:       z.number().int().min(1).max(100000),
  reason:       z.string().min(1),
});

function parseName(raw: string | undefined) {
  if (!raw?.trim()) return { firstName: "Prospect", lastName: null as string | null };
  const parts = raw.trim().split(/\s+/);
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") || null };
}

function displayName(c: { firstName: string; lastName: string | null }) {
  return [c.firstName, c.lastName].filter(Boolean).join(" ");
}

async function findCustomer(raw: string) {
  const isEmail = raw.includes("@");
  if (isEmail) {
    return db.customer.findFirst({
      where: { email: { equals: raw, mode: "insensitive" } },
      select: { id: true, firstName: true, lastName: true, email: true, phone: true },
    });
  }
  const ph = last10(raw);
  if (ph.length < 7) return null;
  return db.customer.findFirst({
    where: { phone: { endsWith: ph } },
    select: { id: true, firstName: true, lastName: true, email: true, phone: true },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const parsed = giveSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const { emailOrPhone, name, points, reason } = parsed.data;

  let customer = await findCustomer(emailOrPhone);
  let isNew = false;

  if (!customer) {
    const isEmail = emailOrPhone.includes("@");
    const { firstName, lastName } = parseName(name);
    customer = await db.customer.create({
      data: {
        firstName,
        lastName,
        email: isEmail ? emailOrPhone : null,
        phone: isEmail ? `+1_prospect_${Date.now()}` : emailOrPhone, // phone is required @unique
      },
      select: { id: true, firstName: true, lastName: true, email: true, phone: true },
    });
    // For email-only prospects, patch phone to null-safe value already set above
    isNew = true;
  }

  await adjustPoints(customer.id, points, reason);
  const account = await getOrCreateAccount(customer.id);

  return NextResponse.json({
    ok: true,
    isNew,
    customer: {
      id: customer.id,
      name: displayName(customer),
      email: customer.email,
      phone: customer.phone,
    },
    newBalance: account.balance,
    dollarValue: pointsToDollars(account.balance),
  });
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const rows = await db.loyaltyTransaction.findMany({
    where: { type: "ADJUSTMENT", points: { gt: 0 } },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      account: {
        select: {
          balance: true,
          customer: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        },
      },
    },
  });

  return NextResponse.json({
    rows: rows.map((r) => ({
      id: r.id,
      points: r.points,
      description: r.description,
      createdAt: r.createdAt,
      customer: {
        id: r.account.customer.id,
        name: displayName(r.account.customer),
        email: r.account.customer.email,
        phone: r.account.customer.phone,
      },
    })),
  });
}
