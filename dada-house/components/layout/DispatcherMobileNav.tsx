"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Menu, X, LogOut, Gauge, CalendarRange, LayoutDashboard, PlusCircle,
  Users, Map, CalendarCheck, FolderKanban, AlertTriangle, PhoneCall,
  Phone, MessageSquare, Contact, HardHat, Boxes, Calculator,
  MessageSquareText, Settings2,
} from "lucide-react";
import { AgentStatusControl } from "@/components/call-center/agent-status-control";

const NAV_ITEMS = [
  { href: "/dispatcher/command",          label: "Command Center",      icon: Gauge },
  { href: "/dispatcher/board",            label: "Dispatch Board",      icon: CalendarRange },
  { href: "/dispatcher",                  label: "Requests",            icon: LayoutDashboard },
  { href: "/dispatcher/appointments/new", label: "New Job",             icon: PlusCircle, highlight: true },
  { href: "/dispatcher/assign",           label: "Assign Jobs",         icon: Users },
  { href: "/dispatcher/map",              label: "Live Map",            icon: Map },
  { href: "/dispatcher/maintenance",      label: "Maintenance Visits",  icon: CalendarCheck },
  { href: "/dispatcher/projects",         label: "Install Projects",    icon: FolderKanban },
  { href: "/dispatcher/emergency",        label: "Emergency",           icon: AlertTriangle },
  { href: "/call-center",                 label: "Live Call Center",    icon: PhoneCall },
  { href: "/calls",                       label: "Call History",        icon: Phone },
  { href: "/messages",                    label: "Messages",            icon: MessageSquare },
  { href: "/customers",                   label: "Customers",           icon: Contact },
  { href: "/dispatcher/technicians",      label: "Technicians",         icon: HardHat },
  { href: "/dispatcher/inventory",        label: "Inventory",           icon: Boxes },
  { href: "/dispatcher/job-costing",      label: "Job Costing",         icon: Calculator },
  { href: "/dispatcher/customer-messages",label: "Customer Messages",   icon: MessageSquareText },
  { href: "/dispatcher/settings",         label: "Dispatch Settings",   icon: Settings2 },
];

export function DispatcherMobileNav({
  userName,
  signOutAction,
}: {
  userName: string;
  signOutAction: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
        aria-label="Open menu"
      >
        <Menu size={22} />
      </button>

      {open && (
        <div className="fixed inset-0 z-40 bg-black/60" onClick={() => setOpen(false)} />
      )}

      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0D1D5E] text-white flex flex-col transition-transform duration-300 ease-in-out ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="p-4 border-b border-white/10 flex items-center justify-between shrink-0">
          <Image src="/logo dada house.png" alt="DADA HOUSE" width={100} height={36} className="h-8 w-auto" />
          <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors" aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {NAV_ITEMS.map(({ href, label, icon: Icon, highlight }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${highlight ? "bg-[#F7921A] text-white font-bold hover:bg-[#E07F10]" : "text-gray-300 hover:text-white hover:bg-white/10"}`}
            >
              <Icon size={18} className="shrink-0" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2 shrink-0">
          <AgentStatusControl />
          <p className="text-xs text-gray-400 px-3 py-1 truncate">{userName}</p>
          <form action={signOutAction}>
            <button type="submit" className="flex items-center gap-2.5 px-3 py-2.5 w-full rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/10 transition-colors">
              <LogOut size={16} />Sign Out
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
