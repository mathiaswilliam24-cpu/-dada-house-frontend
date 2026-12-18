import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { stopAcquisitionOnRegistration } from "@/lib/mkt-engine";

const schema = z.object({
  businessType: z.enum(["REAL_ESTATE_AGENCY","PROPERTY_MANAGEMENT_COMPANY","INDEPENDENT_PROPERTY_MANAGER","LANDLORD","REAL_ESTATE_INVESTOR"]),
  name:         z.string().min(2),   // company name or full name
  email:        z.string().email(),
  phone:        z.string().min(7),
  password:     z.string().min(8),
});

function generateAccountNumber(): string {
  const n = Math.floor(Math.random() * 999999).toString().padStart(6, "0");
  return `DH-PM-NC-${n}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = schema.parse(body);

    // Check existing PM account
    const existingUser = await db.user.findUnique({
      where: { email: data.email },
      include: { pmMemberships: { take: 1 } },
    });
    if (existingUser?.pmMemberships.length) {
      return NextResponse.json({ error: "ALREADY_EXISTS" }, { status: 409 });
    }

    // Check company name uniqueness
    const existingCompany = await db.pMCompany.findFirst({ where: { companyName: data.name } });
    if (existingCompany) {
      return NextResponse.json({ error: "An account with this name already exists." }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);

    // Generate unique account number
    let accountNumber = generateAccountNumber();
    for (let i = 0; i < 10; i++) {
      const exists = await db.pMCompany.findUnique({ where: { accountNumber } });
      if (!exists) break;
      accountNumber = generateAccountNumber();
    }

    await db.$transaction(async (tx) => {
      let user: { id: string };

      if (existingUser) {
        // Upgrade existing DADA HOUSE account
        user = await tx.user.update({
          where: { id: existingUser.id },
          data: { name: data.name, phone: data.phone, role: "PM_OWNER" },
        });
      } else {
        user = await tx.user.create({
          data: {
            name: data.name,
            email: data.email,
            password: hashedPassword,
            phone: data.phone,
            role: "PM_OWNER",
            emailVerified: new Date(), // skip email verification — keep it simple
          },
        });
      }

      const company = await tx.pMCompany.create({
        data: {
          accountNumber,
          companyName: data.name,
          businessType: data.businessType,
          email: data.email,
          phone: data.phone,
          address: "",
          city: "",
          state: "NC",
          zipCode: "",
        },
      });

      await tx.pMCompanyMember.create({
        data: { companyId: company.id, userId: user.id, isOwner: true, jobTitle: "Owner" },
      });

      await tx.pMAuditLog.create({
        data: {
          companyId: company.id,
          userId: user.id,
          action: "COMPANY_REGISTERED",
          resource: "PMCompany",
          resourceId: company.id,
        },
      });
    });

    // ── Stop all acquisition marketing sequences for this prospect ───────
    // Fire and forget — don't block registration response
    const pmCompany = await db.pMCompany.findUnique({ where: { accountNumber } });
    if (pmCompany) {
      stopAcquisitionOnRegistration(pmCompany.id, data.email).catch(() => {});
    }

    return NextResponse.json({ success: true, accountNumber });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid form data.", details: err.issues }, { status: 400 });
    }
    console.error("[PM Register]", err);
    return NextResponse.json({ error: "Registration failed. Please try again." }, { status: 500 });
  }
}
