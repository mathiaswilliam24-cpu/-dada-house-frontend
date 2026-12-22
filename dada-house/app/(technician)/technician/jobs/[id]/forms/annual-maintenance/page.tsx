import { AnnualMaintenanceForm } from "@/components/technician/annual-maintenance-form";

export const dynamic = "force-dynamic";

export default async function AnnualMaintenancePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="px-4 py-4">
      <AnnualMaintenanceForm jobId={id} />
    </div>
  );
}
