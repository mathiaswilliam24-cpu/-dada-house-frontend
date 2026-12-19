"use client";
import Link from "next/link";
import { Phone, Calendar } from "lucide-react";

export default function StickyCallBar({ serviceName }: { serviceName?: string }) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-white border-t border-slate-200 shadow-[0_-4px_24px_rgba(0,0,0,0.12)]">
      <div className="flex gap-0">
        <a
          href="tel:+18449280875"
          className="flex-1 flex items-center justify-center gap-2 py-4 bg-[#F97316] text-white font-black text-sm"
        >
          <Phone size={18} />
          Call Now — Free Estimate
        </a>
        <Link
          href="/booking"
          className="flex items-center justify-center gap-2 px-5 py-4 bg-[#0A1628] text-white font-bold text-sm border-l border-[#1B3FA8]"
        >
          <Calendar size={16} />
          Book
        </Link>
      </div>
    </div>
  );
}
