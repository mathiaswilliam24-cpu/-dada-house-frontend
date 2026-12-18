"use client";
import { useState, useRef, useCallback } from "react";
import * as XLSX from "xlsx";
import {
  Upload, FileSpreadsheet, CheckCircle, AlertCircle, Loader2, X,
  RefreshCw, ChevronDown, ChevronUp, Eye,
} from "lucide-react";

type RawRow = Record<string, string>;
type MappedRow = {
  companyName?: string; contactName?: string; email?: string; phone?: string;
  city?: string; state?: string; zipCode?: string; website?: string;
  source?: string; notes?: string;
};

const FIELD_KEYS = ["companyName","contactName","email","phone","city","state","zipCode","website","source","notes"] as const;
type FieldKey = typeof FIELD_KEYS[number];
const FIELD_LABELS: Record<FieldKey, string> = {
  companyName: "Company Name", contactName: "Contact Name", email: "Email Address",
  phone: "Phone Number", city: "City", state: "State", zipCode: "ZIP Code",
  website: "Website", source: "Contact Source", notes: "Notes",
};

function guessMapping(headers: string[]): Record<FieldKey, string> {
  const map: Record<FieldKey, string> = {
    companyName: "", contactName: "", email: "", phone: "", city: "",
    state: "", zipCode: "", website: "", source: "", notes: "",
  };
  for (const h of headers) {
    const lh = h.toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "") // strip accents
      .trim();
    // Company name — EN + FR
    if (!map.companyName && /company|firm|agency|business|organization|societe|entreprise|agence|cabinet|raison.?sociale|nom.*(soci|entr|agence)|organis/.test(lh)) map.companyName = h;
    // Contact name — EN + FR (must not be company)
    else if (!map.contactName && /contact|person|first.?name|prenom|nom.?(du.)?contact|responsable|gerant|interlocuteur|dirigeant/.test(lh) && !/soci|entr|agence/.test(lh)) map.contactName = h;
    // "Nom" alone (last resort for company)
    if (!map.companyName && /^nom$/.test(lh)) map.companyName = h;
    // Email
    if (!map.email && /email|e-mail|courriel|mail/.test(lh)) map.email = h;
    // Phone
    if (!map.phone && /phone|tel|mobile|cell|portable|fixe/.test(lh)) map.phone = h;
    // City
    if (!map.city && /city|town|ville|cite/.test(lh)) map.city = h;
    // State
    if (!map.state && /state|province|region|etat|departement/.test(lh)) map.state = h;
    // ZIP
    if (!map.zipCode && /zip|postal|code.?postal/.test(lh)) map.zipCode = h;
    // Website
    if (!map.website && /website|url|web|domain|lien|site/.test(lh)) map.website = h;
    // Source
    if (!map.source && /source|origin|provenance|canal/.test(lh)) map.source = h;
    // Notes
    if (!map.notes && /note|comment|remark|observation|info/.test(lh)) map.notes = h;
  }
  return map;
}

type ImportResult = {
  totalRows: number; imported: number; updated: number; duplicates: number;
  invalidEmails: number; missingEmails: number; suppressed: number; errors: number;
};

