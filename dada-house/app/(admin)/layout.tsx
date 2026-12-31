import { redirect } from "next/navigation";
import { auth } from "@/auth";
import Link from "next/link";
import Image from "next/image";
import {
  LayoutDashboard, Calendar, Users, Star, Settings, Home, LogOut,
  Images, HardHat, Map, BarChart3, ShoppingBag, FileText, Radio,
  Package, Layers, TrendingUp, MessageCircle, Bell, Shield,
  FolderOpen, ReceiptText, ClipboardList, Monitor, BookOpen, Megaphone,
  PhoneCall, Phone, MessageSquare, Contact, ClipboardCheck, Wrench, Gauge,
  DollarSign, Clock, Calculator, PiggyBank, LineChart, Target, Wallet, Users2, FileBarChart, BarChart2, Archive, Receipt, Building2, Bot,
  FileSignature, FilePlus, PenTool, AlertTriangle, CheckSquare, History, Gavel,
  CreditCard, RefreshCcw, BadgeDollarSign, Hourglass, Gift,
  UserCheck, Link2, Award, TrendingDown, Banknote, Image as ImageIcon, Share2, ClipboardCopy } from "lucide-react";

import { signOut } from "@/auth";
import { StaffPushPrompt } from "@/components/call-center/staff-push-prompt";
import { AdminMobileNav } from "@/components/layout/AdminMobileNav";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ size?: number; className?: string }>; superAdminOnly?: boolean };
type NavGroup = { label: string | null; items: NavItem[] };

// Dispatchers/CSRs/managers land in this same admin-shell layout for shared
// pages (e.g. creating an estimate) — the footer used to hardcode
// "Administrator" for anyone who wasn't SUPER_ADMIN, which looked like the
// account had switched. Show the account's actual role instead.
const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Administrator",
  MANAGER: "Manager",
  CUSTOMER_SERVICE_REP: "Customer Service Rep",
  DISPATCHER: "Dispatcher",
};

