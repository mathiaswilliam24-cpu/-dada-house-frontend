import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

type Result = {
  id: string | null; // Customer.id — null means no Customer record yet, resolve endpoint will create one
  name: string;
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string;
};

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json([]);

  const ql = q.toLowerCase();
  const digits = q.replace(/\D/g, "");

  const results: Result[] = [];
  const seenPhone = new Set<string>();
  const seenEmail = new Set<string>();

  // 1. Search Customer model (the authoritative source for adjustments/wallets/loyalty)
  const customers = await db.customer.findMany({
    where: {
      OR: [
        { firstName: { contains: q, mode: "insensitive" } },
        { lastName: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []),
      ],
    },
    select: { id: true, firstName: true, lastName: true, email: true, phone: true },
    take: 10,
  });

  for (const c of customers) {
    seenPhone.add(c.phone);
    if (c.email) seenEmail.add(c.email.toLowerCase());
    results.push({
      id: c.id,
      name: [c.firstName, c.lastName].filter(Boolean).join(" ") || "(No name)",
      firstName: c.firstName ?? "Client",
      lastName: c.lastName,
      email: c.email,
      phone: c.phone,
    });
  }

  // 2. Search User model (registered CLIENT accounts)
  const users = await db.user.findMany({
    where: {
      role: "CLIENT",
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []),
      ],
    },
    select: { id: true, name: true, email: true, phone: true },
    take: 10,
  });

  for (const u of users) {
    const phone = u.phone ?? "";
    const email = u.email?.toLowerCase() ?? "";
    if ((phone && seenPhone.has(phone)) || (email && seenEmail.has(email))) continue;

    // Check if a Customer record already exists for this user
    const linked = u.email
      ? await db.customer.findFirst({
          where: { email: { equals: u.email, mode: "insensitive" } },
          select: { id: true, firstName: true, lastName: true, phone: true },
        })
      : null;

    if (linked) {
      seenPhone.add(linked.phone);
      results.push({
        id: linked.id,
        name: [linked.firstName, linked.lastName].filter(Boolean).join(" ") || u.name || "(No name)",
        firstName: linked.firstName ?? "Client",
        lastName: linked.lastName,
        email: u.email,
        phone: linked.phone,
      });
    } else {
      if (phone) seenPhone.add(phone);
      if (email) seenEmail.add(email);
      const nameParts = (u.name ?? "").trim().split(/\s+/);
      results.push({
        id: null,
        name: u.name || u.email || "(No name)",
        firstName: nameParts[0] || "Client",
        lastName: nameParts.slice(1).join(" ") || null,
        email: u.email,
        phone: phone,
      });
    }
  }

  // 3. Search Appointment records (guests who never registered)
  const appts = await db.appointment.findMany({
    where: {
      userId: null,
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []),
      ],
    },
    select: { name: true, email: true, phone: true },
    distinct: ["phone"],
    take: 10,
  });

  for (const a of appts) {
    const phone = a.phone ?? "";
    const email = a.email?.toLowerCase() ?? "";
    if ((phone && seenPhone.has(phone)) || (email && seenEmail.has(email))) continue;

    // Check if a Customer record already exists
    const linked = phone
      ? await db.customer.findFirst({
          where: { phone: { endsWith: phone.replace(/\D/g, "").slice(-10) } },
          select: { id: true, firstName: true, lastName: true, phone: true },
        })
      : null;

    if (linked) {
      seenPhone.add(linked.phone);
      results.push({
        id: linked.id,
        name: [linked.firstName, linked.lastName].filter(Boolean).join(" ") || a.name || "(No name)",
        firstName: linked.firstName ?? "Client",
        lastName: linked.lastName,
        email: a.email,
        phone: linked.phone,
      });
    } else {
      if (phone) seenPhone.add(phone);
      if (email) seenEmail.add(email);
      const nameParts = (a.name ?? "").trim().split(/\s+/);
      results.push({
        id: null,
        name: a.name || a.email || "(No name)",
        firstName: nameParts[0] || "Client",
        lastName: nameParts.slice(1).join(" ") || null,
        email: a.email,
        phone: phone,
      });
    }
  }

  return NextResponse.json(results.slice(0, 15));
}
