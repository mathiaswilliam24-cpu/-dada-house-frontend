"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, LogOut, Home } from "lucide-react";
import {
  LayoutDashboard, Calendar, Users, Star, Settings,
  Images, HardHat, Map, BarChart3, ShoppingBag, FileText, Radio,
  Package, Layers, TrendingUp, MessageCircle, Bell, Shield,
  FolderOpen, ReceiptText, ClipboardList, Monitor, BookOpen, Megaphone,
  PhoneCall, Phone, MessageSquare, Contact, ClipboardCheck, Wrench, Gauge,
  DollarSign, Clock, Calculator, PiggyBank, LineChart, Target, Wallet,
  Users2, FileBarChart, BarChart2, Archive, Receipt, Building2, Bot,
  FileSignature, FilePlus, PenTool, AlertTriangle, CheckSquare, History,
} from "lucide-react";

const NAV_GROUPS = [
  {
    label: null,
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "OPERATIONS",
    items: [
      { href: "/admin/appointments",          label: "Appointments",         icon: Calendar },
      { href: "/dispatcher/command",           label: "Command Center",       icon: Radio },
      { href: "/dispatcher/board",             label: "Dispatch Board",       icon: Calendar },
      { href: "/dispatcher/maintenance",       label: "Maintenance Visits",   icon: Calendar },
      { href: "/dispatcher/projects",          label: "Install Projects",     icon: Layers },
      { href: "/dispatcher/inventory",         label: "Inventory",            icon: Package },
      { href: "/dispatcher/job-costing",       label: "Job Costing",          icon: TrendingUp },
      { href: "/admin/hvac-diagnostic",        label: "HVAC Diagnostics",     icon: Gauge },
      { href: "/dispatcher/customer-messages", label: "Customer Messages",    icon: MessageSquare },
      { href: "/admin/map",                    label: "Live Map",             icon: Map },
    ],
  },
  {
    label: "CALL CENTER",
    items: [
      { href: "/call-center", label: "Live Call Center",  icon: PhoneCall },
      { href: "/calls",       label: "Call History",      icon: Phone },
      { href: "/messages",    label: "Messages",          icon: MessageSquare },
      { href: "/customers",   label: "Customer Lookup",   icon: Contact },
    ],
  },
  {
    label: "CUSTOMERS",
    items: [
      { href: "/admin/customers", label: "Customers",    icon: Users },
      { href: "/admin/users",     label: "Users & Roles", icon: Shield, superAdminOnly: true },
    ],
  },
  {
    label: "FIELD",
    items: [
      { href: "/dispatcher/technicians",   label: "Technician Profiles",    icon: HardHat },
      { href: "/admin/technicians",        label: "Team Page (website)",    icon: HardHat },
      { href: "/admin/diagnostics",        label: "Diagnostic Reviews",     icon: ClipboardCheck },
      { href: "/admin/system-startups",    label: "System Startup Reviews", icon: Wrench },
      { href: "/admin/invoices",           label: "Invoices",               icon: ReceiptText },
      { href: "/admin/estimates",          label: "Estimates",              icon: ClipboardList },
      { href: "/admin/price-book",         label: "Price Book",             icon: BookOpen },
    ],
  },
  {
    label: "COMMERCE",
    items: [
      { href: "/admin/store",           label: "Products",       icon: ShoppingBag },
      { href: "/admin/orders",          label: "Orders",         icon: Package },
      { href: "/admin/service-plans",   label: "Service Plans",  icon: Layers },
      { href: "/admin/maintenance-plans",label: "HVAC Plans",   icon: Layers },
      { href: "/admin/home-plans",      label: "Home Plans",     icon: Home },
      { href: "/admin/plan-settings",   label: "Plan Settings",  icon: Settings },
      { href: "/admin/promo-codes",     label: "Promo Codes",    icon: TrendingUp },
      { href: "/admin/service-forms",   label: "Service Forms",  icon: ClipboardList, superAdminOnly: true },
      { href: "/admin/system-types",    label: "System Types",   icon: Settings, superAdminOnly: true },
    ],
  },
  {
    label: "CONTRACTS & AGREEMENTS",
    items: [
      { href: "/admin/contracts",                    label: "Overview",             icon: FileSignature },
      { href: "/admin/contracts/new",                label: "Create Contract",      icon: FilePlus },
      { href: "/admin/contracts/all",                label: "All Contracts",        icon: FileText },
      { href: "/admin/contracts/pending-signatures", label: "Pending Signatures",   icon: PenTool },
      { href: "/admin/contracts/signed",             label: "Signed Contracts",     icon: CheckSquare },
      { href: "/admin/contracts/change-orders",      label: "Change Orders",        icon: AlertTriangle },
      { href: "/admin/contracts/material-approvals", label: "Material Approvals",   icon: CheckSquare },
      { href: "/admin/contracts/conditions-reports", label: "Conditions Reports",   icon: ClipboardCheck },
      { href: "/admin/contracts/completion-certs",   label: "Completion Certs",     icon: CheckSquare },
      { href: "/admin/contracts/templates",          label: "Contract Templates",   icon: BookOpen },
      { href: "/admin/contracts/form-builder",       label: "Form Builder",         icon: Wrench },
      { href: "/admin/contracts/audit",              label: "Audit Logs",           icon: History },
      { href: "/admin/contracts/settings",           label: "Contract Settings",    icon: Settings },
    ],
  },
  {
    label: "PROPERTY MANAGEMENT",
    items: [
      { href: "/admin/pm",               label: "PM Overview",          icon: Building2 },
      { href: "/admin/pm/agencies",      label: "Real Estate Agencies", icon: Users },
      { href: "/admin/pm/properties",    label: "Property Portfolio",   icon: Home },
      { href: "/admin/pm/bookings",      label: "Bookings",             icon: Calendar },
      { href: "/admin/pm/work-orders",   label: "Work Orders",          icon: ClipboardList },
      { href: "/admin/pm/payments",      label: "Payments",             icon: DollarSign },
      { href: "/admin/pm/packages",      label: "Packages & Pricing",   icon: Package },
      { href: "/admin/pm/service-areas", label: "Service Areas",        icon: Map },
    ],
  },
  {
    label: "MARKETING",
    items: [
      { href: "/admin/marketing",   label: "Campaigns",   icon: Megaphone },
      { href: "/admin/google-ads",  label: "Google Ads",  icon: TrendingUp },
    ],
  },
  {
    label: "PM MARKETING CENTER",
    items: [
      { href: "/admin/mkt",                   label: "Marketing Overview",     icon: BarChart3 },
      { href: "/admin/mkt/prospects",          label: "Prospect Database",      icon: Building2 },
      { href: "/admin/mkt/import",             label: "Import Contacts",        icon: FolderOpen },
      { href: "/admin/mkt/lists",              label: "Contact Lists",          icon: Layers },
      { href: "/admin/mkt/segments",           label: "Audience Segments",      icon: Users2 },
      { href: "/admin/mkt/campaigns",          label: "Email Campaigns",        icon: Megaphone },
      { href: "/admin/mkt/templates",          label: "Email Templates",        icon: FileText },
      { href: "/admin/mkt/sequences",          label: "Automated Sequences",    icon: Clock },
      { href: "/admin/mkt/sarah-conversations",label: "Sarah Conversations",    icon: Bot },
      { href: "/admin/mkt/callbacks",          label: "RDV Réservés",           icon: Phone },
      { href: "/admin/mkt/tracking",           label: "Link Tracking",          icon: TrendingUp },
      { href: "/admin/mkt/leads",              label: "Lead Scoring",           icon: Gauge },
      { href: "/admin/mkt/conversions",        label: "Conversion Tracking",    icon: Target },
      { href: "/admin/mkt/agencies",           label: "Registered Agencies",    icon: Shield },
      { href: "/admin/mkt/revenue",            label: "Revenue Attribution",    icon: DollarSign },
      { href: "/admin/mkt/suppression",        label: "Suppression List",       icon: Receipt },
      { href: "/admin/mkt/reports",            label: "Marketing Reports",      icon: FileBarChart },
      { href: "/admin/mkt/sms/campaigns",      label: "SMS Campaigns",          icon: MessageSquare },
      { href: "/admin/mkt/sms/templates",      label: "SMS Templates",          icon: FileText },
      { href: "/admin/mkt/sms/inbox",          label: "SMS Inbox",              icon: MessageCircle },
      { href: "/admin/mkt/sms/consent",        label: "SMS Consent",            icon: Shield },
      { href: "/admin/mkt/sms/analytics",      label: "SMS Analytics",          icon: BarChart2 },
    ],
  },
  {
    label: "ACCOUNTING & FINANCE",
    items: [
      { href: "/admin/accounting",          label: "Financial Dashboard", icon: LineChart },
      { href: "/admin/accounting/daily",    label: "Daily Goals",         icon: Target },
      { href: "/admin/accounting/payroll",  label: "Payroll",             icon: Users2 },
      { href: "/admin/accounting/reserves", label: "Reserves",            icon: Wallet },
      { href: "/admin/accounting/expenses", label: "Expenses",            icon: Receipt },
      { href: "/admin/accounting/reports",  label: "Reports",             icon: FileBarChart },
      { href: "/admin/accounting/pnl",      label: "P&L Statement",       icon: BarChart2 },
      { href: "/admin/accounting/year-end", label: "Year-End Reports",    icon: Archive },
    ],
  },
  {
    label: "PRICING & PROFITABILITY",
    items: [
      { href: "/admin/pricing/overview",       label: "Pricing Overview",   icon: TrendingUp },
      { href: "/admin/pricing/expenses",       label: "Business Expenses",  icon: DollarSign },
      { href: "/admin/pricing/labor-rates",    label: "Labor Rates",        icon: HardHat },
      { href: "/admin/pricing/billable-hours", label: "Billable Hours",     icon: Clock },
      { href: "/admin/pricing/materials",      label: "Materials",          icon: Package },
      { href: "/admin/pricing/calculator",     label: "Smart Calculator",   icon: Calculator },
      { href: "/admin/pricing/pricebook",      label: "Service Pricebook",  icon: BookOpen },
      { href: "/admin/pricing/bulk-update",    label: "Bulk Price Update",  icon: BarChart3 },
      { href: "/admin/pricing/simulator",      label: "Simulator",          icon: TrendingUp },
      { href: "/admin/pricing/history",        label: "Pricing History",    icon: FileText },
      { href: "/admin/pricing/settings",       label: "Pricing Settings",   icon: Settings },
    ],
  },
  {
    label: "INTELLIGENCE",
    items: [
      { href: "/admin/analytics",         label: "Analytics",     icon: BarChart3 },
      { href: "/admin/reports",           label: "Reports",       icon: TrendingUp },
      { href: "/admin/ai-conversations",  label: "AI Assistant",  icon: MessageCircle },
      { href: "/admin/ai-receptionist",   label: "AI Receptionist", icon: MessageCircle },
    ],
  },
  {
    label: "CONTENT",
    items: [
      { href: "/admin/site-content", label: "Site Content", icon: Monitor },
      { href: "/admin/reviews",      label: "Reviews",      icon: Star },
      { href: "/admin/gallery",      label: "Gallery",      icon: Images },
      { href: "/admin/media",        label: "Media & Docs", icon: FolderOpen },
    ],
  },
  {
    label: "SYSTEM",
    items: [
      { href: "/admin/notifications",       label: "Notifications", icon: Bell },
      { href: "/admin/push-notifications",  label: "Push Alerts",   icon: Bell },
      { href: "/admin/settings",            label: "Settings",      icon: Settings },
    ],
  },
];

