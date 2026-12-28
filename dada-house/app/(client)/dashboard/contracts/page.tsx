import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { FileText, CheckCircle, Clock, AlertCircle, Package, Award, PenLine, ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

const CONTRACT_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  AI_GENERATED: "Pending Review",
  UNDER_REVIEW: "Under Review",
  APPROVED: "Approved",
  SENT: "Sent for Signature",
  DELIVERED: "Delivered",
  VIEWED: "Viewed",
  AWAITING_SIGNATURE: "Awaiting Your Signature",
  PARTIALLY_SIGNED: "Partially Signed",
  SIGNED: "Signed",
  DECLINED: "Declined",
  CHANGES_REQUESTED: "Changes Requested",
  EXPIRED: "Expired",
  VOIDED: "Voided",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  ARCHIVED: "Archived",
};

const STATUS_COLORS: Record<string, string> = {
  AWAITING_SIGNATURE: "bg-orange-100 text-orange-700",
  PARTIALLY_SIGNED:   "bg-orange-100 text-orange-700",
  SENT:               "bg-blue-100 text-blue-700",
  VIEWED:             "bg-purple-100 text-purple-700",
  SIGNED:             "bg-green-100 text-green-700",
  IN_PROGRESS:        "bg-blue-100 text-blue-700",
  COMPLETED:          "bg-emerald-100 text-emerald-700",
  DECLINED:           "bg-red-100 text-red-700",
  EXPIRED:            "bg-gray-100 text-gray-500",
  VOIDED:             "bg-gray-100 text-gray-500",
};

