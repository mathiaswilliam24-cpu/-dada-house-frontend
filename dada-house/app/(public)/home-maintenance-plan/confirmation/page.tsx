import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle, Calendar, Shield, Phone, Home } from "lucide-react";
import { db } from "@/lib/db";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Welcome — Home Maintenance Plan Confirmed | DADA HOUSE",
};

export default async function HomePlanConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ contract?: string }>;
}) {
  const params = await searchParams;
  if (!params.contract) redirect("/home-maintenance-plan");

  const contract = await db.maintenanceContract.findUnique({
    where: { id: params.contract },
    include: { planType: true },
  }).catch(() => null);

  if (!contract || contract.status === "SENT") {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center px-5">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield size={28} className="text-amber-500" />
          </div>
          <h1 className="text-2xl font-black text-[#0A1628] mb-3">Payment Processing</h1>
          <p className="text-slate-600 mb-6">
            Your payment is being processed. You will receive a confirmation email shortly.
            If you have any questions, please call us.
          </p>
          <a href="tel:+18449280875"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#1B3FA8] text-white font-bold rounded-xl">
            <Phone size={16} />
            (844) 928-0875
          </a>
        </div>
      </div>
    );
  }

  if (contract.status === "CANCELLED") redirect("/home-maintenance-plan");

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="bg-[#0A1628] py-6 px-5 text-center">
        <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle size={32} className="text-white" />
        </div>
        <h1 className="text-3xl font-black text-white mb-2">You&apos;re Enrolled!</h1>
        <p className="text-slate-300">Welcome to the DADA HOUSE Premium Home Maintenance Plan</p>
      </div>

      <div className="max-w-2xl mx-auto px-5 md:px-10 py-10 space-y-5">
        {/* Membership card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-[#F7921A]/10 rounded-xl flex items-center justify-center">
              <Home size={20} className="text-[#F7921A]" />
            </div>
            <div>
              <p className="font-black text-[#0A1628]">Premium Home Maintenance Plan</p>
              <p className="text-xs text-slate-500">Member #{contract.membershipNumber}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              "Exterior House Washing",
              "AC Condenser Coil Cleaning",
              "Gutter Cleaning",
              "Driveway Cleaning",
              "Preventive Exterior Inspection",
            ].map(item => (
              <div key={item} className="flex items-center gap-2 text-sm text-slate-700">
                <CheckCircle size={13} className="text-green-500 shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </div>

        {/* What's next */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="font-black text-[#0A1628] mb-4 flex items-center gap-2">
            <Calendar size={18} className="text-[#F7921A]" />
            What Happens Next
          </h2>
          <ol className="space-y-3">
            {[
              "You'll receive a confirmation email with your membership details.",
              "Our team will contact you within 24–48 business hours to schedule your first visit.",
              "We'll send you a reminder 48 hours before each visit.",
              "After every visit you'll receive a written inspection report.",
            ].map((text, i) => (
              <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
                <span className="w-6 h-6 bg-[#F7921A]/10 text-[#F7921A] rounded-full flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                  {i + 1}
                </span>
                {text}
              </li>
            ))}
          </ol>
        </div>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link href="/" className={cn(buttonVariants(), "flex-1 justify-center")}>
            Back to Home
          </Link>
          <a href="tel:+18449280875"
            className="flex-1 flex items-center justify-center gap-2 px-5 py-3 border-2 border-[#1B3FA8] text-[#1B3FA8] font-bold rounded-xl hover:bg-[#1B3FA8] hover:text-white transition-colors text-sm">
            <Phone size={15} />
            Call Us: (844) 928-0875
          </a>
        </div>
      </div>
    </div>
  );
}
