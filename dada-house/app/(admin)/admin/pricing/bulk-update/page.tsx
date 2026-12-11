export const dynamic = "force-dynamic";
export default function BulkUpdatePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Bulk Price Update</h1>
        <p className="text-gray-500 text-sm mt-0.5">Recalculate and update prices for multiple services at once</p>
      </div>
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 text-sm text-amber-800">
        <strong>Coming in Phase 5.</strong> Once you have configured Business Expenses, Labor Rates, and cost data for your services in the Pricebook, the Bulk Update tool will let you recalculate all recommended prices in one click and preview changes before applying them.
      </div>
    </div>
  );
}