export default async function CustomerContractsPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login?callbackUrl=/dashboard/contracts");

  const customer = await db.customer.findFirst({
    where: { userId: session.user.id },
    select: { id: true },
  });

  if (!customer) {
    return (
      <div className="text-center py-16">
        <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500 font-medium">No contracts found</p>
        <p className="text-gray-400 text-sm mt-1">Your contracts will appear here once created by our team.</p>
      </div>
    );
  }

  const [contracts, materialApprovals] = await Promise.all([
    db.smartContract.findMany({
      where: { customerId: customer.id },
      include: {
        signers: { select: { id: true, signedAt: true } },
        completionCert: { select: { id: true, status: true, reportToken: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.materialApproval.findMany({
      where: { customerId: customer.id, status: { in: ["SENT", "VIEWED", "PENDING"] } },
      include: { items: { select: { id: true, productName: true, imageUrl: true, status: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const needsSignature = contracts.filter((c) =>
    ["AWAITING_SIGNATURE", "PARTIALLY_SIGNED", "SENT", "VIEWED"].includes(c.status)
  );
  const active = contracts.filter((c) => ["SIGNED", "IN_PROGRESS"].includes(c.status));
  const completed = contracts.filter((c) => ["COMPLETED", "ARCHIVED"].includes(c.status));
  const pendingCerts = contracts.filter(
    (c) => c.completionCert?.status === "PENDING_CUSTOMER"
  );

  const fmt = (n: number | null | undefined) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n ?? 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Contracts</h1>
        <p className="text-gray-500 text-sm mt-1">View, sign, and track all your service agreements with DADA HOUSE.</p>
      </div>

      {/* Action required banners */}
      {needsSignature.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-orange-800">
              {needsSignature.length === 1 ? "1 contract requires your signature" : `${needsSignature.length} contracts require your signature`}
            </p>
            <p className="text-sm text-orange-700 mt-0.5">Work cannot begin until the contract is signed by all parties.</p>
          </div>
        </div>
      )}

      {pendingCerts.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
          <Award className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-blue-800">
              {pendingCerts.length === 1 ? "1 completion certificate awaits your approval" : `${pendingCerts.length} completion certificates await your approval`}
            </p>
            <p className="text-sm text-blue-700 mt-0.5">Please review and confirm the completed work.</p>
          </div>
        </div>
      )}

      {materialApprovals.length > 0 && (
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 flex items-start gap-3">
          <Package className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-purple-800">
              {materialApprovals.length === 1 ? "1 material selection awaiting your approval" : `${materialApprovals.length} material selections awaiting your approval`}
            </p>
          </div>
        </div>
      )}

      {/* Needs signature */}
      {needsSignature.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-2">
            <PenLine className="w-4 h-4 text-orange-500" /> Signature Required
          </h2>
          <div className="space-y-3">
            {needsSignature.map((c) => (
              <div key={c.id} className="bg-white rounded-xl border-2 border-orange-200 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-mono text-xs text-gray-400">{c.contractNumber}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-orange-100 text-orange-700">
                        {CONTRACT_STATUS_LABELS[c.status] ?? c.status}
                      </span>
                    </div>
                    <h3 className="font-semibold text-gray-900">{c.projectName}</h3>
                    <p className="text-sm text-gray-500 mt-0.5">{c.projectAddress}</p>
                    <p className="text-lg font-bold text-[#F7921A] mt-2">{fmt(Number(c.total))}</p>
                  </div>
                  <Link
                    href={`/sign/${c.id}`}
                    className="shrink-0 flex items-center gap-1.5 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-semibold hover:bg-orange-600 transition-colors"
                  >
                    <PenLine className="w-3.5 h-3.5" /> Sign Now
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Material approvals */}
      {materialApprovals.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-2">
            <Package className="w-4 h-4 text-purple-500" /> Material Selections
          </h2>
          <div className="space-y-3">
            {materialApprovals.map((ma) => (
              <div key={ma.id} className="bg-white rounded-xl border border-purple-200 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900">{ma.items.length} material{ma.items.length !== 1 ? "s" : ""} to review</p>
                    <div className="flex gap-2 mt-2 flex-wrap">
                      {ma.items.slice(0, 4).map((item) => (
                        <div key={item.id} className="flex items-center gap-1.5 bg-gray-50 rounded-lg px-2.5 py-1">
                          {item.imageUrl && <img src={item.imageUrl} alt="" className="w-6 h-6 object-cover rounded" />}
                          <span className="text-xs text-gray-600">{item.productName}</span>
                        </div>
                      ))}
                      {ma.items.length > 4 && <span className="text-xs text-gray-400 self-center">+{ma.items.length - 4} more</span>}
                    </div>
                  </div>
                  <Link
                    href={`/material-approval/${ma.id}`}
                    className="shrink-0 flex items-center gap-1.5 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-700 transition-colors"
                  >
                    Review <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Completion certificates pending */}
      {pendingCerts.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-2">
            <Award className="w-4 h-4 text-blue-500" /> Completion Certificates
          </h2>
          <div className="space-y-3">
            {pendingCerts.map((c) => (
              <div key={c.id} className="bg-white rounded-xl border border-blue-200 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900">{c.projectName}</p>
                    <p className="text-sm text-gray-500">{c.projectAddress}</p>
                    <p className="text-xs text-blue-600 mt-1">Please review and confirm the completed work.</p>
                  </div>
                  {c.completionCert?.reportToken && (
                    <Link
                      href={`/completion-cert/${c.completionCert.reportToken}`}
                      className="shrink-0 flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors"
                    >
                      Review & Sign <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active contracts */}
      {active.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-500" /> Active Contracts
          </h2>
          <div className="space-y-3">
            {active.map((c) => {
              const color = STATUS_COLORS[c.status] ?? "bg-gray-100 text-gray-600";
              return (
                <div key={c.id} className="bg-white rounded-xl border border-gray-200 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs text-gray-400">{c.contractNumber}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${color}`}>{CONTRACT_STATUS_LABELS[c.status] ?? c.status}</span>
                      </div>
                      <h3 className="font-semibold text-gray-900">{c.projectName}</h3>
                      <p className="text-sm text-gray-500 mt-0.5">{c.projectAddress}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-sm font-bold text-[#1B3FA8]">{fmt(Number(c.total))}</span>
                        {c.estimatedEnd && <span className="text-xs text-gray-400">Est. completion: {new Date(c.estimatedEnd).toLocaleDateString()}</span>}
                      </div>
                    </div>
                    <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Completed contracts */}
      {completed.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-500" /> Completed Projects
          </h2>
          <div className="space-y-2">
            {completed.map((c) => (
              <div key={c.id} className="bg-white rounded-xl border border-gray-200 p-4 opacity-80 hover:opacity-100 transition-opacity">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="font-mono text-xs text-gray-400 mr-2">{c.contractNumber}</span>
                    <span className="text-sm font-medium text-gray-700">{c.projectName}</span>
                    <span className="text-xs text-gray-400 ml-2">{c.projectAddress}</span>
                  </div>
                  <span className="text-sm font-bold text-gray-700 shrink-0">{fmt(Number(c.total))}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Completely empty */}
      {contracts.length === 0 && materialApprovals.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="font-semibold text-gray-700 mb-1">No contracts yet</h3>
          <p className="text-gray-500 text-sm">Your service agreements will appear here once our team creates them.</p>
        </div>
      )}
    </div>
  );
}
