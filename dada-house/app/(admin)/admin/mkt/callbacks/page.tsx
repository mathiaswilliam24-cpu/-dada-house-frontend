"use client";

import { useEffect, useState } from "react";
import { Phone, Mail, Clock, Building2, CheckCircle, PhoneCall, XCircle, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type CallbackRequest = {
  id: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string | null;
  concern: string;
  preferredTime: string;
  channel: string;
  status: string;
  notes: string | null;
  createdAt: string;
  company: { id: string; name: string; city: string | null } | null;
};

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "CALLED", label: "Called" },
  { value: "DONE", label: "Done" },
  { value: "CANCELLED", label: "Cancelled" },
];

function statusBadge(status: string) {
  if (status === "PENDING") return <Badge className="bg-orange-100 text-orange-700 border-orange-200">⏳ Pending</Badge>;
  if (status === "CALLED") return <Badge className="bg-blue-100 text-blue-700 border-blue-200">📞 Called</Badge>;
  if (status === "DONE") return <Badge className="bg-green-100 text-green-700 border-green-200">✅ Done</Badge>;
  return <Badge className="bg-gray-100 text-gray-600 border-gray-200">❌ Cancelled</Badge>;
}

function channelBadge(channel: string) {
  if (channel === "SMS") return <Badge className="bg-blue-50 text-blue-600 border-blue-200">📱 SMS</Badge>;
  return <Badge className="bg-purple-50 text-purple-600 border-purple-200">📧 Email</Badge>;
}

export default function CallbacksPage() {
  const [callbacks, setCallbacks] = useState<CallbackRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("PENDING");
  const [updating, setUpdating] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const qs = filterStatus ? `?status=${filterStatus}` : "";
    const res = await fetch(`/api/admin/mkt/callbacks${qs}`);
    const data = await res.json();
    setCallbacks(data.callbacks ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, [filterStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  async function updateStatus(id: string, status: string) {
    setUpdating(id);
    await fetch("/api/admin/mkt/callbacks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    setUpdating(null);
    load();
  }

  const pending = callbacks.filter(c => c.status === "PENDING").length;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">📞 Callback Appointments</h1>
          <p className="text-sm text-gray-500 mt-1">Requests collected by Sarah — SMS & Email</p>
        </div>
        <div className="flex items-center gap-3">
          {pending > 0 && (
            <span className="bg-orange-500 text-white text-sm font-bold px-3 py-1 rounded-full">
              {pending} pending
            </span>
          )}
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="w-4 h-4 mr-1" /> Refresh
          </Button>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 border-b border-gray-200 pb-0">
        {STATUS_OPTIONS.map(opt => (
          <button
            key={opt.value}
            onClick={() => setFilterStatus(opt.value)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              filterStatus === opt.value
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading...</div>
      ) : callbacks.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Phone className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No callback requests {filterStatus ? `with status "${filterStatus}"` : ""}.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {callbacks.map(cb => (
            <div
              key={cb.id}
              className={`bg-white border rounded-xl p-5 shadow-sm transition-all ${
                cb.status === "PENDING" ? "border-orange-200 bg-orange-50/30" : "border-gray-200"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  {/* Header */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-gray-900 text-lg">{cb.clientName}</span>
                    {statusBadge(cb.status)}
                    {channelBadge(cb.channel)}
                    <span className="text-xs text-gray-400">
                      {new Date(cb.createdAt).toLocaleString("en-US", {
                        month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                      })}
                    </span>
                  </div>

                  {/* Company */}
                  {cb.company && (
                    <div className="flex items-center gap-1.5 text-sm text-gray-600">
                      <Building2 className="w-3.5 h-3.5 text-gray-400" />
                      {cb.company.name}{cb.company.city ? `, ${cb.company.city}` : ""}
                    </div>
                  )}

                  {/* Contact info */}
                  <div className="flex flex-wrap gap-4 text-sm">
                    <a href={`tel:${cb.clientPhone}`} className="flex items-center gap-1.5 text-blue-600 hover:underline font-medium">
                      <Phone className="w-3.5 h-3.5" /> {cb.clientPhone}
                    </a>
                    {cb.clientEmail && (
                      <a href={`mailto:${cb.clientEmail}`} className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700">
                        <Mail className="w-3.5 h-3.5" /> {cb.clientEmail}
                      </a>
                    )}
                    <span className="flex items-center gap-1.5 text-gray-500">
                      <Clock className="w-3.5 h-3.5" /> {cb.preferredTime}
                    </span>
                  </div>

                  {/* Concern */}
                  <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700">
                    <span className="font-medium text-gray-500 mr-1">Concern:</span>
                    {cb.concern}
                  </div>

                  {/* Notes */}
                  {cb.notes && (
                    <div className="text-sm text-gray-500 italic">📝 {cb.notes}</div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 shrink-0">
                  {cb.status === "PENDING" && (
                    <>
                      <Button
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                        onClick={() => updateStatus(cb.id, "CALLED")}
                        disabled={updating === cb.id}
                      >
                        <PhoneCall className="w-3.5 h-3.5 mr-1" /> Mark Called
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-500 border-red-200 hover:bg-red-50"
                        onClick={() => updateStatus(cb.id, "CANCELLED")}
                        disabled={updating === cb.id}
                      >
                        <XCircle className="w-3.5 h-3.5 mr-1" /> Cancel
                      </Button>
                    </>
                  )}
                  {cb.status === "CALLED" && (
                    <Button
                      size="sm"
                      className="bg-green-600 hover:bg-green-700 text-white"
                      onClick={() => updateStatus(cb.id, "DONE")}
                      disabled={updating === cb.id}
                    >
                      <CheckCircle className="w-3.5 h-3.5 mr-1" /> Done
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
