import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { resend, FROM_EMAIL } from "@/lib/resend";
import { randomBytes } from "crypto";

const schema = z.object({
  // Company
  companyName:   z.string().min(2),
  businessType:  z.enum(["REAL_ESTATE_AGENCY","PROPERTY_MANAGEMENT_COMPANY","INDEPENDENT_PROPERTY_MANAGER","LANDLORD","REAL_ESTATE_INVESTOR"]),
  address:       z.string().min(3),
  city:          z.string().min(2),
  state:         z.string().length(2),
  zipCode:       z.string().min(5),
  phone:         z.string().min(7),
  email:         z.string().email(),
  website:       z.string().optional(),
  propertyCount: z.string().optional(),
  // Admin
  firstName:     z.string().min(1),
  lastName:      z.string().min(1),
  jobTitle:      z.string().min(1),
  adminEmail:    z.string().email(),
  adminPhone:    z.string().min(7),
  password:      z.string().min(8),
  confirmPassword: z.string().min(8),
  termsAccepted: z.boolean().refine((v) => v === true),
  privacyAccepted: z.boolean().refine((v) => v === true),
});

function generateAccountNumber(): string {
  const n = Math.floor(Math.random() * 999999).toString().padStart(6, "0");
  return `DH-PM-NC-${n}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = schema.parse(body);

    if (data.password !== data.confirmPassword) {
      return NextResponse.json({ error: "Passwords do not match." }, { status: 400 });
    }

    // Check existing company email
    const existingCompany = await db.pMCompany.findUnique({ where: { email: data.email } });
    if (existingCompany) {
      return NextResponse.json({ error: "A business account with this company email already exists." }, { status: 409 });
    }

    // Check existing user email
    const existingUser = await db.user.findUnique({
      where: { email: data.adminEmail },
      include: { pmMemberships: { take: 1 } },
    });
    if (existingUser) {
      if (existingUser.pmMemberships.length > 0) {
        return NextResponse.json({ error: "You already have a PM portal account. Please sign in." }, { status: 409 });
      }
      // Existing DADA HOUSE customer — they will be upgraded to PM_OWNER below
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);
    const verificationToken = randomBytes(32).toString("hex");
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

    // Generate unique account number
    let accountNumber = generateAccountNumber();
    let attempts = 0;
    while (attempts < 10) {
      const existing = await db.pMCompany.findUnique({ where: { accountNumber } });
      if (!existing) break;
      accountNumber = generateAccountNumber();
      attempts++;
    }

    // Create/upgrade user + company + membership in a transaction
    await db.$transaction(async (tx) => {
      let user: { id: string };

      if (existingUser) {
        // Upgrade existing account to PM_OWNER
        user = await tx.user.update({
          where: { id: existingUser.id },
          data: {
            name: `${data.firstName} ${data.lastName}`,
            phone: data.adminPhone,
            role: "PM_OWNER",
          },
        });
      } else {
        user = await tx.user.create({
          data: {
            name: `${data.firstName} ${data.lastName}`,
            email: data.adminEmail,
            password: hashedPassword,
            phone: data.adminPhone,
            role: "PM_OWNER",
          },
        });
      }

      // Store email verification token
      await tx.verificationToken.create({
        data: {
          identifier: data.adminEmail,
          token: verificationToken,
          expires: verificationExpires,
        },
      });

      const company = await tx.pMCompany.create({
        data: {
          accountNumber,
          companyName: data.companyName,
          businessType: data.businessType,
          address: data.address,
          city: data.city,
          state: data.state,
          zipCode: data.zipCode,
          phone: data.phone,
          email: data.email,
          website: data.website || null,
          propertyCount: data.propertyCount ? parseInt(data.propertyCount) : null,
        },
      });

      await tx.pMCompanyMember.create({
        data: {
          companyId: company.id,
          userId: user.id,
          jobTitle: data.jobTitle,
          isOwner: true,
        },
      });

      // Audit log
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

    // Send verification email
    const verifyUrl = `${process.env.NEXTAUTH_URL || "https://dada-house.vercel.app"}/api/pm/verify?token=${verificationToken}&email=${encodeURIComponent(data.adminEmail)}`;

    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.adminEmail,
      subject: "Verify your DADA HOUSE Business Account",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;background:#0A1628;color:#fff;border-radius:16px;overflow:hidden;">
          <div style="background:#F97316;padding:24px 32px;">
            <h1 style="margin:0;font-size:22px;font-weight:900;color:#fff;">DADA HOUSE</h1>
            <p style="margin:4px 0 0;font-size:13px;color:rgba(255,255,255,0.8);">Property Management Portal</p>
          </div>
          <div style="padding:32px;">
            <h2 style="font-size:20px;font-weight:900;margin:0 0 12px;">Welcome, ${data.firstName}!</h2>
            <p style="color:rgba(255,255,255,0.7);line-height:1.6;margin:0 0 24px;">
              Your business account for <strong>${data.companyName}</strong> has been created.<br/>
              Please verify your email address to access your Property Management Portal.
            </p>
            <a href="${verifyUrl}" style="display:inline-block;background:#F97316;color:#fff;font-weight:900;font-size:15px;padding:14px 32px;border-radius:12px;text-decoration:none;">
              Verify Email Address →
            </a>
            <p style="color:rgba(255,255,255,0.4);font-size:12px;margin-top:24px;">
              This link expires in 24 hours. If you didn't create this account, ignore this email.
            </p>
            <p style="color:rgba(255,255,255,0.4);font-size:12px;margin-top:4px;">
              Account #: ${accountNumber}
            </p>
          </div>
        </div>
      `,
    });

    return NextResponse.json({ success: true, accountNumber });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid form data.", details: err.issues }, { status: 400 });
    }
    console.error("[PM Register]", err);
    return NextResponse.json({ error: "Registration failed. Please try again." }, { status: 500 });
  }
}
