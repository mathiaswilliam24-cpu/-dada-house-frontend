import { NextRequest, NextResponse } from "next/server";

const PUBLIC_PATHS = [
  "/",
  "/services",
  "/booking",
  "/reviews",
  "/about",
  "/contact",
  "/store",
  "/auth",
  "/api/auth",
  "/api/change-password",
  "/api/webhooks",
  "/api/appointments",
  "/api/reviews",
  "/api/contact",
  "/api/availability",
  "/api/gallery",
  "/api/store/products",
  "/api/ai/chat",
  "/api/twilio",
  "/api/resend/inbound",
  "/print/invoice",
  "/print/contract",
  "/contract",
  "/sign",
  "/material-approval",
  "/completion-cert",
  "/api/sign",
  "/api/material-approval",
  "/api/completion-cert",
  "/sitemap.xml",
  "/robots.txt",
  "/claim",
  "/api/claim",
  "/rewards",
  "/api/rewards",
  "/ambassador/activate",
  "/api/ambassador/activate",
  "/become-an-ambassador",
  "/api/ambassador/apply",
  "/api/ambassador/apply-settings",
  "/ambassador/invite",
];

const PROTECTED_PATHS = [
  "/dashboard",
  "/portal",
  "/pm-portal",
  "/technician",
  "/dispatcher",
  "/admin",
  "/print",
  "/call-center",
  "/calls",
  "/messages",
  "/customers",
  "/ambassador",
];

const SEMI_PROTECTED = ["/store/checkout", "/store/orders"];

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (p) =>
      pathname === p ||
      pathname.startsWith(p + "/") ||
      pathname.startsWith(p + "?")
  );
}

function isProtected(pathname: string): boolean {
  return (
    PROTECTED_PATHS.some((p) => pathname.startsWith(p)) ||
    SEMI_PROTECTED.some((p) => pathname.startsWith(p))
  );
}

/**
 * SITE_LOCKED=1 (Vercel env): the whole public site and the customer pages show only the
 * "licensing in progress" page. Staff areas, staff sign-in and all APIs (phones, texts, AI receptionist,
 * payments webhooks) keep working. Remove the env var (or set 0) and redeploy to reopen the site.
 */
const LOCK_OPEN = ["/api", "/auth", "/admin", "/dispatcher", "/technician", "/pm-portal", "/call-center", "/calls", "/messages", "/customers", "/print", "/licensing-notice", "/become-an-ambassador", "/ambassador/invite", "/ambassador/activate"];
const siteLocked = () => process.env.SITE_LOCKED === "1";

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (siteLocked() && !LOCK_OPEN.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return NextResponse.rewrite(new URL("/licensing-notice", req.url));
  }

  if (isPublic(pathname)) return NextResponse.next();

  const sessionCookie =
    req.cookies.get("authjs.session-token")?.value ||
    req.cookies.get("__Secure-authjs.session-token")?.value;

  if (!sessionCookie && isProtected(pathname)) {
    const loginUrl = new URL("/auth/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|manifest.json|sw.js|workbox-.*)$).*)",
  ],
};
