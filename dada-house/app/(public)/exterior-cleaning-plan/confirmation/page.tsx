import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle, Calendar, Phone, Home } from "lucide-react";
import { db } from "@/lib/db";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Booking Confirmed — Exterior Cleaning | DADA HOUSE",
};

export default async function ExteriorCleanConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ appt?: string }>;
}) {
  const params = await searchParams;
  if (!params.appt) redirect("/exterior-cleaning-plan");

  const appointment = await db.appointment.findUnique({
    where: { id: params.appt },
  }).catch(() => null);

  if (!appointment || appointment.status === "PENDING") {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center px-5">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Calendar size={28} className="text-amber-500" />
          </div>
          <h1 className="text-2xl font-black text-[#0A1628] mb-3">Payment Processing…</h1>
          <p className="text-slate-500 mb-6">Your booking is pending payment confirmation. You will receive a confirmation email once your payment is verified.</p>
          <a href="tel:+18449280875" className="inline-flex items-center gap-2 text-[#1B3FA8] font-semibold">
            <Phone size={16} /> (844) 928-0875
          </a>
        </div>
      </div>
    );
  }

  const name = appointment.name.split(" ")[0] ?? appointment.name;
  const tierMatch = appointment.subservice?.match(/^(Standard|Medium|Large)/);
  const tierLabel = tierMatch ? tierMatch[1] : "One-Time";
  const price = appointment.totalAmount ? `$${appointment.totalAmount}` : "";

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Header */}
      <div className="bg-[#0A1628] py-5 px-5">
        <div className="max-w-2xl mx-auto text-center">
          <span className="text-white font-black text-xl">DADA HOUSE</span>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 py-12">
        {/* Success banner */}
        <div className="text-center mb-10">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle size={40} className="text-green-500" />
          </div>
          <h1 className="text-3xl font-black text-[#0A1628] mb-2">Booking Confirmed!</h1>
          <p className="text-slate-500 text-lg">Thank you, {name}. Your exterior cleaning visit is booked.</p>
        </div>

        {/* Summary card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-7 mb-6 space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <p className="font-black text-[#0A1628]">One-Time Exterior Cleaning</p>
              <p className="text-slate-500 text-sm">{tierLabel} tier · 1 visit</p>
            </div>
            {price && <span className="text-2xl font-black text-[#F7921A]">{price}</span>}
          </div>

          <div className="space-y-2">
            {[
              "Exterior House Washing (siding & façade)",
              "AC Condenser Coil Cleaning",
              "Gutter Cleaning",
              "Driveway Pressure Washing",
              "Preventive Exterior Inspection + Report",
            ].map(s => (
              <div key={s} className="flex items-center gap-2 text-slate-700 text-sm">
                <CheckCircle size={13} className="text-green-500 shrink-0" />
                {s}
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Service Address</p>
            <p className="text-sm font-semibold text-slate-800">{appointment.address}, {appointment.city}</p>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Booking Reference</p>
            <p className="text-sm font-mono font-bold text-[#1B3FA8]">#{appointment.appointmentNumber}</p>
          </div>
        </div>

        {/* Next steps */}
        <div className="bg-[#0A1628] rounded-2xl p-6 mb-6 text-white">
          <h2 className="font-black mb-4 text-base">What Happens Next</h2>
          <div className="space-y-3">
            {[
              { n: "1", text: "You will receive a confirmation email with your signed service agreement." },
              { n: "2", text: "Our team will contact you within 24–48h to schedule your visit date and time." },
              { n: "3", text: "Your technician will arrive on the agreed date and complete all 5 services." },
              { n: "4", text: "Before & after photos are provided. Report any concern within 48h for a free revisit." },
            ].map(s => (
              <div key={s.n} className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#F7921A] text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">{s.n}</span>
                <p className="text-slate-300 text-sm">{s.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "flex items-center gap-2 justify-center")}>
            <Home size={16} /> Back to Home
          </Link>
          <a href="tel:+18449280875"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm bg-[#0A1628] text-white hover:bg-[#0D2550] transition-colors">
            <Phone size={16} /> (844) 928-0875
          </a>
        </div>
      </div>
    </div>
  );
}