export function AdminMobileNav({
  userName,
  roleLabel,
  avatarLetter,
  isSuperAdmin,
  signOutAction,
}: {
  userName: string;
  roleLabel: string;
  avatarLetter: string;
  isSuperAdmin: boolean;
  signOutAction: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  const visibleGroups = NAV_GROUPS
    .map((g) => ({ ...g, items: g.items.filter((i) => !("superAdminOnly" in i && i.superAdminOnly) || isSuperAdmin) }))
    .filter((g) => g.items.length > 0);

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

      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0F2A7A] text-white flex flex-col transition-transform duration-300 ease-in-out ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="p-4 border-b border-white/10 flex items-center justify-between shrink-0">
          <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
            <div className="w-7 h-7 bg-[#F7921A] rounded flex items-center justify-center">
              <Home className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-sm">
              <span className="text-white">DADA </span>
              <span className="text-[#F7921A]">ADMIN</span>
            </span>
          </Link>
          <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors" aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-0.5">
          {visibleGroups.map((group, gi) => (
            <div key={gi} className={gi > 0 ? "pt-3" : ""}>
              {group.label && (
                <p className="px-2 pb-1.5 text-[10px] font-bold tracking-widest text-white/30 uppercase">
                  {group.label}
                </p>
              )}
              {group.items.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <Icon size={16} className="shrink-0" />
                  <span className="truncate">{label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 px-2 py-1.5 mb-1">
            <div className="w-7 h-7 rounded-full bg-[#F7921A] flex items-center justify-center shrink-0">
              <span className="text-xs font-bold text-white">{avatarLetter}</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-white font-medium truncate">{userName}</p>
              <p className="text-[10px] text-orange-400">{roleLabel}</p>
            </div>
          </div>
          <form action={signOutAction}>
            <button type="submit" className="flex items-center gap-2 px-2.5 py-2 w-full rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/10 transition-colors">
              <LogOut size={14} />Sign Out
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