const navGroups: NavGroup[] = [
  {
    label: null,
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "OPERATIONS",
    items: [
      { href: "/admin/appointments", label: "Appointments", icon: Calendar },
      { href: "/dispatcher/command", label: "Command Center", icon: Radio },
      { href: "/dispatcher/board", label: "Dispatch Board", icon: Calendar },
      { href: "/dispatcher/maintenance", label: "Maintenance Visits", icon: Calendar },
      { href: "/dispatcher/projects", label: "Install Projects", icon: Layers },
      { href: "/dispatcher/inventory", label: "Inventory", icon: Package },
      { href: "/dispatcher/job-costing", label: "Job Costing", icon: TrendingUp },
      { href: "/admin/hvac-diagnostic", label: "HVAC Diagnostics", icon: Gauge },
      { href: "/dispatcher/customer-messages", label: "Customer Messages", icon: MessageSquare },
      { href: "/admin/map", label: "Live Map", icon: Map },
    ],
  },
  {
    label: "CALL CENTER",
    items: [
      { href: "/call-center", label: "Live Call Center", icon: PhoneCall },
      { href: "/calls", label: "Call History", icon: Phone },
      { href: "/messages", label: "Messages", icon: MessageSquare },
      { href: "/customers", label: "Customer Lookup", icon: Contact },
    ],
  },
  {
    label: "CUSTOMERS",
    items: [
      { href: "/admin/customers", label: "Customers", icon: Users },
      { href: "/admin/users", label: "Users & Roles", icon: Shield, superAdminOnly: true },
    ],
  },
  {
    label: "FIELD",
    items: [
      { href: "/dispatcher/technicians", label: "Technician Profiles", icon: HardHat },
      { href: "/admin/technicians", label: "Team Page (website)", icon: HardHat },
      { href: "/admin/diagnostics", label: "Diagnostic Reviews", icon: ClipboardCheck },
      { href: "/admin/system-startups", label: "System Startup Reviews", icon: Wrench },
      { href: "/admin/invoices", label: "Invoices", icon: ReceiptText },
      { href: "/admin/estimates", label: "Estimates", icon: ClipboardList },
      { href: "/admin/price-book", label: "Price Book", icon: BookOpen },
    ],
  },
  {
    label: "COMMERCE",
    items: [
      { href: "/admin/store", label: "Products", icon: ShoppingBag },
      { href: "/admin/orders", label: "Orders", icon: Package },
      { href: "/admin/service-plans", label: "Service Plans", icon: Layers },
      { href: "/admin/maintenance-plans", label: "HVAC Plans", icon: Layers },
      { href: "/admin/home-plans", label: "Home Plans", icon: Home },
      { href: "/admin/plan-settings",      label: "Plan Settings",       icon: Settings },
      { href: "/admin/promo-codes", label: "Promo Codes", icon: TrendingUp },
      { href: "/admin/service-forms", label: "Service Forms", icon: ClipboardList, superAdminOnly: true },
      { href: "/admin/system-types", label: "System Types", icon: Settings, superAdminOnly: true },
    ],
  },
  {
    label: "CONTRACTS & AGREEMENTS",
    items: [
      { href: "/admin/contracts", label: "Overview", icon: FileSignature },
      { href: "/admin/contracts/new", label: "Create Contract", icon: FilePlus },
      { href: "/admin/contracts/all", label: "All Contracts", icon: FileText },
      { href: "/admin/contracts/pending-signatures", label: "Pending Signatures", icon: PenTool },
      { href: "/admin/contracts/signed", label: "Signed Contracts", icon: CheckSquare },
      { href: "/admin/contracts/change-orders", label: "Change Orders", icon: AlertTriangle },
      { href: "/admin/contracts/material-approvals", label: "Material Approvals", icon: CheckSquare },
      { href: "/admin/contracts/conditions-reports", label: "Conditions Reports", icon: ClipboardCheck },
      { href: "/admin/contracts/completion-certs", label: "Completion Certs", icon: CheckSquare },
      { href: "/admin/contracts/templates", label: "Contract Templates", icon: BookOpen },
      { href: "/admin/contracts/form-builder", label: "Form Builder", icon: Wrench },
      { href: "/admin/contracts/audit", label: "Audit Logs", icon: History },
      { href: "/admin/contracts/settings", label: "Contract Settings", icon: Settings },
    ],
  },
  {
    label: "PROPERTY MANAGEMENT",
    items: [
      { href: "/admin/pm", label: "PM Overview", icon: Building2 },
      { href: "/admin/pm/agencies", label: "Real Estate Agencies", icon: Users },
      { href: "/admin/pm/properties", label: "Property Portfolio", icon: Home },
      { href: "/admin/pm/bookings", label: "Bookings", icon: Calendar },
      { href: "/admin/pm/work-orders", label: "Work Orders", icon: ClipboardList },
      { href: "/admin/pm/payments", label: "Payments", icon: DollarSign },
      { href: "/admin/pm/packages", label: "Packages & Pricing", icon: Package },
      { href: "/admin/pm/service-areas", label: "Service Areas", icon: Map },
    ],
  },
  {
    label: "MARKETING",
    items: [
      { href: "/admin/marketing", label: "Campaigns", icon: Megaphone },
      { href: "/admin/google-ads", label: "Google Ads", icon: TrendingUp },
    ],
  },
  {
    label: "PM MARKETING CENTER",
    items: [
      { href: "/admin/mkt", label: "Marketing Overview", icon: BarChart3 },
      { href: "/admin/mkt/prospects", label: "Prospect Database", icon: Building2 },
      { href: "/admin/mkt/import", label: "Import Contacts", icon: FolderOpen },
      { href: "/admin/mkt/lists", label: "Contact Lists", icon: Layers },
      { href: "/admin/mkt/segments", label: "Audience Segments", icon: Users2 },
      { href: "/admin/mkt/campaigns", label: "Email Campaigns", icon: Megaphone },
      { href: "/admin/mkt/templates", label: "Email Templates", icon: FileText },
      { href: "/admin/mkt/sequences", label: "Automated Sequences", icon: Clock },
      { href: "/admin/mkt/sarah-conversations", label: "Sarah Conversations", icon: Bot },
      { href: "/admin/mkt/callbacks", label: "RDV Réservés", icon: Phone },
      { href: "/admin/mkt/tracking", label: "Link Tracking", icon: TrendingUp },
      { href: "/admin/mkt/leads", label: "Lead Scoring", icon: Gauge },
      { href: "/admin/mkt/conversions", label: "Conversion Tracking", icon: Target },
      { href: "/admin/mkt/agencies", label: "Registered Agencies", icon: Shield },
      { href: "/admin/mkt/revenue", label: "Revenue Attribution", icon: DollarSign },
      { href: "/admin/mkt/suppression", label: "Suppression List", icon: Receipt },
      { href: "/admin/mkt/reports", label: "Marketing Reports", icon: FileBarChart },
      { href: "/admin/mkt/sms/campaigns", label: "SMS Campaigns", icon: MessageSquare },
      { href: "/admin/mkt/sms/templates", label: "SMS Templates", icon: FileText },
      { href: "/admin/mkt/sms/inbox", label: "SMS Inbox", icon: MessageCircle },
      { href: "/admin/mkt/sms/consent", label: "SMS Consent", icon: Shield },
      { href: "/admin/mkt/sms/analytics", label: "SMS Analytics", icon: BarChart2 },
    ],
  },
  {
    label: "AMBASSADOR PROGRAM",
    items: [
      { href: "/admin/ambassador", label: "Overview", icon: Award },
      { href: "/admin/ambassador/applications", label: "Applications", icon: ClipboardList },
      { href: "/admin/ambassador/ambassadors", label: "Ambassadors", icon: UserCheck },
      { href: "/admin/ambassador/campaigns", label: "Reward Campaigns", icon: Megaphone },
      { href: "/admin/ambassador/links", label: "Referral Links", icon: Link2 },
      { href: "/admin/ambassador/attributions", label: "Referred Customers", icon: Users },
      { href: "/admin/ambassador/commissions", label: "Commissions", icon: DollarSign },
      { href: "/admin/ambassador/payouts", label: "Payout Requests", icon: Banknote },
      { href: "/admin/ambassador/materials", label: "Marketing Materials", icon: ImageIcon },
      { href: "/admin/ambassador/settings", label: "Program Settings", icon: Settings },
      { href: "/admin/ambassador/audit", label: "Audit Logs", icon: History },
    ],
  },
  {
    label: "ACCOUNTING & FINANCE",
    items: [
      { href: "/admin/accounting", label: "Financial Dashboard", icon: LineChart },
      { href: "/admin/accounting/daily", label: "Daily Goals", icon: Target },
      { href: "/admin/accounting/payroll", label: "Payroll", icon: Users2 },
      { href: "/admin/accounting/reserves", label: "Reserves", icon: Wallet },
      { href: "/admin/accounting/expenses", label: "Expenses", icon: Receipt },
      { href: "/admin/accounting/reports", label: "Reports", icon: FileBarChart },
      { href: "/admin/accounting/pnl", label: "P&L Statement", icon: BarChart2 },
      { href: "/admin/accounting/year-end", label: "Year-End Reports", icon: Archive },
    ],
  },
  {
    label: "CREDITS & REFUNDS",
    items: [
      { href: "/admin/accounting/credits", label: "Credits Overview", icon: BadgeDollarSign },
      { href: "/admin/accounting/credits/create", label: "Create Adjustment", icon: FilePlus },
      { href: "/admin/accounting/credits/wallets", label: "Customer Wallets", icon: Wallet },
      { href: "/admin/accounting/credits/decisions", label: "Pending Decisions", icon: Hourglass },
      { href: "/admin/accounting/credits/refunds", label: "Refund Requests", icon: RefreshCcw },
      { href: "/admin/accounting/credits/history", label: "Transaction History", icon: History },
      { href: "/admin/accounting/credits/promo-points", label: "Promo Points", icon: Gift },
    ],
  },
  {
    label: "PRICING & PROFITABILITY",
    items: [
      { href: "/admin/pricing/overview",      label: "Pricing Overview",   icon: TrendingUp },
      { href: "/admin/pricing/expenses",      label: "Business Expenses",  icon: DollarSign },
      { href: "/admin/pricing/labor-rates",   label: "Labor Rates",        icon: HardHat },
      { href: "/admin/pricing/billable-hours",label: "Billable Hours",     icon: Clock },
      { href: "/admin/pricing/materials",     label: "Materials",          icon: Package },
      { href: "/admin/pricing/calculator",    label: "Smart Calculator",   icon: Calculator },
      { href: "/admin/pricing/pricebook",     label: "Service Pricebook",  icon: BookOpen },
      { href: "/admin/pricing/bulk-update",   label: "Bulk Price Update",  icon: BarChart3 },
      { href: "/admin/pricing/simulator",     label: "Simulator",          icon: TrendingUp },
      { href: "/admin/pricing/history",       label: "Pricing History",    icon: FileText },
      { href: "/admin/pricing/settings",      label: "Pricing Settings",   icon: Settings },
    ],
  },
  {
    label: "INTELLIGENCE",
    items: [
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/admin/reports", label: "Reports", icon: TrendingUp },
      { href: "/admin/ai-conversations", label: "AI Assistant", icon: MessageCircle },
      { href: "/admin/ai-receptionist", label: "AI Receptionist", icon: MessageCircle },
    ],
  },
  {
    label: "CONTENT",
    items: [
      { href: "/admin/site-content", label: "Site Content", icon: Monitor },
      { href: "/admin/reviews", label: "Reviews", icon: Star },
      { href: "/admin/gallery", label: "Gallery", icon: Images },
      { href: "/admin/media", label: "Media & Docs", icon: FolderOpen },
    ],
  },
  {
    label: "SYSTEM",
    items: [
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
      { href: "/admin/push-notifications", label: "Push Alerts", icon: Bell },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

const allItems = navGroups.flatMap((g) => g.items);

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const FULL_ADMIN_ACCESS_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "CUSTOMER_SERVICE_REP", "DISPATCHER"];
  if (!session?.user || !FULL_ADMIN_ACCESS_ROLES.includes(session.user.role)) redirect("/");

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const visibleNavGroups = navGroups
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.superAdminOnly || isSuperAdmin) }))
    .filter((g) => g.items.length > 0);
  const visibleAllItems = allItems.filter((i) => !i.superAdminOnly || isSuperAdmin);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* ── Sidebar ── */}
      <aside className="w-56 bg-[#0F2A7A] text-white flex flex-col shrink-0 fixed inset-y-0 left-0 z-30 hidden md:flex">
        {/* Logo */}
        <div className="p-4 border-b border-white/10 shrink-0">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/logo dada house.png"
              alt="DADA HOUSE"
              width={110}
              height={38}
              className="h-9 w-auto object-contain"
            />
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-0.5 scrollbar-thin">
          {visibleNavGroups.map((group, gi) => (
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
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <Icon size={16} className="shrink-0" />
                  <span className="truncate">{label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>

        {/* User footer */}
        <div className="p-3 border-t border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 px-2 py-1.5 mb-1">
            <div className="w-7 h-7 rounded-full bg-[#F7921A] flex items-center justify-center shrink-0">
              <span className="text-xs font-bold text-white">
                {(session.user.name?.trim() || session.user.email || "A")[0]?.toUpperCase() ?? "A"}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-white font-medium truncate">
                {session.user.name ?? session.user.email}
              </p>
              <p className="text-[10px] text-orange-400">{ROLE_LABEL[session.user.role] ?? "Administrator"}</p>
            </div>
          </div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button
              type="submit"
              className="flex items-center gap-2 px-2.5 py-2 w-full rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <LogOut size={14} />
              Sign Out
            </button>
          </form>
        </div>
      </aside>

      {/* ── Mobile top bar ── */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-30 bg-[#0F2A7A] text-white px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 bg-[#F7921A] rounded flex items-center justify-center">
            <Home className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-sm">
            <span className="text-white">DADA </span>
            <span className="text-[#F7921A]">ADMIN</span>
          </span>
        </Link>
        <AdminMobileNav
          userName={session.user.name ?? session.user.email ?? ""}
          roleLabel={ROLE_LABEL[session.user.role] ?? "Administrator"}
          avatarLetter={(session.user.name?.trim() || session.user.email || "A")[0]?.toUpperCase() ?? "A"}
          isSuperAdmin={session.user.role === "SUPER_ADMIN"}
          signOutAction={async () => { "use server"; await signOut({ redirectTo: "/" }); }}
        />
      </header>

      {/* ── Main content ── */}
      <main className="flex-1 md:ml-56 min-w-0 min-h-screen">
        <div className="pt-14 md:pt-0">
          <div className="p-4 sm:p-6 lg:p-8">{children}</div>
        </div>
      </main>
      <StaffPushPrompt />
    </div>
  );
}
