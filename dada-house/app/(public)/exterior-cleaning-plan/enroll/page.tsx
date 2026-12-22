import { Suspense } from "react";
import type { Metadata } from "next";
import ExteriorCleanWizard from "@/components/exterior-clean/ExteriorCleanWizard";

export const metadata: Metadata = {
  title: "Book One-Time Exterior Cleaning | DADA HOUSE",
  description: "Book your one-time exterior cleaning. Choose your plan, sign your service agreement, and pay securely online.",
};

function WizardLoader() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-[#F7921A] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function ExteriorCleanEnrollPage() {
  return (
    <Suspense fallback={<WizardLoader />}>
      <ExteriorCleanWizard />
    </Suspense>
  );
}
