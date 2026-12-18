"use client";
import { useEffect, useState } from "react";
import { Mail, Plus, Loader2, Edit2, Trash2, Eye, X, Save } from "lucide-react";

type Template = {
  id: string;
  name: string;
  subject: string;
  previewText?: string;
  htmlBody: string;
  textBody?: string;
  category?: string;
  createdAt: string;
  updatedAt: string;
};

const VARIABLE_CHIPS = ["{{company_name}}", "{{contact_first_name}}", "{{city}}", "{{cta_url}}", "{{unsubscribe_url}}"];

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const BLANK: Omit<Template, "id" | "createdAt" | "updatedAt"> = {
  name: "", subject: "", previewText: "", htmlBody: "", textBody: "", category: "GENERAL",
};

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<"create" | "edit" | "preview" | null>(null);
  const [form, setForm] = useState({ ...BLANK });
  const [editing, setEditing] = useState<Template | null>(null);
  const [previewHtml, setPreviewHtml] = useState("");
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    fetch("/api/admin/mkt/templates")
      .then(r => r.json())
      .then(d => setTemplates(d.templates ?? []))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  function openCreate() { setForm({ ...BLANK }); setEditing(null); setModal("create"); }
  function openEdit(t: Template) { setEditing(t); setForm({ name: t.name, subject: t.subject, previewText: t.previewText ?? "", htmlBody: t.htmlBody, textBody: t.textBody ?? "", category: t.category ?? "GENERAL" }); setModal("edit"); }
  function openPreview(t: Template) { setPreviewHtml(t.htmlBody); setModal("preview"); }

  async function save() {
    setSaving(true);
    const url = editing ? `/api/admin/mkt/templates/${editing.id}` : "/api/admin/mkt/templates";
    const method = editing ? "PATCH" : "POST";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setSaving(false);
    setModal(null);
    load();
  }

  async function del(id: string) {
    if (!confirm("Delete this template?")) return;
    await fetch(`/api/admin/mkt/templates/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">Email Templates</h1>
          <p className="text-sm text-slate-400 mt-1">Reusable HTML email templates for campaigns and sequences</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 bg-[#F97316] hover:bg-orange-600 text-white font-bold px-4 py-2 rounded-xl text-sm">
          <Plus size={15} /> New Template
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
      ) : templates.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl flex flex-col items-center justify-center py-20 text-center">
          <Mail size={36} className="text-slate-200 mb-3" />
          <p className="font-bold text-slate-400">No templates yet</p>
          <p className="text-sm text-slate-300 mt-1">Create reusable HTML email templates</p>
          <button onClick={openCreate} className="mt-4 bg-[#F97316] hover:bg-orange-600 text-white font-bold px-4 py-2 rounded-xl text-sm flex items-center gap-2">
            <Plus size={14} /> Create First Template
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map(t => (
            <div key={t.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-[#0A1628] truncate">{t.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">{t.subject}</p>
                </div>
                {t.category && (
                  <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-semibold shrink-0">{t.category}</span>
                )}
              </div>
              {t.previewText && <p className="text-xs text-slate-400 line-clamp-2">{t.previewText}</p>}
              <p className="text-xs text-slate-300">Updated {fmtDate(t.updatedAt)}</p>
              <div className="flex gap-2 mt-auto">
                <button onClick={() => openPreview(t)} className="flex-1 flex items-center justify-center gap-1 text-xs border border-slate-200 rounded-lg py-1.5 hover:border-slate-300 text-slate-500">
                  <Eye size={12} /> Preview
                </button>
                <button onClick={() => openEdit(t)} className="flex-1 flex items-center justify-center gap-1 text-xs border border-slate-200 rounded-lg py-1.5 hover:border-orange-200 text-orange-500">
                  <Edit2 size={12} /> Edit
                </button>
                <button onClick={() => del(t.id)} className="flex items-center justify-center px-2 text-xs border border-slate-200 rounded-lg py-1.5 hover:border-red-200 text-red-400">
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit modal */}
      {(modal === "create" || modal === "edit") && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="font-black text-[#0A1628]">{modal === "edit" ? "Edit Template" : "New Template"}</h2>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Template Name *</label>
                  <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="Welcome Sequence — Day 1"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Category</label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]">
                    {["GENERAL", "WELCOME", "NURTURE", "PROMO", "REACTIVATION", "TRANSACTIONAL"].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Subject Line *</label>
                <input value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                  placeholder="{{contact_first_name}}, transform your property management with DADA HOUSE"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Preview Text</label>
                <input value={form.previewText} onChange={e => setForm(f => ({ ...f, previewText: e.target.value }))}
                  placeholder="Short text shown in email clients before the body"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">HTML Body *</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {VARIABLE_CHIPS.map(v => (
                    <button key={v} onClick={() => setForm(f => ({ ...f, htmlBody: f.htmlBody + v }))}
                      className="text-xs bg-orange-50 text-orange-600 border border-orange-200 px-2 py-0.5 rounded-full hover:bg-orange-100">
                      {v}
                    </button>
                  ))}
                </div>
                <textarea value={form.htmlBody} onChange={e => setForm(f => ({ ...f, htmlBody: e.target.value }))}
                  rows={12} placeholder="<html>…</html>"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-[#F97316] resize-y" />
              </div>
            </div>
            <div className="flex justify-end gap-2 p-5 border-t border-slate-100">
              <button onClick={() => setModal(null)} className="px-4 py-2 text-sm border border-slate-200 rounded-xl hover:bg-slate-50">Cancel</button>
              <button onClick={save} disabled={saving || !form.name || !form.subject || !form.htmlBody}
                className="flex items-center gap-2 bg-[#F97316] hover:bg-orange-600 disabled:opacity-40 text-white font-bold px-4 py-2 rounded-xl text-sm">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save Template
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview modal */}
      {modal === "preview" && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <h2 className="font-black text-[#0A1628]">Template Preview</h2>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <iframe srcDoc={previewHtml} className="flex-1 w-full" style={{ minHeight: 500 }} sandbox="allow-same-origin" />
          </div>
        </div>
      )}
    </div>
  );
}
