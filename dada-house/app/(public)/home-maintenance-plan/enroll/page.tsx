import type { Metadata } from "next";
import { Suspense } from "react";
import HomePlanEnrollWizard from "@/components/home-plan/HomePlanEnrollWizard";

export const metadata: Metadata = {
  title: "Enroll — Premium Home Maintenance Plan | DADA HOUSE",
  description:
    "Enroll in the DADA HOUSE Premium Home Maintenance Plan — $389/year. 2 exterior service visits per year. Secure online enrollment in under 3 minutes.",
};

export default function HomePlanEnrollPage() {
  return (
    <Suspense>
      <HomePlanEnrollWizard />
    </Suspense>
  );
}
