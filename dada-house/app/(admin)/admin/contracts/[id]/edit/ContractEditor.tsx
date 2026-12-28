"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Save, ArrowLeft, Send, Sparkles, Eye, Edit3 } from "lucide-react";

type Contract = {
  id: string; contractNumber: string; projectName: string; status: string;
  contractText: string | null; customerName: string; projectAddress: string; total: number | unknown;
};

export function ContractEditor({ contract }: { contract: Contract }) {
  const router = useRouter();
  const [text, setText] = useState(contract.contractText ?? "");
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch(`/api/admin/contracts/${contract.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractText: text }),
      });
      if (!res.ok) throw new Error("Failed to save");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError("Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = async () => {
    if (!confirm("Regenerate with AI? This will overwrite the current contract text.")) return;
    setGenerating(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/contracts/${contract.id}/generate`, { method: "POST" });
      if (!res.ok) throw new Error("Generation failed");
      const data = await res.json();
      setText(data.contractText ?? "");
    } catch {
      setError("AI generation failed. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link href={`/admin/contracts/${contract.id}`} className="text-gray-500 hover:text-gray-700">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Edit Contract</h1>
            <p className="text-sm text-gray-500 font-mono">{contract.contractNumber}</p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={handleRegenerate}
            disabled={generating}
            className="flex items-center gap-1.5 px-3 py-2 border border-purple-300 text-purple-700 bg-purple-50 rounded-lg text-sm font-medium hover:bg-purple-100 disabled:opacity-40 transition-colors"
          >
            <Sparkles className="w-4 h-4" /> {generating ? "Generating..." : "Re-Generate AI"}
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#1B3FA8] text-white rounded-lg text-sm font-medium hover:bg-blue-800 disabled:opacity-40 transition-colors"
          >
            <Save className="w-4 h-4" /> {saving ? "Saving..." : saved ? "Saved ✓" : "Save"}
          </button>
          <Link
            href={`/admin/contracts/${contract.id}/send`}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#F97316] text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors"
          >
            <Send className="w-4 h-4" /> Send for Signature
          </Link>
        </div>
      </div>

      {/* View toggle */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-lg w-fit">
        <button
          onClick={() => setView("edit")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${view === "edit" ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"}`}
        >
          <Edit3 className="w-3.5 h-3.5" /> Edit
        </button>
        <button
          onClick={() => setView("preview")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${view === "preview" ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"}`}
        >
          <Eye className="w-3.5 h-3.5" /> Preview
        </button>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{error}</div>
      )}

      {/* Editor / Preview */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        {view === "edit" ? (
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-[70vh] p-5 text-sm font-mono leading-relaxed rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-[#1B3FA8]"
            placeholder="Contract text will appear here. Click 'Re-Generate AI' to generate from your project details..."
            style={{ fontSize: "13px" }}
          />
        ) : (
          <div className="p-5 h-[70vh] overflow-y-auto">
            {text ? (
              <div className="prose prose-sm max-w-none">
                {text.split("\n").map((line, i) => {
                  const isHeading = line.match(/^\d+\.\s+[A-Z]/) || line.match(/^[A-Z][A-Z\s]+$/) && line.trim().length > 3;
                  return (
                    <p
                      key={i}
                      className={`${isHeading ? "font-bold text-gray-900 mt-6 mb-2 uppercase tracking-wide text-sm" : "text-gray-700 leading-relaxed"} ${line.trim() === "" ? "mb-3" : "mb-1"}`}
                    >
                      {line || " "}
                    </p>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                <p>No contract text yet.</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-between items-center text-xs text-gray-400">
        <span>{text.length.toLocaleString()} characters · {text.split(/\s+/).filter(Boolean).length.toLocaleString()} words</span>
        <span>Customer: {contract.customerName} · Total: ${Number(contract.total).toFixed(2)}</span>
      </div>
    </div>
  );
}
