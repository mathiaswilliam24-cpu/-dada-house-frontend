import { db } from "@/lib/db";
import Link from "next/link";
import { Building2, Users, CalendarCheck, Wrench, DollarSign, MapPin, Phone, Bot } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPMOverview() {
  const [companies, bookings, workOrders, recentCalls] = await Promise.all([
    db.pMCompany.count({ where: { isActive: true } }),
    db.pMBooking.count(),
    db.pMWorkOrder.count(),
    db.call.findMany({
      where: { vapiCallId: { not: null } },
      orderBy: { startedAt: "desc" },
      take: 5,
      select: { id: true, fromNumber: true, startedAt: true, durationSeconds: true, aiSummary: true, aiEndedReason: true },
    }),
  ]);

  const stats = [
    { label: "Real Estate Agencies", value: companies, icon: Building2, href: "/admin/pm/agencies" },
    { label: "Total Bookings", value: bookings, icon: CalendarCheck, href: "/admin/pm/bookings" },
    { label: "Work Orders", value: workOrders, icon: Wrench, href: "/admin/pm/work-orders" },
  ];

  const links = [
    { label: "Real Estate Agencies", href: "/admin/pm/agencies", icon: Building2 },
    { label: "Property Portfolio", href: "/admin/pm/properties", icon: Users },
    { label: "Bookings", href: "/admin/pm/bookings", icon: CalendarCheck },
    { label: "Work Orders", href: "/admin/pm/work-orders", icon: Wrench },
    { label: "Payments", href: "/admin/pm/payments", icon: DollarSign },
    { label: "Packages & Pricing", href: "/admin/pm/packages", icon: DollarSign },
    { label: "Service Areas", href: "/admin/pm/service-areas", icon: MapPin },
  ];

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Property Management — Admin</h1>
      <div className="grid grid-cols-3 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.href} href={s.href} className="bg-white border border-gray-200 rounded-xl p-5 hover:border-orange-300 transition-colors">
              <div className="flex items-center gap-3">
                <Icon size={20} className="text-orange-500" />
                <div>
                  <p className="text-2xl font-bold text-gray-800">{s.value}</p>
                  <p className="text-sm text-gray-500">{s.label}</p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {links.map((l) => {
          const Icon = l.icon;
          return (
            <Link key={l.href} href={l.href} className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl p-4 hover:bg-orange-50 hover:border-orange-300 transition-colors text-sm font-medium text-gray-700">
              <Icon size={16} className="text-orange-500" /> {l.label}
            </Link>
          );
        })}
      </div>

      {/* Vapi AI Voice Agent calls */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-2">
          <Bot size={16} className="text-blue-500" />
          <span className="font-bold text-gray-700 text-sm">Recent AI Voice Agent Calls</span>
          <Link href="/calls" className="ml-auto text-xs text-orange-500 font-bold hover:underline">View All</Link>
        </div>
        {recentCalls.length === 0 ? (
          <div className="px-5 py-6 text-sm text-gray-400 text-center">No AI calls recorded yet.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentCalls.map(call => (
              <div key={call.id} className="px-5 py-3 flex items-start gap-3">
                <div className="p-1.5 bg-blue-50 rounded-lg"><Phone size={14} className="text-blue-500" /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-gray-800">{call.fromNumber}</span>
                    <span className="text-xs text-gray-400">{call.startedAt.toLocaleDateString()}</span>
                    {call.durationSeconds && <span className="text-xs text-gray-400">{Math.round(call.durationSeconds / 60)}min</span>}
                  </div>
                  {call.aiSummary && <p className="text-xs text-gray-500 mt-0.5 truncate">{call.aiSummary}</p>}
                  {call.aiEndedReason && <span className="text-[10px] font-bold text-blue-500">{call.aiEndedReason}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
