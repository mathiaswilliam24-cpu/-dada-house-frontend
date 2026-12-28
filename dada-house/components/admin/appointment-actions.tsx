"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Save, Upload, ChevronDown, UserCheck, X, Bell, FileCheck, CheckSquare, Square } from "lucide-react";

const STATUSES = [
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

const ARRIVAL_WINDOWS = [
  "",
  "Morning: 8 AM – 12 PM",
  "Afternoon: 12 PM – 4 PM",
  "Late Afternoon: 4 PM – 6 PM",
  "8 AM – 10 AM",
  "9 AM – 11 AM",
  "10 AM – 12 PM",
  "11 AM – 1 PM",
  "1 PM – 3 PM",
  "2 PM – 4 PM",
  "3 PM – 5 PM",
  "Custom...",
];

interface Technician { id: string; name: string | null; }

interface Props {
  id: string;
  currentStatus: string;
  currentNotes: string | null;
  currentTechnicianId?: string | null;
  currentArrivalWindow?: string | null;
  currentScheduledDate?: string | null;
  photos?: string[];
  invoiceAmount?: number | null;
  onUpdated?: () => void;
  contractId?: string | null;
  contractStatus?: string | null;
}

export function AppointmentActions({
  id,
  currentStatus,
  currentNotes,
  currentTechnicianId,
  currentArrivalWindow,
  currentScheduledDate,
  photos = [],
  invoiceAmount,
  onUpdated,
  contractId,
  contractStatus,
}: Props) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [dropdownPos, setDropdownPos] = useState<{ top?: number; bottom?: number; right: number } | null>(null);
  const [status, setStatus] = useState(currentStatus);
  const [notes, setNotes] = useState(currentNotes ?? "");
  const [technicianId, setTechnicianId] = useState(currentTechnicianId ?? "");
  const [arrivalWindow, setArrivalWindow] = useState(currentArrivalWindow ?? "");
  const [customWindow, setCustomWindow] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(
    currentScheduledDate ? new Date(currentScheduledDate).toISOString().split("T")[0] : ""
  );
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [amount, setAmount] = useState(invoiceAmount?.toString() ?? "");
  const [pdfUrl, setPdfUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [notifying, setNotifying] = useState(false);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [saved, setSaved] = useState(false);
  const [notified, setNotified] = useState(false);
  const [open, setOpen] = useState(false);
  const [contractError, setContractError] = useState(false);

  const isSigned = contractStatus && ["SIGNED", "IN_PROGRESS", "COMPLETED"].includes(contractStatus);
  const needsContractWarning = status === "IN_PROGRESS" && currentStatus !== "IN_PROGRESS" && !isSigned;

  // Completion report state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportMessage, setReportMessage] = useState("");
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [reportSent, setReportSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      const insideButton = containerRef.current?.contains(target);
      const insidePanel  = panelRef.current?.contains(target);
      if (!insideButton && !insidePanel) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  useEffect(() => {
    if (open && technicians.length === 0) {
      fetch("/api/admin/users/technicians")
        .then((r) => r.json())
        .then((d) => setTechnicians(Array.isArray(d.technicians) ? d.technicians : []))
        .catch(() => {});
    }
  }, [open, technicians.length]);

  const handleSave = async () => {
    setContractError(false);
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          notes,
          technicianId: technicianId || null,
          arrivalWindow: arrivalWindow || null,
          scheduledDate: scheduledDate || null,
        }),
      });
      if (res.status === 409) {
        const data = await res.json();
        if (data.requiresContract) { setContractError(true); return; }
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      onUpdated?.();
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleNotifyClient = async () => {
    if (!scheduledDate || !arrivalWindow) return;
    setNotifying(true);
    try {
      await fetch(`/api/admin/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: status === "PENDING" ? "CONFIRMED" : status,
          technicianId: technicianId || null,
          arrivalWindow: arrivalWindow || null,
          scheduledDate: scheduledDate || null,
          sendSchedulingNotification: true,
        }),
      });
      setNotified(true);
      setTimeout(() => setNotified(false), 3000);
      onUpdated?.();
      router.refresh();
    } finally {
      setNotifying(false);
    }
  };

  const handleInvoice = async () => {
    if (!amount) return;
    setSavingInvoice(true);
    try {
      await fetch(`/api/admin/appointments/${id}/invoice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: parseFloat(amount),
          pdfUrl: pdfUrl || null,
          status: "SENT",
        }),
      });
      onUpdated?.();
      router.refresh();
    } finally {
      setSavingInvoice(false);
    }
  };

  const openReport = async () => {
    setReportOpen(true);
    if (reportMessage) return;
    setLoadingDraft(true);
    try {
      const res = await fetch(`/api/admin/appointments/${id}/completion-report`);
      const d = await res.json();
      if (d.message) setReportMessage(d.message);
    } finally {
      setLoadingDraft(false);
    }
  };

  const togglePhoto = (url: string) => {
    setSelectedPhotos(prev =>
      prev.includes(url) ? prev.filter(p => p !== url) : [...prev, url]
    );
  };

  const handleSendReport = async () => {
    setSendingReport(true);
    try {
      const res = await fetch(`/api/admin/appointments/${id}/completion-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: reportMessage, selectedPhotos }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Send failed");
      setReportSent(true);
      setReportOpen(false);
      onUpdated?.();
      router.refresh();
    } finally {
      setSendingReport(false);
    }
  };

  // The panel is tall (status + technician + notes + invoice section) — anchoring it
  // to the button's bottom edge alone pushes the Save button off-screen for any row
  // near the bottom of the viewport. Flip it to open upward from the button's top
  // edge instead whenever there isn't enough room below.
  function handleToggle() {
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const estimatedHeight = 460;
      const spaceBelow = window.innerHeight - rect.bottom;
      const right = window.innerWidth - rect.right;
      if (spaceBelow < estimatedHeight && rect.top > spaceBelow) {
        setDropdownPos({ bottom: window.innerHeight - rect.top + 4, right });
      } else {
        setDropdownPos({ top: rect.bottom + 4, right });
      }
    }
    setOpen(o => !o);
  }

  const dropdown = open && dropdownPos ? createPortal(
    <div
      ref={panelRef}
      style={{
        position: "fixed",
        ...(dropdownPos.top !== undefined ? { top: dropdownPos.top } : { bottom: dropdownPos.bottom }),
        right: dropdownPos.right,
        zIndex: 9999,
        maxHeight: "calc(100vh - 16px)",
        overflowY: "auto",
      }}
      className="w-72 bg-white border border-gray-200 rounded-xl shadow-2xl px-4 pb-4 pt-3 space-y-4"
    >
          <div className="flex items-center justify-between pb-1">
            <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Manage Appointment</p>
            <button onClick={() => setOpen(false)} className="p-0.5 rounded hover:bg-gray-100 text-gray-400">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {/* Status */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => { setStatus(e.target.value); setContractError(false); }}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#F7921A]/30 focus:border-[#F7921A]"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>
            {(needsContractWarning || contractError) && (
              <div className="mt-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                <p className="text-xs font-semibold text-amber-800">Contract required</p>
                <p className="text-xs text-amber-700 mt-0.5">A signed contract is needed before starting this job.</p>
                <a
                  href={`/admin/contracts/new?appointmentId=${id}`}
                  className="inline-block mt-1.5 text-xs font-semibold text-[#1B3FA8] hover:underline"
                >
                  {contractId ? "View Contract →" : "Create Contract →"}
                </a>
              </div>
            )}
          </div>

          {/* Technician */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5 flex items-center gap-1">
              <UserCheck className="w-3 h-3" /> Assign Technician
            </label>
            <select
              value={technicianId}
              onChange={(e) => setTechnicianId(e.target.value)}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#F7921A]/30 focus:border-[#F7921A]"
            >
              <option value="">— Unassigned —</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>{t.name ?? t.id}</option>
              ))}
            </select>
          </div>

          {/* Scheduling */}
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 space-y-2">
            <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide flex items-center gap-1">
              <Bell className="w-3 h-3" /> Schedule & Notify Client
            </p>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Date</label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Arrival Window</label>
              <select
                value={customWindow ? "Custom..." : arrivalWindow}
                onChange={(e) => {
                  if (e.target.value === "Custom...") { setCustomWindow(true); setArrivalWindow(""); }
                  else { setCustomWindow(false); setArrivalWindow(e.target.value); }
                }}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 bg-white"
              >
                <option value="">— Select window —</option>
                {ARRIVAL_WINDOWS.filter(Boolean).map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
              {customWindow && (
                <input
                  type="text"
                  placeholder="ex: 8 AM – 9 AM"
                  value={arrivalWindow}
                  onChange={(e) => setArrivalWindow(e.target.value)}
                  autoFocus
                  className="mt-1.5 w-full text-sm border border-blue-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                />
              )}
            </div>
            <button
              onClick={handleNotifyClient}
              disabled={notifying || !scheduledDate || !arrivalWindow}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <Bell className="w-3.5 h-3.5" />
              {notifying ? "Sending..." : notified ? "✓ Client Notified!" : "Confirm & Notify Client"}
            </button>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">
              Internal Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-[#F7921A]/30 focus:border-[#F7921A]"
              placeholder="Add notes for the client..."
            />
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#1B3FA8] text-white rounded-lg text-xs font-medium hover:bg-[#1B3FA8]/90 transition-colors disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Saving..." : saved ? "Saved!" : "Save Changes"}
          </button>

          {/* Completion Report */}
          <div className="pt-3 border-t border-gray-100">
            <p className="text-xs font-medium text-gray-600 mb-2 flex items-center gap-1">
              <FileCheck className="w-3 h-3" /> Completion Report
            </p>
            {!reportOpen ? (
              <button
                onClick={openReport}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-green-600 text-white rounded-lg text-xs font-semibold hover:bg-green-700 transition-colors"
              >
                <FileCheck className="w-3.5 h-3.5" />
                {reportSent ? "✓ Report Sent!" : "Send Completion Report"}
              </button>
            ) : (
              <div className="space-y-2">
                {loadingDraft ? (
                  <p className="text-xs text-gray-400 italic">Generating message...</p>
                ) : (
                  <textarea
                    value={reportMessage}
                    onChange={e => setReportMessage(e.target.value)}
                    rows={4}
                    className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-green-200 focus:border-green-400"
                    placeholder="Completion message..."
                  />
                )}
                {photos.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-gray-500 mb-1.5">Select photos to include:</p>
                    <div className="grid grid-cols-3 gap-1">
                      {photos.map((url, i) => {
                        const selected = selectedPhotos.includes(url);
                        return (
                          <button key={i} onClick={() => togglePhoto(url)}
                            className={`relative rounded-lg overflow-hidden border-2 transition-all ${selected ? "border-green-500" : "border-transparent"}`}
                          >
                            <img src={url} alt={`Photo ${i + 1}`} className="w-full aspect-square object-cover" />
                            <div className={`absolute top-1 right-1 ${selected ? "text-green-500" : "text-gray-300"}`}>
                              {selected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div className="flex gap-2">
                  <button onClick={() => setReportOpen(false)}
                    className="flex-1 px-3 py-1.5 border border-gray-200 text-gray-600 rounded-lg text-xs hover:bg-gray-50">
                    Cancel
                  </button>
                  <button onClick={handleSendReport} disabled={sendingReport || !reportMessage}
                    className="flex-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-semibold hover:bg-green-700 disabled:opacity-50">
                    {sendingReport ? "Sending..." : "Send to Client"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Invoice section */}
          <div className="pt-3 border-t border-gray-100">
            <p className="text-xs font-medium text-gray-600 mb-2">Invoice</p>
            <div className="flex gap-2 mb-2">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Amount ($)"
                className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#F7921A]/30 focus:border-[#F7921A]"
              />
            </div>
            <input
              type="url"
              value={pdfUrl}
              onChange={(e) => setPdfUrl(e.target.value)}
              placeholder="PDF URL (optional)"
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 mb-2 focus:outline-none focus:ring-2 focus:ring-[#F7921A]/30 focus:border-[#F7921A]"
            />
            <button
              onClick={handleInvoice}
              disabled={savingInvoice || !amount}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#F7921A] text-white rounded-lg text-xs font-medium hover:bg-[#F7921A]/90 transition-colors disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" />
              {savingInvoice ? "Sending..." : "Send Invoice"}
            </button>
          </div>
    </div>,
    document.body
  ) : null;

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={buttonRef}
        onClick={handleToggle}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors bg-white"
      >
        Actions
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {dropdown}
    </div>
  );
}
