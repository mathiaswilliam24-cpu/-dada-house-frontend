"use client";
import { useEffect, useState, useCallback } from "react";
import { FileText, Plus, X, Loader2, Edit2, Trash2 } from "lucide-react";

type Template = {
  id: string; name: string; htmlContent: string; previewText?: string | null; createdAt: string;
};

export default function SmsTemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [editing, setEditing] = useState<Template | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({ name: "", body: "", notes: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/mkt/sms/templates");
      const data = await res.json();
      setTemplates(data.templates ?? []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  function openNew() {
    setEditing(null);
    setForm({ name: "", body: "", notes: "" });
    setErr("");
    setShowNew(true);
  }

  function openEdit(t: Template) {
    setEditing(t);
    const displayName = t.name.replace(/^\[SMS\]\s*/, "");
    setForm({ name: displayName, body: t.htmlContent, notes: t.previewText ?? "" });
    setErr("");
    setShowNew(true);
  }

  async function save() {
    if (!form.name.trim() || !form.body.trim()) { setErr("Name and body are required."); return; }
    setSaving(true); setErr("");
    try {
      const method = editing ? "PATCH" : "POST";
      const payload = editing
        ? { id: editing.id, name: form.name, body: form.body, notes: form.notes }
        : { name: form.name, body: form.body, notes: form.notes };
      const res = await fetch("/api/admin/mkt/sms/templates", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) { const d = await res.json(); setErr(d.error ?? "Failed"); return; }
      setShowNew(false);
      load();
    } finally { setSaving(false); }
  }

  async function del(id: string) {
    if (!confirm("Delete this template?")) return;
    await fetch("/api/admin/mkt/sms/templates", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    load();
  }

  const VARS = ["{{company_name}}", "{{city}}", "{{track_link}}"];

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="text-blue-600" size={22} />
          <h1 className="text-xl font-bold text-slate-800">SMS Templates</h1>
        </div>
        <button onClick={openNew}
          className="flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> New Template
        </button>
      </div>

      {/* variable reference */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
        <strong>Available variables:</strong>
        {VARS.map(v => <code key={v} className="ml-2 bg-blue-100 px-1.5 py-0.5 rounded text-xs font-mono">{v}</code>)}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-blue-500" size={28} /></div>
      ) : templates.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <FileText size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No SMS templates yet</p>
          <p className="text-sm mt-1">Create reusable message templates for your campaigns.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map(t => (
            <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800">{t.name.replace(/^\[SMS\]\s*/, "")}</p>
                  {t.previewText && <p className="text-xs text-slate-400 mt-0.5">{t.previewText}</p>}
                  <pre className="mt-2 text-sm text-slate-600 whitespace-pre-wrap font-sans bg-slate-50 rounded p-2 max-h-32 overflow-y-auto">
                    {t.htmlContent}
                  </pre>
                  <p className="text-xs text-slate-400 mt-1">
                    {t.htmlContent.length} characters · Created {new Date(t.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => openEdit(t)}
                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => del(t.id)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit modal */}
      {showNew && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="font-bold text-slate-800">{editing ? "Edit Template" : "New SMS Template"}</h2>
              <button onClick={() => setShowNew(false)}><X size={20} className="text-slate-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Template Name</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Make-Ready Outreach"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Message Body</label>
                <textarea value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))}
                  rows={6} placeholder="Hi {{company_name}}, we serve property managers in {{city}}..."
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono resize-none" />
                <p className="text-xs text-slate-400 mt-1">{form.body.length} characters (aim for &lt;160 for 1 segment)</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Notes (optional)</label>
                <input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Internal note about this template"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              {err && <p className="text-sm text-red-600 bg-red-50 rounded px-3 py-2">{err}</p>}
            </div>
            <div className="flex justify-end gap-2 p-5 border-t">
              <button onClick={() => setShowNew(false)}
                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button onClick={save} disabled={saving}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                {saving && <Loader2 size={14} className="animate-spin" />}
                {editing ? "Save Changes" : "Create Template"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