export default function ImportPage() {
  const [rawRows, setRawRows] = useState<RawRow[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<FieldKey, string>>({
    companyName: "", contactName: "", email: "", phone: "", city: "",
    state: "", zipCode: "", website: "", source: "", notes: "",
  });
  const [listName, setListName] = useState("Property Management — Jacksonville NC & Surrounding Areas");
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    setFileName(file.name);
    setResult(null); setError("");
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(ev.target?.result, { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows: RawRow[] = XLSX.utils.sheet_to_json(ws, { defval: "" });
        if (rows.length === 0) { setError("No data found in the file."); return; }
        const hdrs = Object.keys(rows[0]);
        setHeaders(hdrs);
        setRawRows(rows);
        setMapping(guessMapping(hdrs));
      } catch {
        setError("Could not read the file. Please use a valid CSV, XLS, or XLSX file.");
      }
    };
    reader.readAsArrayBuffer(file);
  }, []);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function mapRows(): MappedRow[] {
    return rawRows.map(row => {
      const r: MappedRow = {};
      for (const key of FIELD_KEYS) {
        const col = mapping[key];
        if (col && row[col] !== undefined) r[key] = String(row[col]).trim();
      }
      return r;
    });
  }

  async function doImport() {
    setImporting(true); setError("");
    try {
      const rows = mapRows();
      const res = await fetch("/api/admin/mkt/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows, listName }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Import failed");
      setResult(d.log);
      setRawRows([]); setHeaders([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally { setImporting(false); }
  }

  const previewRows = mapRows().slice(0, 5);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0A1628]">Import Contacts</h1>
        <p className="text-slate-500 text-sm mt-0.5">Upload your Excel or CSV file to import prospects into the PM Marketing Center.</p>
      </div>

      {/* Upload zone */}
      {rawRows.length === 0 && !result && (
        <div
          onDrop={handleDrop}
          onDragOver={e => e.preventDefault()}
          className="border-2 border-dashed border-slate-300 rounded-2xl p-12 text-center hover:border-[#F97316] hover:bg-orange-50/30 transition-colors cursor-pointer"
          onClick={() => fileRef.current?.click()}
        >
          <FileSpreadsheet className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="font-bold text-slate-600 mb-1">Drop your file here or click to browse</p>
          <p className="text-sm text-slate-400">Supports Excel (.xlsx, .xls) and CSV files</p>
          <p className="text-xs text-slate-300 mt-2">No row limit — all data will be imported</p>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <CheckCircle className="text-green-600 w-6 h-6" />
            <h2 className="font-black text-green-800 text-lg">Import Complete</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "Total Rows", value: result.totalRows, color: "text-slate-700" },
              { label: "Imported", value: result.imported, color: "text-green-700" },
              { label: "Duplicates", value: result.duplicates, color: "text-amber-700" },
              { label: "Missing Email", value: result.missingEmails, color: "text-orange-700" },
              { label: "Invalid Email", value: result.invalidEmails, color: "text-red-700" },
              { label: "Suppressed", value: result.suppressed, color: "text-gray-500" },
              { label: "Errors", value: result.errors, color: "text-red-600" },
              { label: "List Created", value: listName ? "✓" : "—", color: "text-green-600" },
            ].map(s => (
              <div key={s.label} className="bg-white rounded-xl p-3 border border-green-100">
                <p className="text-xs text-slate-400">{s.label}</p>
                <p className={`font-black text-lg ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </div>
          <button onClick={() => { setResult(null); setFileName(""); }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-bold hover:bg-green-700">
            <RefreshCw size={14} /> Import Another File
          </button>
        </div>
      )}

      {/* Column mapping */}
      {rawRows.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-black text-[#0A1628]">Column Mapping</h2>
              <p className="text-xs text-slate-400 mt-0.5">{rawRows.length.toLocaleString()} rows from <strong>{fileName}</strong></p>
            </div>
            <button onClick={() => setRawRows([])} className="text-slate-400 hover:text-slate-600">
              <X size={18} />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {FIELD_KEYS.map(key => (
              <div key={key}>
                <label className="text-xs font-semibold text-slate-500 mb-1 block">{FIELD_LABELS[key]}</label>
                <select
                  value={mapping[key]}
                  onChange={e => setMapping(m => ({ ...m, [key]: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]"
                >
                  <option value="">— not mapped —</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            ))}
          </div>

          {/* List name */}
          <div>
            <label className="text-xs font-semibold text-slate-500 mb-1 block">Auto-create Contact List (name)</label>
            <input
              value={listName}
              onChange={e => setListName(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]"
              placeholder="Property Management — Jacksonville NC"
            />
          </div>

          {/* Preview toggle */}
          <div>
            <button onClick={() => setPreview(p => !p)}
              className="flex items-center gap-2 text-sm font-semibold text-[#F97316] hover:underline">
              <Eye size={14} /> {preview ? "Hide" : "Show"} Preview (first 5 rows)
              {preview ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            {preview && (
              <div className="mt-3 overflow-x-auto rounded-xl border border-slate-100">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50">
                    <tr>
                      {FIELD_KEYS.filter(k => mapping[k]).map(k => (
                        <th key={k} className="px-3 py-2 text-left text-slate-400 font-semibold">{FIELD_LABELS[k]}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row, i) => (
                      <tr key={i} className="border-t border-slate-50">
                        {FIELD_KEYS.filter(k => mapping[k]).map(k => (
                          <td key={k} className="px-3 py-2 text-slate-600 max-w-[160px] truncate">{row[k] ?? ""}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button onClick={() => { setRawRows([]); setFileName(""); }}
              className="px-5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50">
              Cancel
            </button>
            <button onClick={doImport} disabled={importing || !mapping.companyName}
              className="flex-1 px-5 py-2.5 bg-[#F97316] text-white rounded-xl text-sm font-black hover:bg-orange-600 disabled:opacity-50 flex items-center justify-center gap-2">
              {importing ? (
                <><Loader2 size={16} className="animate-spin" /> Importing {rawRows.length.toLocaleString()} rows…</>
              ) : (
                <><Upload size={16} /> Import {rawRows.length.toLocaleString()} Contacts</>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Instructions */}
      {rawRows.length === 0 && !result && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-sm text-slate-600 space-y-3">
          <p className="font-bold text-[#0A1628]">What happens during import?</p>
          <ul className="space-y-1.5 list-disc list-inside text-slate-500">
            <li>Duplicate companies (same name + city) are detected and skipped</li>
            <li>Emails are normalized and validated — invalid formats are flagged</li>
            <li>Contacts already on the suppression list are never re-imported</li>
            <li>Contacts without an email are still added for manual follow-up</li>
            <li>A contact list is automatically created with all imported companies</li>
            <li>No emails are sent automatically at import time</li>
          </ul>
        </div>
      )}
    </div>
  );
}
