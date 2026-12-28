import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { CONTRACT_STATUS_LABELS, CONTRACT_STATUS_COLORS } from "@/lib/contracts/constants";
import { FilePen, Send, CheckCircle, XCircle, FileText, Clock, ArrowLeft, Sparkles, Printer } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ContractDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/auth/login");

  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER", "CUSTOMER_SERVICE_REP"];
  if (!ADMIN_ROLES.includes(session.user.role)) redirect("/admin");

  const { id } = await params;

  const contract = await db.smartContract.findUnique({
    where: { id },
    include: {
      lineItems: { orderBy: { sortOrder: "asc" } },
      materials: true,
      signers: true,
      changeOrders: { orderBy: { createdAt: "desc" } },
      materialApprovals: { include: { items: { select: { id: true } } }, orderBy: { createdAt: "desc" } },
      conditionsReports: { include: { items: { select: { id: true, severity: true } } }, orderBy: { createdAt: "desc" } },
      completionCert: { include: { punchListItems: { select: { id: true, status: true } } } },
      auditEvents: { orderBy: { createdAt: "desc" }, take: 20 },
      documents: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });

  if (!contract) notFound();

  const statusLabel = CONTRACT_STATUS_LABELS[contract.status] ?? contract.status;
  const statusColor = CONTRACT_STATUS_COLORS[contract.status] ?? "bg-gray-100 text-gray-700";

  const fmt = (n: number | null | undefined) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n ?? 0);

  const infoRow = (label: string, value: string | null | undefined) =>
    value ? (
      <div key={label}>
        <dt className="text-xs text-gray-500">{label}</dt>
        <dd className="text-sm font-medium text-gray-800 mt-0.5">{value}</dd>
      </div>
    ) : null;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Link href="/admin/contracts/all" className="hover:text-[#1B3FA8] flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> All Contracts
            </Link>
            <span>/</span>
            <span className="font-mono">{contract.contractNumber}</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{contract.projectName || contract.contractNumber}</h1>
          <div className="flex items-center gap-3 mt-2">
            <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${statusColor}`}>{statusLabel}</span>
            <span className="text-sm text-gray-500">{contract.customerName}</span>
            {contract.projectAddress && <span className="text-sm text-gray-400">{contract.projectAddress}</span>}
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          {contract.status === "DRAFT" && (
            <Link href={`/admin/contracts/${id}/edit`} className={buttonVariants({ variant: "outline" })}>
              <FilePen className="w-4 h-4 mr-1.5" /> Edit
            </Link>
          )}
          {!["SIGNED", "COMPLETED", "VOIDED", "DECLINED", "EXPIRED", "ARCHIVED"].includes(contract.status) && (
            <form action={`/api/admin/contracts/${id}/generate`} method="POST">
              <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors">
                <Sparkles className="w-4 h-4" /> {contract.contractText ? "Regenerate with AI" : "Generate with AI"}
              </button>
            </form>
          )}
          {contract.contractText && (
            <Link
              href={`/print/smart-contract/${id}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              <Printer className="w-4 h-4" /> View / Print
            </Link>
          )}
          {["DRAFT", "AI_GENERATED", "UNDER_REVIEW", "APPROVED"].includes(contract.status) && (
            <Link href={`/admin/contracts/${id}/send`} className={buttonVariants({ variant: "default" })}>
              <Send className="w-4 h-4 mr-1.5" /> Send for Signature
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contract details */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-base font-semibold text-gray-800 mb-4">Contract Details</h2>
            <dl className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {infoRow("Contract Number", contract.contractNumber)}
              {infoRow("Status", statusLabel)}
              {infoRow("Customer", contract.customerName)}
              {infoRow("Project Name", contract.projectName)}
              {infoRow("Project Address", contract.projectAddress)}
              {infoRow("Property Type", contract.propertyType)}
              {infoRow("Service Types", contract.categories?.join(", "))}
              {infoRow("Start Date", contract.estimatedStart ? new Date(contract.estimatedStart).toLocaleDateString() : null)}
              {infoRow("Completion Date", contract.estimatedEnd ? new Date(contract.estimatedEnd).toLocaleDateString() : null)}
            </dl>
          </div>

          {/* Contract text */}
          {contract.contractText && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="text-base font-semibold text-gray-800 mb-4">Contract Text</h2>
              <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap font-mono text-xs bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
                {contract.contractText}
              </div>
            </div>
          )}

          {!contract.contractText && (
            <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 p-8 text-center">
              <Sparkles className="w-10 h-10 text-purple-400 mx-auto mb-3" />
              <h3 className="font-semibold text-gray-700">Contract Text Not Yet Generated</h3>
              <p className="text-sm text-gray-500 mt-1 mb-4">Use AI to generate a professionally written contract from your specifications.</p>
              <form action={`/api/admin/contracts/${id}/generate`} method="POST">
                <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors">
                  <Sparkles className="w-4 h-4" /> Generate Contract with AI
                </button>
              </form>
            </div>
          )}

          {/* Line Items */}
          {contract.lineItems.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100">
                <h2 className="text-base font-semibold text-gray-800">Line Items</h2>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">Description</th>
                    <th className="text-right px-4 py-2 text-xs font-medium text-gray-500">Qty</th>
                    <th className="text-right px-4 py-2 text-xs font-medium text-gray-500">Unit Price</th>
                    <th className="text-right px-4 py-2 text-xs font-medium text-gray-500">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {contract.lineItems.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-2.5">{item.description}</td>
                      <td className="px-4 py-2.5 text-right text-gray-600">{item.quantity} {item.unit}</td>
                      <td className="px-4 py-2.5 text-right text-gray-600">{fmt(Number(item.unitPrice))}</td>
                      <td className="px-4 py-2.5 text-right font-medium">{fmt(Number(item.total))}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50 border-t border-gray-200">
                  <tr>
                    <td colSpan={3} className="px-4 py-2.5 text-right text-sm font-semibold text-gray-700">Subtotal</td>
                    <td className="px-4 py-2.5 text-right font-semibold">{fmt(Number(contract.subtotal))}</td>
                  </tr>
                  {Number(contract.taxAmount) > 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-2.5 text-right text-sm text-gray-600">Tax ({Number(contract.taxRate)}%)</td>
                      <td className="px-4 py-2.5 text-right">{fmt(Number(contract.taxAmount))}</td>
                    </tr>
                  )}
                  <tr>
                    <td colSpan={3} className="px-4 py-2.5 text-right font-bold text-[#0A1628]">Total</td>
                    <td className="px-4 py-2.5 text-right font-bold text-[#F97316] text-base">{fmt(Number(contract.total))}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {/* Change Orders */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-gray-800">Change Orders ({contract.changeOrders.length})</h2>
              {!["VOIDED","DECLINED","EXPIRED","SIGNED","COMPLETED","ARCHIVED"].includes(contract.status) && (
                <Link
                  href={`/admin/contracts/${contract.id}/change-orders/new`}
                  className="text-xs font-medium text-white bg-[#1B3FA8] hover:bg-[#1535A0] px-3 py-1.5 rounded-lg transition-colors"
                >
                  + New Change Order
                </Link>
              )}
            </div>
            {contract.changeOrders.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">No change orders yet.</p>
            ) : (
              <div className="space-y-2">
                {contract.changeOrders.map((co) => (
                  <Link
                    key={co.id}
                    href={`/admin/contracts/change-orders/${co.id}`}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-blue-50 transition-colors"
                  >
                    <div>
                      <span className="font-mono text-xs text-[#1B3FA8]">{co.changeOrderNumber}</span>
                      <span className="ml-2 text-sm text-gray-700 line-clamp-1">{co.reason}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-medium text-gray-900">{fmt(Number(co.totalAmount))}</span>
                      <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">{co.status}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
          {/* Material Approvals */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-gray-800">Material Approvals ({contract.materialApprovals?.length ?? 0})</h2>
              <Link
                href={`/admin/contracts/${contract.id}/material-approvals/new`}
                className="text-xs font-medium text-white bg-green-600 hover:bg-green-700 px-3 py-1.5 rounded-lg transition-colors"
              >
                + New Approval
              </Link>
            </div>
            {(contract.materialApprovals?.length ?? 0) === 0 ? (
              <p className="text-sm text-gray-400 py-2 text-center">No material approvals yet.</p>
            ) : (
              <div className="space-y-2">
                {contract.materialApprovals?.map((ma) => (
                  <div key={ma.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg text-sm">
                    <div>
                      <span className="text-gray-700">{ma.items?.length ?? 0} item{(ma.items?.length ?? 0) !== 1 ? "s" : ""}</span>
                      <span className="ml-2 text-xs text-gray-400">{new Date(ma.createdAt).toLocaleDateString()}</span>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      ma.status === "FULLY_APPROVED"    ? "bg-green-100 text-green-700" :
                      ma.status === "PARTIALLY_APPROVED" ? "bg-yellow-100 text-yellow-700" :
                      ma.status === "SENT" || ma.status === "VIEWED" ? "bg-blue-100 text-blue-700" :
                      "bg-gray-100 text-gray-600"
                    }`}>{ma.status.replace(/_/g, " ")}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Existing Conditions Reports */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-gray-800">Conditions Reports ({contract.conditionsReports?.length ?? 0})</h2>
              <Link
                href={`/admin/contracts/${contract.id}/conditions-reports/new`}
                className="text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg transition-colors"
              >
                + New Report
              </Link>
            </div>
            {(contract.conditionsReports?.length ?? 0) === 0 ? (
              <p className="text-sm text-gray-400 py-2 text-center">No conditions reports yet. Document pre-existing damage before work begins.</p>
            ) : (
              <div className="space-y-2">
                {contract.conditionsReports?.map((r) => {
                  const severeCount = r.items.filter((i) => i.severity === "SEVERE").length;
                  return (
                    <div key={r.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg text-sm">
                      <div>
                        <span className="text-gray-700">{r.items.length} condition{r.items.length !== 1 ? "s" : ""}</span>
                        {severeCount > 0 && <span className="ml-2 text-xs text-red-600">{severeCount} severe</span>}
                        <span className="ml-2 text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString()}</span>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        r.status === "SIGNED" ? "bg-green-100 text-green-700" :
                        r.status === "SENT" || r.status === "VIEWED" ? "bg-blue-100 text-blue-700" :
                        "bg-gray-100 text-gray-600"
                      }`}>{r.status}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Completion Certificate */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-gray-800">Completion Certificate</h2>
              {!contract.completionCert && (
                <Link
                  href={`/admin/contracts/${contract.id}/completion-certs/new`}
                  className="text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded-lg transition-colors"
                >
                  + Create Certificate
                </Link>
              )}
            </div>
            {!contract.completionCert ? (
              <p className="text-sm text-gray-400 py-2 text-center">No completion certificate yet. Create one when the job is done.</p>
            ) : (
              <div className="space-y-2">
                {(() => {
                  const cert = contract.completionCert;
                  const openItems = cert.punchListItems.filter((p) => p.status === "OPEN").length;
                  return (
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg text-sm">
                      <div>
                        {cert.finalContractAmount && <span className="font-semibold text-gray-800">{fmt(cert.finalContractAmount)}</span>}
                        {openItems > 0 && <span className="ml-2 text-xs text-orange-600">{openItems} punch item{openItems !== 1 ? "s" : ""} open</span>}
                        <span className="ml-2 text-xs text-gray-400">{new Date(cert.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          cert.status === "CUSTOMER_ACCEPTED" || cert.status === "COMPLETED" ? "bg-green-100 text-green-700" :
                          cert.status === "CUSTOMER_DISPUTED" ? "bg-red-100 text-red-700" :
                          cert.status === "PENDING_CUSTOMER" ? "bg-blue-100 text-blue-700" :
                          "bg-gray-100 text-gray-600"
                        }`}>{cert.status.replace(/_/g, " ")}</span>
                        {cert.reportToken && (
                          <Link href={`/completion-cert/${cert.reportToken}`} target="_blank" className="text-xs text-[#1B3FA8] hover:underline">Customer View</Link>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Financial summary */}
          <div className="bg-[#0A1628] text-white rounded-xl p-5">
            <h3 className="font-semibold mb-4">Financial Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm"><span className="text-gray-400">Labor</span><span>{fmt(Number(contract.laborCost))}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-400">Materials</span><span>{fmt(Number(contract.materialCost))}</span></div>
              {Number(contract.equipmentCost) > 0 && <div className="flex justify-between text-sm"><span className="text-gray-400">Equipment</span><span>{fmt(Number(contract.equipmentCost))}</span></div>}
              {Number(contract.discount) > 0 && <div className="flex justify-between text-sm text-green-400"><span>Discount</span><span>-{fmt(Number(contract.discount))}</span></div>}
              <div className="border-t border-gray-700 pt-3 flex justify-between font-bold">
                <span>Contract Total</span>
                <span className="text-[#F97316] text-lg">{fmt(Number(contract.total))}</span>
              </div>
            </div>
          </div>

          {/* Signers */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-800 mb-3">Signers</h3>
            {contract.signers.length === 0 ? (
              <p className="text-sm text-gray-400">No signers configured yet.</p>
            ) : (
              <div className="space-y-3">
                {contract.signers.map((s) => (
                  <div key={s.id} className="flex items-center gap-2">
                    {s.signedAt ? (
                      <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 text-orange-400 flex-shrink-0" />
                    )}
                    <div>
                      <div className="text-sm font-medium text-gray-800">{s.name}</div>
                      <div className="text-xs text-gray-500">{s.role} · {s.email}</div>
                      {s.signedAt && <div className="text-xs text-green-600">Signed {new Date(s.signedAt).toLocaleDateString()}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Audit Log */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-800">Audit Log</h3>
              <Link href={`/admin/contracts/audit?contractId=${id}`} className="text-xs text-[#1B3FA8] hover:underline">View All</Link>
            </div>
            {contract.auditEvents.length === 0 ? (
              <p className="text-sm text-gray-400">No audit events yet.</p>
            ) : (
              <div className="space-y-2.5">
                {contract.auditEvents.slice(0, 8).map((e) => (
                  <div key={e.id} className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#1B3FA8] mt-1.5 flex-shrink-0" />
                    <div>
                      <div className="text-xs text-gray-700">{e.eventType.replace(/_/g, " ")}</div>
                      <div className="text-xs text-gray-400">{new Date(e.createdAt).toLocaleString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick actions */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-800 mb-3">Actions</h3>
            <div className="space-y-2">
              <Link href={`/admin/contracts/${id}/change-orders/new`} className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg border border-gray-200 transition-colors">
                <FileText className="w-4 h-4 text-orange-500" /> Create Change Order
              </Link>
              <Link href={`/admin/contracts/${id}/conditions-reports/new`} className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg border border-gray-200 transition-colors">
                <FileText className="w-4 h-4 text-blue-500" /> Existing Conditions Report
              </Link>
              <Link href={`/admin/contracts/${id}/completion-certs/new`} className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg border border-gray-200 transition-colors">
                <CheckCircle className="w-4 h-4 text-green-500" /> Completion Certificate
              </Link>
              {["DRAFT", "AI_GENERATED"].includes(contract.status) && (
                <form action={`/api/admin/contracts/${id}`} method="POST">
                  <input type="hidden" name="_method" value="PATCH" />
                  <input type="hidden" name="status" value="VOIDED" />
                  <button type="submit" className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition-colors">
                    <XCircle className="w-4 h-4" /> Void Contract
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
