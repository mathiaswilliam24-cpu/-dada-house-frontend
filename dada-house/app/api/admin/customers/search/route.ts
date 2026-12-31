import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

type Result = {
  id: string | null;
  name: string;
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string;
  address: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
};

function isPhoneAsName(s: string | null | undefined): boolean {
  return !!s && /^\+?\d[\d\s\-().]{6,}$/.test(s.trim());
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json([]);

  const digits = q.replace(/\D/g, "");

  const results: Result[] = [];
  const seenPhone = new Set<string>();
  const seenEmail = new Set<string>();
  const seenCustomerId = new Set<string>();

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
    select: { id: true, firstName: true, lastName: true, email: true, phone: true, address: true, city: true, state: true, zipCode: true },
    take: 10,
  });

  for (const c of customers) {
    seenCustomerId.add(c.id);
    seenPhone.add(c.phone);
    if (c.email) seenEmail.add(c.email.toLowerCase());
    const fn = isPhoneAsName(c.firstName) ? "" : (c.firstName ?? "");
    const ln = c.lastName ?? "";
    results.push({
      id: c.id,
      name: [fn, ln].filter(Boolean).join(" ") || "",
      firstName: fn,
      lastName: ln || null,
      email: c.email,
      phone: c.phone,
      address: c.address ?? null,
      city: c.city ?? null,
      state: c.state ?? null,
      zipCode: c.zipCode ?? null,
    });
  }

  // Enrich Customer records that have no name — look up the linked User and persist the fix
  const noNameResults = results.filter((r) => r.id && !r.firstName && !r.lastName);
  if (noNameResults.length > 0) {
    const emails = noNameResults.map((r) => r.email).filter(Boolean) as string[];
    const phones = noNameResults.map((r) => r.phone).filter(Boolean);
    const noNameEmails = noNameResults.map((r) => r.email).filter(Boolean) as string[];
    const noNamePhones = noNameResults.map((r) => r.phone.replace(/\D/g, "").slice(-10)).filter(Boolean);
    const enrichUsers = noNameEmails.length > 0 || noNamePhones.length > 0
      ? await db.user.findMany({
          where: {
            OR: [
              ...(noNameEmails.length ? [{ email: { in: noNameEmails } }] : []),
              // Match by last-10-digits so "+15165519832" matches "5165519832"
              ...noNamePhones.map((p) => ({ phone: { endsWith: p } })),
            ],
          },
          select: { email: true, phone: true, name: true },
        })
      : [];
    // Also check Appointment records as a fallback name source
    const enrichAppts = noNamePhones.length > 0
      ? await db.appointment.findMany({
          where: {
            OR: noNamePhones.map((p) => ({ phone: { endsWith: p } })),
            name: { not: "" },
          },
          select: { phone: true, name: true },
          distinct: ["phone"],
          take: 20,
        })
      : [];
    const byEmail = new Map(enrichUsers.map((u) => [u.email?.toLowerCase() ?? "", u.name]));
    const byPhone = new Map([
      ...enrichAppts.map((a) => [(a.phone ?? "").replace(/\D/g, "").slice(-10), a.name] as [string, string | null]),
      ...enrichUsers.map((u) => [(u.phone ?? "").replace(/\D/g, "").slice(-10), u.name] as [string, string | null]),
    ]);

    for (const r of noNameResults) {
      const phone10 = r.phone.replace(/\D/g, "").slice(-10);
      const userName =
        (r.email && byEmail.get(r.email.toLowerCase())) ||
        (phone10 && byPhone.get(phone10)) ||
        null;
      if (userName) {
        const parts = userName.trim().split(/\s+/);
        r.firstName = parts[0] ?? "";
        r.lastName = parts.slice(1).join(" ") || null;
        r.name = userName;
        // Persist the fix so future searches don't need enrichment
        if (r.id) {
          db.customer.update({
            where: { id: r.id },
            data: { firstName: r.firstName, lastName: r.lastName },
          }).catch(() => null);
        }
      }
    }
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

    // Check if a Customer record already exists — try email first, then phone as fallback
    let linked = u.email
      ? await db.customer.findFirst({
          where: { email: { equals: u.email, mode: "insensitive" } },
          select: { id: true, firstName: true, lastName: true, phone: true, email: true, address: true, city: true, state: true, zipCode: true },
        })
      : null;
    if (!linked && phone) {
      linked = await db.customer.findFirst({
        where: { phone: { endsWith: phone.replace(/\D/g, "").slice(-10) } },
        select: { id: true, firstName: true, lastName: true, phone: true, email: true, address: true, city: true, state: true, zipCode: true },
      });
    }

    if (linked) {
      // Already added from Customer model — skip to avoid duplicate
      if (seenCustomerId.has(linked.id) || seenPhone.has(linked.phone)) continue;
      seenCustomerId.add(linked.id);
      seenPhone.add(linked.phone);
      if (linked.email) seenEmail.add(linked.email.toLowerCase());
      const nameParts = (u.name ?? "").trim().split(/\s+/);
      const needsNameFix = !linked.firstName || isPhoneAsName(linked.firstName);
      const firstName = needsNameFix ? (nameParts[0] || "") : linked.firstName;
      const lastName = needsNameFix ? (nameParts.slice(1).join(" ") || null) : linked.lastName;
      const displayName = [firstName, lastName].filter(Boolean).join(" ") || u.email || linked.phone;
      // Persist the name fix if Customer has no name or has a phone stored as name
      if (needsNameFix && u.name) {
        db.customer.update({
          where: { id: linked.id },
          data: { firstName: nameParts[0] || undefined, lastName: nameParts.slice(1).join(" ") || undefined },
        }).catch(() => null);
      }
      results.push({
        id: linked.id,
        name: displayName,
        firstName,
        lastName,
        email: linked.email ?? u.email,
        phone: linked.phone,
        address: linked.address ?? null,
        city: linked.city ?? null,
        state: linked.state ?? null,
        zipCode: linked.zipCode ?? null,
      });
    } else {
      if (phone) seenPhone.add(phone);
      if (email) seenEmail.add(email);
      const nameParts = (u.name ?? "").trim().split(/\s+/);
      results.push({
        id: null,
        name: u.name ?? "",
        firstName: nameParts[0] ?? "",
        lastName: nameParts.slice(1).join(" ") || null,
        email: u.email,
        phone: phone,
        address: null,
        city: null,
        state: null,
        zipCode: null,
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
          select: { id: true, firstName: true, lastName: true, phone: true, email: true, address: true, city: true, state: true, zipCode: true },
        })
      : null;

    if (linked) {
      if (seenCustomerId.has(linked.id) || seenPhone.has(linked.phone)) continue;
      seenCustomerId.add(linked.id);
      seenPhone.add(linked.phone);
      if (linked.email) seenEmail.add(linked.email.toLowerCase());
      const displayName = [linked.firstName, linked.lastName].filter(Boolean).join(" ") || a.name || "";
      results.push({
        id: linked.id,
        name: displayName,
        firstName: linked.firstName ?? (a.name?.split(/\s+/)[0] ?? ""),
        lastName: linked.lastName ?? (a.name?.split(/\s+/).slice(1).join(" ") || null),
        email: linked.email ?? a.email,
        phone: linked.phone,
        address: linked.address ?? null,
        city: linked.city ?? null,
        state: linked.state ?? null,
        zipCode: linked.zipCode ?? null,
      });
    } else {
      if (phone) seenPhone.add(phone);
      if (email) seenEmail.add(email);
      const nameParts = (a.name ?? "").trim().split(/\s+/);
      results.push({
        id: null,
        name: a.name ?? "",
        firstName: nameParts[0] ?? "",
        lastName: nameParts.slice(1).join(" ") || null,
        email: a.email,
        phone: phone,
        address: null,
        city: null,
        state: null,
        zipCode: null,
      });
    }
  }

  return NextResponse.json(results.slice(0, 15));
}
