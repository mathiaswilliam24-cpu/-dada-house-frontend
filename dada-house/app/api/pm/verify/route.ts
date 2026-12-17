import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const email = req.nextUrl.searchParams.get("email");

  if (!token || !email) {
    return NextResponse.redirect(new URL("/property-management/register/verify?error=invalid", req.url));
  }

  const record = await db.verificationToken.findUnique({
    where: { identifier_token: { identifier: email, token } },
  });

  if (!record) {
    return NextResponse.redirect(new URL("/property-management/register/verify?error=invalid", req.url));
  }

  if (record.expires < new Date()) {
    await db.verificationToken.delete({ where: { identifier_token: { identifier: email, token } } });
    return NextResponse.redirect(new URL("/property-management/register/verify?error=expired", req.url));
  }

  // Mark email as verified
  await db.user.update({
    where: { email },
    data: { emailVerified: new Date() },
  });

  await db.verificationToken.delete({ where: { identifier_token: { identifier: email, token } } });

  return NextResponse.redirect(new URL("/property-management/register/verify?success=1&email=" + encodeURIComponent(email), req.url));
}
