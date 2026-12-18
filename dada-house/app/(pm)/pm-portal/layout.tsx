"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard, Building2, CalendarPlus, Clock, Wrench, CheckCircle2,
  Camera, FileText, Receipt, CreditCard, Users, Bell, Settings,
  HelpCircle, LogOut, Menu, X, ChevronRight, Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/pm-portal",             label: "Overview",           icon: LayoutDashboard },
  { href: "/pm-portal/properties",  label: "My Properties",      icon: Building2 },
  { href: "/pm-portal/properties",   label: "Book a Service",      icon: CalendarPlus },
  { href: "/pm-portal/jobs",        label: "My Jobs",             icon: Wrench },
  { href: "/pm-portal/invoices",    label: "Invoices & Receipts", icon: Receipt },
  { href: "/pm-portal/team",        label: "Team Members",        icon: Users },
  { href: "/pm-portal/settings",    label: "Company Settings",    icon: Settings },
  { href: "/pm-portal/support",     label: "Support",             icon: HelpCircle },
];

export default function PMPortalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/pm-portal" ? pathname === href : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 w-64 bg-[#0A1628] flex flex-col transition-transform duration-300",
        open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
          <Link href="/pm-portal" onClick={() => setOpen(false)}>
            <Image src="/pm/brand/logo-officiel.webp" alt="DADA HOUSE" width={130} height={36} className="object-contain" />
          </Link>
          <button onClick={() => setOpen(false)} className="lg:hidden text-white/50 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {/* Book CTA */}
        <div className="px-4 py-4">
          <Link
            href="/pm-portal/properties"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-2 w-full bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black text-sm py-3 rounded-xl transition-colors"
          >
            <Plus size={16} /> BOOK A SERVICE
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-2 overflow-y-auto space-y-0.5">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors",
                isActive(href)
                  ? "bg-[#F97316]/20 text-[#F97316]"
                  : "text-white/60 hover:text-white hover:bg-white/5"
              )}
            >
              <Icon size={17} />
              {label}
              {isActive(href) && <ChevronRight size={13} className="ml-auto" />}
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-white/10">
          <button
            onClick={() => signOut({ callbackUrl: "/property-management" })}
            className="flex items-center gap-2 text-white/40 hover:text-white text-sm font-semibold transition-colors w-full px-3 py-2 rounded-xl hover:bg-white/5"
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Overlay */}
      {open && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Main */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button onClick={() => setOpen(true)} className="lg:hidden text-slate-500 hover:text-slate-800">
            <Menu size={20} />
          </button>
          <div className="flex-1" />
          <Link href="/pm-portal/properties" className="hidden sm:flex items-center gap-1.5 bg-[#F97316] hover:bg-[#ea6a0a] text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors">
            <Plus size={13} /> Book a Service
          </Link>
          <Link href="/pm-portal/notifications" className="relative text-slate-400 hover:text-slate-700">
            <Bell size={18} />
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
