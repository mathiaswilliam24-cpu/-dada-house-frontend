import Link from "next/link";
import { Building2, CheckCircle2, ChevronRight, Star } from "lucide-react";

const FEATURES = [
  "Before & after photo reports",
  "Real-time booking portal",
  "Dedicated account manager",
  "Stripe-secured invoicing",
];

export default function PMBanner() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#0f1f5c] via-[#1B3FA8] to-[#2a56d4] py-16 px-4">
      {/* Background decorative circles */}
      <div className="pointer-events-none absolute -top-20 -right-20 w-80 h-80 rounded-full bg-white/5" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 w-56 h-56 rounded-full bg-white/5" />

      <div className="relative max-w-5xl mx-auto grid md:grid-cols-2 gap-10 items-center">
        {/* Left — text */}
        <div>
          <div className="inline-flex items-center gap-2 bg-white/10 text-orange-300 text-xs font-black uppercase tracking-widest px-3 py-1.5 rounded-full mb-4">
            <Building2 size={13} /> Property Management
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-white leading-tight mb-3">
            Cleaning Services Built for<br />
            <span className="text-orange-400">Property Managers</span>
          </h2>
          <p className="text-blue-200 text-base mb-6 leading-relaxed">
            Manage dozens of properties with one dedicated portal. Book, track, and pay for cleaning services — all in one place designed for real estate agencies and landlords in North Carolina.
          </p>

          <ul className="space-y-2.5 mb-8">
            {FEATURES.map(f => (
              <li key={f} className="flex items-center gap-2.5 text-sm text-blue-100">
                <CheckCircle2 size={16} className="text-orange-400 shrink-0" />
                {f}
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/property-management/register"
              className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-black px-6 py-3 rounded-xl text-sm transition-colors shadow-lg shadow-orange-500/30"
            >
              Get Started Free <ChevronRight size={16} />
            </Link>
            <Link
              href="/property-management"
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-3 rounded-xl text-sm border border-white/20 transition-colors"
            >
              Learn More
            </Link>
          </div>
        </div>

        {/* Right — card preview */}
        <div className="hidden md:block">
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-6 space-y-4">
            {/* Fake portal preview */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-orange-500 rounded-xl flex items-center justify-center">
                <Building2 size={18} className="text-white" />
              </div>
              <div>
                <p className="text-white font-bold text-sm">PM Portal</p>
                <p className="text-blue-200 text-xs">Sunrise Realty Group</p>
              </div>
              <span className="ml-auto text-xs font-bold bg-green-400/20 text-green-300 px-2 py-0.5 rounded-full">Active</span>
            </div>
            <div className="border-t border-white/10 pt-4 space-y-2.5">
              {[
                { label: "12 Oak Drive", status: "Report Ready", color: "bg-green-400/20 text-green-300" },
                { label: "88 Pine Ave #3B", status: "In Progress", color: "bg-orange-400/20 text-orange-300" },
                { label: "7 Maple Court", status: "Scheduled", color: "bg-blue-400/20 text-blue-300" },
              ].map(p => (
                <div key={p.label} className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2">
                  <span className="text-white text-xs font-medium">{p.label}</span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${p.color}`}>{p.status}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-white/10 pt-3 flex items-center gap-2">
              {[...Array(5)].map((_, i) => <Star key={i} size={12} className="text-orange-400 fill-orange-400" />)}
              <span className="text-blue-200 text-xs ml-1">"Best property cleaning service in NC"</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
