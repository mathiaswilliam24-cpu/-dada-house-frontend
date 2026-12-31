import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** GET ?token=xxx — validate invite token, return ambassador name/email */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ error: "Missing token" }, { status: 400 });

  const ambassador = await db.ambassador.findFirst({
    where: { inviteToken: token },
    select: { id: true, firstName: true, lastName: true, email: true, inviteExpiresAt: true, userId: true },
  });

  if (!ambassador) return NextResponse.json({ error: "Invalid or expired link" }, { status: 404 });
  if (ambassador.inviteExpiresAt && new Date() > ambassador.inviteExpiresAt) {
    return NextResponse.json({ error: "Invite link has expired" }, { status: 410 });
  }
  if (ambassador.userId) {
    return NextResponse.json({ error: "Account already activated" }, { status: 409 });
  }

  return NextResponse.json({
    firstName: ambassador.firstName,
    lastName: ambassador.lastName,
    email: ambassador.email,
  });
}

/** POST — { token, password } — create/link user account with AMBASSADOR role */
export async function POST(req: NextRequest) {
  const { token, password } = await req.json();
  if (!token || !password || password.length < 8) {
    return NextResponse.json({ error: "Invalid data — password must be at least 8 characters" }, { status: 400 });
  }

  const ambassador = await db.ambassador.findFirst({
    where: { inviteToken: token },
    select: { id: true, firstName: true, lastName: true, email: true, inviteExpiresAt: true, userId: true },
  });

  if (!ambassador) return NextResponse.json({ error: "Invalid or expired link" }, { status: 404 });
  if (ambassador.inviteExpiresAt && new Date() > ambassador.inviteExpiresAt) {
    return NextResponse.json({ error: "Invite link has expired" }, { status: 410 });
  }
  if (ambassador.userId) {
    return NextResponse.json({ error: "Account already activated — please log in" }, { status: 409 });
  }

  const hashed = await bcrypt.hash(password, 10);
  const name = `${ambassador.firstName} ${ambassador.lastName ?? ""}`.trim();

  // Find existing user by email, or create new one
  let user = await db.user.findUnique({ where: { email: ambassador.email } });
  if (user) {
    // Update existing user to AMBASSADOR role and set password if not set
    user = await db.user.update({
      where: { id: user.id },
      data: { role: "AMBASSADOR", password: user.password ?? hashed },
    });
  } else {
    user = await db.user.create({
      data: { name, email: ambassador.email, password: hashed, role: "AMBASSADOR" },
    });
  }

  // Link ambassador to user and invalidate invite token
  await db.ambassador.update({
    where: { id: ambassador.id },
    data: { userId: user.id, inviteToken: null, inviteExpiresAt: null },
  });

  return NextResponse.json({ success: true, email: ambassador.email });
}
