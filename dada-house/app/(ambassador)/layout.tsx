import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { Home, Link2, TrendingUp, Banknote, LogOut, Share2, Users } from "lucide-react";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/ambassador/dashboard", label: "Dashboard", icon: Home },
  { href: "/ambassador/share", label: "Share & Earn", icon: Share2 },
  { href: "/ambassador/network", label: "My Network", icon: Users },
  { href: "/ambassador/links", label: "My Links", icon: Link2 },
  { href: "/ambassador/commissions", label: "Commissions", icon: TrendingUp },
  { href: "/ambassador/payout", label: "Request Payout", icon: Banknote },
];

export default async function AmbassadorLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/auth/login?callbackUrl=/ambassador/dashboard");

  const role = (session.user as { role?: string }).role;
  if (role !== "AMBASSADOR" && role !== "ADMIN" && role !== "SUPER_ADMIN") {
    redirect("/auth/login");
  }

  if (role === "AMBASSADOR") {
    const ambassador = await db.ambassador.findFirst({ where: { userId: session.user.id! } });
    if (!ambassador) redirect("/ambassador/activate");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="bg-white border-b shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-bold text-orange-600 text-lg">DADA HOUSE</span>
            <span className="text-gray-400">|</span>
            <span className="text-sm font-medium text-gray-600">Ambassador Portal</span>
          </div>
          <Link href="/auth/logout" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700">
            <LogOut className="w-4 h-4" /> Sign out
          </Link>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 flex gap-6">
        {/* Sidebar nav */}
        <nav className="w-48 shrink-0 hidden sm:block">
          <ul className="space-y-1">
            {NAV.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-orange-50 hover:text-orange-700 transition-colors"
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Mobile bottom nav */}
        <nav className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t z-20 flex">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex-1 flex flex-col items-center py-2 text-xs text-gray-600 hover:text-orange-600">
              <Icon className="w-5 h-5 mb-0.5" />
              {label}
            </Link>
          ))}
        </nav>

        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
