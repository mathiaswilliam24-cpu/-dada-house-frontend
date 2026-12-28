"use client";
import { useState } from "react";
import type { WizardData } from "../ContractWizard";
import { Search, User, Phone, Mail, MapPin } from "lucide-react";

type Customer = { id: string; firstName: string; lastName: string | null; email?: string | null; phone: string; address?: string | null; city?: string | null; state?: string | null; zipCode?: string | null };
type Props = { data: WizardData; update: (patch: Partial<WizardData>) => void; customers: Customer[] };

export function Step2Customer({ data, update, customers }: Props) {
  const [mode, setMode] = useState<"existing" | "new">(data.customerId ? "existing" : "new");
  const [search, setSearch] = useState("");

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return `${c.firstName} ${c.lastName} ${c.email ?? ""} ${c.phone}`.toLowerCase().includes(q);
  });

  const selectCustomer = (c: Customer) => {
    update({
      customerId: c.id,
      customerFirstName: c.firstName,
      customerLastName: c.lastName ?? "",
      customerEmail: c.email || "",
      customerPhone: c.phone,
      projectAddress: c.address || "",
      projectCity: c.city || "",
      projectState: c.state || "TX",
      projectZip: c.zipCode || "",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Customer Information</h2>
        <p className="text-gray-500 mt-1 text-sm">Select an existing customer or enter new customer details.</p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => setMode("existing")}
          className={`flex-1 py-2.5 rounded-lg font-medium text-sm border transition-all ${mode === "existing" ? "bg-[#1B3FA8] text-white border-[#1B3FA8]" : "bg-white text-gray-600 border-gray-300 hover:border-gray-400"}`}
        >
          Import Existing Customer
        </button>
        <button
          onClick={() => setMode("new")}
          className={`flex-1 py-2.5 rounded-lg font-medium text-sm border transition-all ${mode === "new" ? "bg-[#1B3FA8] text-white border-[#1B3FA8]" : "bg-white text-gray-600 border-gray-300 hover:border-gray-400"}`}
        >
          New Customer
        </button>
      </div>

      {mode === "existing" && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
              placeholder="Search by name, email, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="max-h-64 overflow-y-auto space-y-2">
            {filtered.map((c) => (
              <button
                key={c.id}
                onClick={() => selectCustomer(c)}
                className={`w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-all ${data.customerId === c.id ? "border-[#1B3FA8] bg-blue-50" : "border-gray-200 bg-white hover:border-gray-300"}`}
              >
                <div className="bg-gray-100 rounded-full p-2 mt-0.5"><User className="w-4 h-4 text-gray-500" /></div>
                <div>
                  <div className="font-medium text-gray-900 text-sm">{c.firstName} {c.lastName ?? ""}</div>
                  <div className="text-xs text-gray-500 flex items-center gap-3 mt-0.5">
                    <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{c.email ?? "—"}</span>
                    <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{c.phone}</span>
                  </div>
                  {c.address && <div className="text-xs text-gray-400 mt-0.5 flex items-center gap-1"><MapPin className="w-3 h-3" />{c.address}, {c.city ?? ""}</div>}
                </div>
              </button>
            ))}
            {filtered.length === 0 && <p className="text-sm text-gray-500 text-center py-4">No customers found</p>}
          </div>
        </div>
      )}

      <div className={mode === "existing" && data.customerId ? "block" : mode === "new" ? "block" : "hidden"}>
        <div className="border-t pt-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">{mode === "existing" && data.customerId ? "Selected Customer Details" : "New Customer Details"}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: "First Name *", key: "customerFirstName" as const },
              { label: "Last Name *", key: "customerLastName" as const },
              { label: "Email *", key: "customerEmail" as const },
              { label: "Phone *", key: "customerPhone" as const },
              { label: "Street Address", key: "projectAddress" as const },
              { label: "City", key: "projectCity" as const },
              { label: "State", key: "projectState" as const },
              { label: "ZIP Code", key: "projectZip" as const },
            ].map((f) => (
              <div key={f.key}>
                <label className="block text-xs font-medium text-gray-600 mb-1">{f.label}</label>
                <input
                  value={(data[f.key] as string) || ""}
                  onChange={(e) => update({ [f.key]: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
