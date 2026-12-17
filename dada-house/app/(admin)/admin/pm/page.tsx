import { db } from "@/lib/db";
import Link from "next/link";
import { Building2, Users, CalendarCheck, Wrench, DollarSign, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPMOverview() {
  const [companies, bookings, workOrders] = await Promise.all([
    db.pMCompany.count({ where: { isActive: true } }),
    db.pMBooking.count(),
    db.pMWorkOrder.count(),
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
    </div>
  );
}
