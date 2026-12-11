export const dynamic = "force-dynamic";
export default function SimulatorPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Profitability Simulator</h1>
        <p className="text-gray-500 text-sm mt-0.5">Model business scenarios to understand their financial impact</p>
      </div>
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 text-sm text-blue-800">
        <strong>Coming in Phase 5.</strong> The simulator will let you answer questions like: What happens if I hire a new technician? What if rent increases by $500? How many jobs per month do I need to break even? Configure your expenses and labor rates first to unlock this module.
      </div>
    </div>
  );
}
