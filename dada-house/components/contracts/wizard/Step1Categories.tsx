"use client";
import { useState } from "react";
import { CONTRACT_CATEGORIES } from "@/lib/contracts/constants";
import type { WizardData } from "../ContractWizard";
import { Search, Check } from "lucide-react";

type Props = { data: WizardData; update: (patch: Partial<WizardData>) => void };

export function Step1Categories({ data, update }: Props) {
  const [search, setSearch] = useState("");
  const filtered = CONTRACT_CATEGORIES.filter((c) =>
    c.label.toLowerCase().includes(search.toLowerCase())
  );

  const toggle = (slug: string) => {
    const has = data.categories.includes(slug);
    update({ categories: has ? data.categories.filter((s) => s !== slug) : [...data.categories, slug] });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Select Contract Type</h2>
        <p className="text-gray-500 mt-1 text-sm">Select one or more service categories. Each category loads its own specialized form.</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
          placeholder="Search service types..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {data.categories.length > 0 && (
        <div className="p-3 bg-blue-50 rounded-lg flex flex-wrap gap-2">
          <span className="text-sm text-blue-700 font-medium mr-2">Selected:</span>
          {data.categories.map((slug) => {
            const cat = CONTRACT_CATEGORIES.find((c) => c.slug === slug);
            return (
              <span key={slug} className="inline-flex items-center gap-1 bg-[#1B3FA8] text-white text-xs px-2.5 py-1 rounded-full">
                {cat?.icon} {cat?.label}
                <button onClick={() => toggle(slug)} className="ml-1 hover:text-orange-300">×</button>
              </span>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((cat) => {
          const selected = data.categories.includes(cat.slug);
          return (
            <button
              key={cat.slug}
              onClick={() => toggle(cat.slug)}
              className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${selected ? "border-[#1B3FA8] bg-blue-50" : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"}`}
            >
              <span className="text-2xl">{cat.icon}</span>
              <span className="flex-1 font-medium text-gray-800 text-sm">{cat.label}</span>
              {selected && (
                <span className="bg-[#1B3FA8] text-white rounded-full p-0.5">
                  <Check className="w-3 h-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {data.categories.length === 0 && (
        <p className="text-sm text-red-500 text-center">Please select at least one service type to continue.</p>
      )}
    </div>
  );
}
