import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const { rows, listName, listId: existingListId } = body as {
    rows: Array<{
      companyName?: string;
      contactName?: string;
      email?: string;
      phone?: string;
      city?: string;
      state?: string;
      zipCode?: string;
      website?: string;
      source?: string;
      notes?: string;
    }>;
    listName?: string;
    listId?: string;
  };

  if (!rows || rows.length === 0) {
    return NextResponse.json({ error: "No rows provided" }, { status: 400 });
  }

  // Create or find list
  let listId = existingListId;
  if (!listId && listName) {
    const list = await db.mktList.create({ data: { name: listName } });
    listId = list.id;
  }

  // Load suppression list
  const suppressions = await db.mktSuppression.findMany({ select: { email: true } });
  const suppressedEmails = new Set(suppressions.map(s => s.email.toLowerCase()));

  const log = {
    totalRows: rows.length,
    imported: 0,
    updated: 0,
    duplicates: 0,
    invalidEmails: 0,
    missingEmails: 0,
    suppressed: 0,
    errors: 0,
  };

  for (const row of rows) {
    try {
      // Normalize
      const rawEmail = (row.email ?? "").trim().toLowerCase();
      const phone = normalizePhone(row.phone);
      const city = (row.city ?? "").trim();
      const state = (row.state ?? "NC").trim().toUpperCase();

      // Company name fallback: contact name → email domain → skip
      let name = (row.companyName ?? "").trim();
      if (!name && row.contactName) name = row.contactName.trim();
      if (!name && rawEmail) {
        const domain = rawEmail.split("@")[1] ?? "";
        name = domain.split(".")[0] ?? "";
        // Capitalize first letter
        name = name.charAt(0).toUpperCase() + name.slice(1);
      }
      if (!name) { log.errors++; continue; }

      // Email validation
      let emailStatus: "UNKNOWN" | "VALID" | "INVALID" = "UNKNOWN";
      if (!rawEmail) {
        log.missingEmails++;
        emailStatus = "UNKNOWN";
      } else if (!isValidEmail(rawEmail)) {
        log.invalidEmails++;
        emailStatus = "INVALID";
      } else if (suppressedEmails.has(rawEmail)) {
        log.suppressed++;
        continue; // skip suppressed
      } else {
        emailStatus = "VALID";
      }

      // Find or create company
      const existing = await db.mktCompany.findFirst({
        where: { name: { equals: name, mode: "insensitive" }, city: city || undefined },
      });

      let company;
      if (existing) {
        company = existing;
        log.duplicates++;
      } else {
        company = await db.mktCompany.create({
          data: {
            name,
            city,
            state,
            zipCode: row.zipCode?.trim(),
            website: row.website?.trim(),
            source: row.source?.trim() || "IMPORT",
            notes: row.notes?.trim(),
            status: "NEW_PROSPECT",
          },
        });
        log.imported++;
      }

      // Create contact if email provided
      if (rawEmail && emailStatus !== "INVALID") {
        const existingWithEmail = await db.mktContact.findFirst({
          where: { companyId: company.id, email: rawEmail },
        });
        if (!existingWithEmail) {
          const nameParts = (row.contactName ?? "").trim().split(" ");
          // If there's a primary contact without an email, update it in place
          const primaryNoEmail = await db.mktContact.findFirst({
            where: { companyId: company.id, isPrimary: true, email: null },
          });
          if (primaryNoEmail) {
            await db.mktContact.update({
              where: { id: primaryNoEmail.id },
              data: {
                email: rawEmail, phone: phone ?? primaryNoEmail.phone,
                firstName: nameParts[0] || primaryNoEmail.firstName,
                lastName: nameParts.slice(1).join(" ") || primaryNoEmail.lastName,
                emailStatus,
              },
            });
          } else {
            await db.mktContact.create({
              data: {
                companyId: company.id,
                firstName: nameParts[0] || null,
                lastName: nameParts.slice(1).join(" ") || null,
                email: rawEmail,
                phone,
                emailStatus,
                importSource: "IMPORT",
                isPrimary: true,
              },
            });
          }
        }
      } else if (!rawEmail) {
        // Contact without email — still record if name given
        const hasContact = await db.mktContact.count({ where: { companyId: company.id } });
        if (hasContact === 0 && row.contactName) {
          const nameParts = (row.contactName ?? "").trim().split(" ");
          await db.mktContact.create({
            data: {
              companyId: company.id,
              firstName: nameParts[0] || null,
              lastName: nameParts.slice(1).join(" ") || null,
              phone,
              emailStatus: "UNKNOWN",
              importSource: "IMPORT",
              isPrimary: true,
            },
          });
        }
      }

      // Add to list
      if (listId) {
        await db.mktListMember.upsert({
          where: { listId_companyId: { listId, companyId: company.id } },
          update: {},
          create: { listId, companyId: company.id },
        });
      }
    } catch {
      log.errors++;
    }
  }

  // Record import log
  await db.mktImportLog.create({
    data: {
      totalRows: log.totalRows,
      imported: log.imported,
      updated: log.updated,
      duplicates: log.duplicates,
      invalidEmails: log.invalidEmails,
      missingEmails: log.missingEmails,
      suppressed: log.suppressed,
      errors: log.errors,
      listId: listId ?? null,
      status: "DONE",
      completedAt: new Date(),
    },
  });

  return NextResponse.json({ log, listId });
}

function isValidEmail(e: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
}

function normalizePhone(raw?: string): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits[0] === "1") return `+${digits}`;
  return raw.trim() || null;
}
