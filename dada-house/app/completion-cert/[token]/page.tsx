"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle, ClipboardList, Image as ImageIcon, AlertCircle, Loader2 } from "lucide-react";

type PunchItem = { id: string; description: string; location?: string; status: string; deadline?: string };
type Cert = {
  id: string;
  status: string;
  completedWork: string[];
  installedMaterials: string[];
  beforePhotos: string[];
  afterPhotos: string[];
  technicianNotes?: string;
  finalContractAmount?: number;
  customerAcceptance?: string;
  customerNotes?: string;
  customerSignedAt?: string;
  punchListItems: PunchItem[];
  contract?: {
    contractNumber: string;
    customerName: string;
    projectAddress: string;
    projectName?: string;
  };
};

export default function CompletionCertPage() {
  const { token } = useParams<{ token: string }>();
  const [cert, setCert] = useState<Cert | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [acceptance, setAcceptance] = useState<"ACCEPTED" | "DISPUTED" | "">("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [typedName, setTypedName] = useState("");

  useEffect(() => {
    fetch(`/api/completion-cert/${token}`)
      .then((r) => { if (r.status === 404) { setNotFound(true); return null; } return r.json(); })
      .then((data) => { if (data) setCert(data); })
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async () => {
    if (!acceptance) return alert("Please select Accept or Dispute.");
    if (!typedName.trim()) return alert("Please type your full name to sign.");
    setSubmitting(true);
    try {
      const res = await fetch(`/api/completion-cert/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acceptance, notes: customerNotes, typedName }),
      });
      if (!res.ok) throw new Error(await res.text());
      setSubmitted(true);
    } catch (err) {
      alert("Error: " + String(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#1B3FA8] animate-spin" />
    </div>
  );

  if (notFound) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6">
      <AlertCircle className="w-12 h-12 text-red-500" />
      <h1 className="text-xl font-bold text-gray-800">Link Not Found</h1>
      <p className="text-gray-500 text-center max-w-sm">This completion certificate link is invalid or has expired. Please contact DADA HOUSE.</p>
    </div>
  );

  if (!cert) return null;

  if (submitted || (cert.customerSignedAt && cert.status !== "PENDING_CUSTOMER")) {
    const isAccepted = cert.customerAcceptance === "ACCEPTED" || acceptance === "ACCEPTED";
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6">
        {isAccepted ? <CheckCircle className="w-14 h-14 text-green-500" /> : <AlertCircle className="w-14 h-14 text-orange-500" />}
        <h1 className="text-2xl font-bold text-gray-800">{isAccepted ? "Project Accepted!" : "Dispute Noted"}</h1>
        <p className="text-gray-500 text-center max-w-sm">
          {isAccepted ? "Thank you for accepting the completed work. DADA HOUSE will follow up with your final invoice." : "Thank you for your feedback. DADA HOUSE will contact you within 1 business day to resolve any concerns."}
        </p>
        <p className="text-gray-400 text-sm">DADA HOUSE LLC — Houston, TX</p>
      </div>
    );
  }

  const projectLabel = cert.contract?.projectName ?? cert.contract?.projectAddress ?? "Your Project";

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-[#1B3FA8] text-white px-6 py-8">
        <div className="max-w-2xl mx-auto">
          <p className="text-blue-200 text-sm font-medium mb-1">DADA HOUSE LLC — Project Completion</p>
          <h1 className="text-2xl font-bold">Completion Certificate</h1>
          {cert.contract && (
            <p className="text-blue-200 text-sm mt-2">{cert.contract.contractNumber} · {cert.contract.customerName} · {cert.contract.projectAddress}</p>
          )}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">

        {/* Completed Work */}
        {cert.completedWork.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
            <div className="flex items-center gap-2 text-green-700">
              <CheckCircle className="w-4 h-4" />
              <h2 className="font-semibold">Completed Work</h2>
            </div>
            <ul className="space-y-2">
              {cert.completedWork.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                  <CheckCircle className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Installed Materials */}
        {cert.installedMaterials.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
            <h2 className="font-semibold text-gray-800">Installed Materials</h2>
            <ul className="space-y-1">
              {cert.installedMaterials.map((item, i) => (
                <li key={i} className="text-sm text-gray-600">• {item}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Before / After Photos */}
        {(cert.beforePhotos.length > 0 || cert.afterPhotos.length > 0) && (
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <div className="flex items-center gap-2 text-gray-700">
              <ImageIcon className="w-4 h-4" />
              <h2 className="font-semibold">Before / After Photos</h2>
            </div>
            {cert.beforePhotos.length > 0 && (
              <div>
                <p className="text-xs text-gray-500 font-medium mb-2">BEFORE</p>
                <div className="flex gap-2 flex-wrap">
                  {cert.beforePhotos.map((url) => <img key={url} src={url} alt="Before" className="w-24 h-24 object-cover rounded-lg border border-gray-200" />)}
                </div>
              </div>
            )}
            {cert.afterPhotos.length > 0 && (
              <div>
                <p className="text-xs text-gray-500 font-medium mb-2">AFTER</p>
                <div className="flex gap-2 flex-wrap">
                  {cert.afterPhotos.map((url) => <img key={url} src={url} alt="After" className="w-24 h-24 object-cover rounded-lg border border-gray-200" />)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Punch List */}
        {cert.punchListItems.length > 0 && (
          <div className="bg-orange-50 rounded-xl border border-orange-200 p-5 space-y-3">
            <div className="flex items-center gap-2 text-orange-700">
              <ClipboardList className="w-4 h-4" />
              <h2 className="font-semibold">Punch List — Remaining Items</h2>
            </div>
            <p className="text-sm text-orange-700">The following items require follow-up. DADA HOUSE will schedule completion of these items at no additional charge.</p>
            <ul className="space-y-2">
              {cert.punchListItems.map((item) => (
                <li key={item.id} className="text-sm text-gray-700 bg-white rounded-lg p-3 border border-orange-100">
                  <p className="font-medium">{item.description}</p>
                  {item.location && <p className="text-xs text-gray-500 mt-0.5">Location: {item.location}</p>}
                  {item.deadline && <p className="text-xs text-gray-500">By: {new Date(item.deadline).toLocaleDateString()}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Final Amount */}
        {cert.finalContractAmount && (
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-gray-800">Final Contract Amount</span>
              <span className="text-2xl font-bold text-[#1B3FA8]">${Number(cert.finalContractAmount).toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        )}

        {/* Technician Notes */}
        {cert.technicianNotes && (
          <div className="bg-blue-50 rounded-xl border border-blue-100 p-4">
            <p className="text-xs font-semibold text-blue-700 mb-1">Note from Technician</p>
            <p className="text-sm text-blue-800">{cert.technicianNotes}</p>
          </div>
        )}

        {/* Signature Section */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-5">
          <h2 className="font-bold text-gray-900">Your Acceptance</h2>
          <p className="text-sm text-gray-600">Please review the completed work above and confirm your acceptance or note any concerns.</p>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setAcceptance("ACCEPTED")}
              className={`py-4 rounded-xl border-2 font-semibold text-sm transition-colors ${acceptance === "ACCEPTED" ? "border-green-500 bg-green-50 text-green-700" : "border-gray-200 text-gray-600 hover:border-green-300"}`}
            >
              <CheckCircle className={`w-5 h-5 mx-auto mb-1 ${acceptance === "ACCEPTED" ? "text-green-500" : "text-gray-400"}`} />
              Accept Work
            </button>
            <button
              onClick={() => setAcceptance("DISPUTED")}
              className={`py-4 rounded-xl border-2 font-semibold text-sm transition-colors ${acceptance === "DISPUTED" ? "border-orange-500 bg-orange-50 text-orange-700" : "border-gray-200 text-gray-600 hover:border-orange-300"}`}
            >
              <AlertCircle className={`w-5 h-5 mx-auto mb-1 ${acceptance === "DISPUTED" ? "text-orange-500" : "text-gray-400"}`} />
              Dispute / Concerns
            </button>
          </div>

          {acceptance === "DISPUTED" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Describe your concerns *</label>
              <textarea value={customerNotes} onChange={(e) => setCustomerNotes(e.target.value)} rows={3} placeholder="Please describe what was not completed or what concerns you have..." className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-orange-400 resize-none" />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type your full name to sign *</label>
            <input value={typedName} onChange={(e) => setTypedName(e.target.value)} placeholder="Your full legal name" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1B3FA8]" />
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || !acceptance || !typedName.trim()}
            className="w-full py-3 bg-[#1B3FA8] text-white font-semibold rounded-xl hover:bg-blue-800 disabled:opacity-50 transition-colors"
          >
            {submitting ? "Submitting..." : "Submit My Response"}
          </button>
        </div>

        <p className="text-center text-xs text-gray-400 pb-4">DADA HOUSE LLC · Houston, TX · Your signature above constitutes a legally binding acceptance of the work described.</p>
      </div>
    </div>
  );
}
