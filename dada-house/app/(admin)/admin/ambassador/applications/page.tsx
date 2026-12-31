"use client";

import { useEffect, useState } from "react";
import { CheckCircle, XCircle, MessageSquare, RefreshCw } from "lucide-react";

type Application = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  state: string;
  city: string;
  zipCode: string;
  status: string;
  source: string;
  createdAt: string;
  referringAmbassador?: { firstName: string; lastName: string; email: string } | null;
  ambassador?: { id: string } | null;
};

const STATUS_COLORS: Record<string, string> = {
  PENDING_APPROVAL: "bg-amber-100 text-amber-700",
  ADDITIONAL_INFO_REQUIRED: "bg-blue-100 text-blue-700",
  APPROVED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
};

const FILTER_TABS = [
  { label: "Pending", value: "PENDING_APPROVAL" },
  { label: "Info Needed", value: "ADDITIONAL_INFO_REQUIRED" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "All", value: "" },
];

export default function ApplicationsPage() {
  const [items, setItems] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("PENDING_APPROVAL");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Application | null>(null);
  const [action, setAction] = useState<"APPROVE" | "REJECT" | "REQUEST_INFO" | null>(null);
  const [reason, setReason] = useState("");
  const [infoRequest, setInfoRequest] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [commissionRate, setCommissionRate] = useState("5");
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    const qs = new URLSearchParams({ page: String(page) });
    if (status) qs.set("status", status);
    const res = await fetch(`/api/admin/ambassador/applications?${qs}`);
    const data = await res.json();
    setItems(data.items ?? []);
    setTotal(data.total ?? 0);
    setLoading(false);
  }

  useEffect(() => { load(); }, [status, page]);

  async function handleAction() {
    if (!selected || !action) return;
    setSubmitting(true);
    const body: Record<string, unknown> = { action, adminNotes };
    if (action === "REJECT") body.rejectionReason = reason;
    if (action === "REQUEST_INFO") body.additionalInfoRequest = infoRequest;
    if (action === "APPROVE") body.commissionRate = parseFloat(commissionRate);

    const res = await fetch(`/api/admin/ambassador/applications/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSubmitting(false);
    if (res.ok) {
      setSelected(null);
      setAction(null);
      setReason("");
      setInfoRequest("");
      setAdminNotes("");
      load();
    } else {
      const d = await res.json();
      alert(d.error ?? "Error");
    }
  }

  function openAction(app: Application, act: typeof action) {
    setSelected(app);
    setAction(act);
    setReason("");
    setInfoRequest("");
    setAdminNotes("");
    setCommissionRate("5");
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ambassador Applications</h1>
          <p className="text-sm text-gray-500 mt-1">{total} total</p>
        </div>
        <button onClick={load} disabled={loading} className="flex items-center gap-2 px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {FILTER_TABS.map(tab => (
          <button
            key={tab.value}
            onClick={() => { setStatus(tab.value); setPage(1); }}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              status === tab.value
                ? "bg-blue-700 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-gray-400">Loading...</div>
        ) : items.length === 0 ? (
          <div className="p-16 text-center text-gray-400">No applications found.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Applicant</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Contact</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Location</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Applied</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map(app => (
                <tr key={app.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-xs">
                        {app.firstName[0]}{app.lastName[0]}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{app.firstName} {app.lastName}</div>
                        {app.referringAmbassador && (
                          <div className="text-xs text-gray-400">Referred by {app.referringAmbassador.firstName}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-gray-700">{app.email}</div>
                    <div className="text-gray-400 text-xs">{app.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{app.city}, {app.state} {app.zipCode}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[app.status] ?? "bg-gray-100 text-gray-600"}`}>
                      {app.status.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {new Date(app.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    {!app.ambassador && app.status !== "APPROVED" && app.status !== "REJECTED" && (
                      <div className="flex gap-1">
                        <button
                          onClick={() => openAction(app, "APPROVE")}
                          className="p-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100"
                          title="Approve"
                        >
                          <CheckCircle className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openAction(app, "REQUEST_INFO")}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                          title="Request Info"
                        >
                          <MessageSquare className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openAction(app, "REJECT")}
                          className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                          title="Reject"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                    {app.ambassador && (
                      <a href={`/admin/ambassador/ambassadors?id=${app.ambassador.id}`} className="text-xs text-blue-600 hover:underline">View Profile →</a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {total > 25 && (
        <div className="flex justify-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40">Previous</button>
          <button onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Next</button>
        </div>
      )}

      {/* Action Modal */}
      {!!action && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">
              {action === "APPROVE" && "Approve Application"}
              {action === "REJECT" && "Reject Application"}
              {action === "REQUEST_INFO" && "Request Additional Information"}
            </h2>

            {selected && (
              <>
                <div className="bg-gray-50 rounded-lg p-3 text-sm">
                  <div className="font-medium">{selected.firstName} {selected.lastName}</div>
                  <div className="text-gray-500">{selected.email}</div>
                </div>

                {action === "APPROVE" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Commission Rate (%)</label>
                    <input
                      type="number" min="0" max="100" step="0.5"
                      value={commissionRate}
                      onChange={e => setCommissionRate(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                )}

                {action === "REJECT" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Reason (optional)</label>
                    <textarea
                      value={reason} onChange={e => setReason(e.target.value)} rows={3}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Explain why..."
                    />
                  </div>
                )}

                {action === "REQUEST_INFO" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">What information do you need?</label>
                    <textarea
                      value={infoRequest} onChange={e => setInfoRequest(e.target.value)} rows={3}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Describe what you need from the applicant..."
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Internal Notes (optional)</label>
                  <textarea
                    value={adminNotes} onChange={e => setAdminNotes(e.target.value)} rows={2}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Private notes..."
                  />
                </div>
              </>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => { setAction(null); setSelected(null); }}
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleAction}
                disabled={submitting}
                className={`px-4 py-2 text-sm font-medium rounded-lg text-white disabled:opacity-60 ${
                  action === "APPROVE" ? "bg-green-600 hover:bg-green-700" :
                  action === "REJECT" ? "bg-red-600 hover:bg-red-700" :
                  "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {submitting ? "Processing..." : (
                  action === "APPROVE" ? "Approve & Activate" :
                  action === "REJECT" ? "Reject Application" :
                  "Send Request"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
