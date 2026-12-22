"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { DrivewayCleaningForm } from "@/components/technician/driveway-cleaning-form";

export default function DrivewayCleaningFormPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="space-y-4 pb-4">
      <div>
        <Link href={`/technician/jobs/${id}/forms`} className="text-sm text-gray-500">← Forms</Link>
        <h1 className="text-xl font-bold text-gray-900 mt-1">Driveway Pressure Wash Inspection</h1>
        <p className="text-xs text-gray-400">Complete all sections · Photos required · Sign & send report</p>
      </div>
      <DrivewayCleaningForm jobId={id} />
    </div>
  );
}
