import Link from "next/link";
import { db } from "@/lib/db";
import { Package } from "lucide-react";
export const dynamic = "force-dynamic";

export default async function MaterialsPage() {
  const items = await db.inventoryItem.findMany({ where: { isActive: true }, orderBy: { name: "asc" } });
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Materials & Equipment</h1>
          <p className="text-gray-500 text-sm mt-0.5">Materials catalog used in service cost calculations</p>
        </div>
        <Link href="/dispatcher/inventory" className="flex items-center gap-2 px-4 py-2 bg-[#1B3FA8] text-white rounded-lg text-sm font-medium hover:bg-[#163490] transition-colors">
          <Package size={15} /> Manage Inventory
        </Link>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 text-xs font-medium text-gray-500 uppercase tracking-wide grid grid-cols-4 gap-4">
          <span>Name</span><span>Category</span><span className="text-right">Unit Cost</span><span className="text-right">Unit</span>
        </div>
        {items.length === 0 ? (
          <div className="p-10 text-center text-gray-400 text-sm">No inventory items found. Add items in the Inventory module.</div>
        ) : items.map(i => (
          <div key={i.id} className="px-5 py-3 grid grid-cols-4 gap-4 text-sm border-t border-gray-50 hover:bg-gray-50">
            <span className="font-medium text-gray-900">{i.name}</span>
            <span className="text-gray-500">{i.category ?? "—"}</span>
            <span className="text-right text-gray-700">{i.unitCost != null ? `$${i.unitCost.toFixed(2)}` : "—"}</span>
            <span className="text-right text-gray-500">{i.unit ?? "each"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
