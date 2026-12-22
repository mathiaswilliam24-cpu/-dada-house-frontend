"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Loader2, Check, ChevronDown, ChevronUp, Camera, Trash2,
  CheckCircle2, AlertTriangle, Send, Save, Plus, X, Sparkles,
} from "lucide-react";
import { useUploadThing } from "@/lib/uploadthing-components";

const SignaturePad = dynamic(() => import("@/components/portal/signature-pad"), { ssr: false });

// ── Types ────────────────────────────────────────────────────────────────────

type AcUnit = {
  id: string;
  location: string; manufacturer: string; modelNumber: string; serialNumber: string;
  equipmentType: string | null; nameplatePhoto: string | null;
  outdoorCondition: string | null; coilCondition: string | null;
  debrisFound: string[]; airflowObstruction: string | null; equipmentIssues: string[];
  safeToClean: boolean | null;
  beforePhotos: string[];
  workPerformed: string[];
  coilCleanliness: string | null; remainingObstruction: string | null;
  systemOperation: string | null; additionalIssues: boolean | null;
  recommendations: string[]; technicianNotes: string;
  afterPhotos: string[];
  serviceStatus: string | null;
};

type PropertyData = {
  propertyType: string | null; stories: string | null; overallCondition: string | null;
  exteriorMaterial: string[]; waterSource: boolean | null;
  existingDamage: boolean | null; existingDamageDesc: string; existingDamagePhotos: string[];
  safeToWork: boolean | null; safetyNotes: string;
};

type ExteriorWashing = {
  surfaceCondition: string | null; dirtLevel: string | null;
  contaminants: string[]; existingDamage: string[];
  beforePhotos: string[];
  workPerformed: string[]; cleaningMethod: string | null;
  finalResult: string | null; remainingStains: boolean | null;
  additionalIssues: boolean | null; recommendations: string[];
  afterPhotos: string[];
  technicianNotes: string; serviceStatus: string | null;
};

type GutterSection = {
  gutterMaterial: string | null; gutterLength: string; downspoutCount: string;
  gutterGuards: string | null; gutterCondition: string | null; cloggingLevel: string | null;
  debrisFound: string[]; existingDamage: string[]; downspoutCondition: string | null;
  beforePhotos: string[];
  workPerformed: string[];
  finalCleanliness: string | null; waterFlow: string | null; downspoutStatus: string | null;
  recommendations: string[];
  afterPhotos: string[];
  technicianNotes: string; serviceStatus: string | null;
};

type DrivewaySection = {
  surfaceMaterial: string | null; surfaceArea: string; surfaceCondition: string | null;
  dirtLevel: string | null; stainsFound: string[]; existingDamage: string[];
  beforePhotos: string[];
  workPerformed: string[];
  finalResult: string | null; remainingStains: string | null;
  additionalIssues: boolean | null; recommendations: string[];
  afterPhotos: string[];
  technicianNotes: string; serviceStatus: string | null;
};

type FinalInspection = {
  overallStatus: string | null; workAreaClean: boolean | null;
  additionalServicesRecommended: boolean | null;
  additionalRecs: string; technicianNotes: string;
  customerSignatureUrl: string | null;
};

type FormData = {
  propertyData: PropertyData;
  exteriorWashing: ExteriorWashing;
  acCleaning: AcUnit[];
  gutterCleaning: GutterSection;
  drivewayCleaning: DrivewaySection;
  finalInspection: FinalInspection;
};

// ── Defaults ─────────────────────────────────────────────────────────────────

function emptyAcUnit(): AcUnit {
  return {
    id: Math.random().toString(36).slice(2),
    location: "", manufacturer: "", modelNumber: "", serialNumber: "",
    equipmentType: null, nameplatePhoto: null,
    outdoorCondition: null, coilCondition: null,
    debrisFound: [], airflowObstruction: null, equipmentIssues: [],
    safeToClean: null,
    beforePhotos: [],
    workPerformed: [],
    coilCleanliness: null, remainingObstruction: null,
    systemOperation: null, additionalIssues: null,
    recommendations: [], technicianNotes: "",
    afterPhotos: [],
    serviceStatus: null,
  };
}

function emptyForm(): FormData {
  return {
    propertyData: {
      propertyType: null, stories: null, overallCondition: null,
      exteriorMaterial: [], waterSource: null,
      existingDamage: null, existingDamageDesc: "", existingDamagePhotos: [],
      safeToWork: null, safetyNotes: "",
    },
    exteriorWashing: {
      surfaceCondition: null, dirtLevel: null, contaminants: [], existingDamage: [],
      beforePhotos: [], workPerformed: [], cleaningMethod: null,
      finalResult: null, remainingStains: null, additionalIssues: null,
      recommendations: [], afterPhotos: [], technicianNotes: "", serviceStatus: null,
    },
    acCleaning: [emptyAcUnit()],
    gutterCleaning: {
      gutterMaterial: null, gutterLength: "", downspoutCount: "",
      gutterGuards: null, gutterCondition: null, cloggingLevel: null,
      debrisFound: [], existingDamage: [], downspoutCondition: null,
      beforePhotos: [], workPerformed: [],
      finalCleanliness: null, waterFlow: null, downspoutStatus: null,
      recommendations: [], afterPhotos: [],
      technicianNotes: "", serviceStatus: null,
    },
    drivewayCleaning: {
      surfaceMaterial: null, surfaceArea: "", surfaceCondition: null,
      dirtLevel: null, stainsFound: [], existingDamage: [],
      beforePhotos: [], workPerformed: [],
      finalResult: null, remainingStains: null, additionalIssues: null,
      recommendations: [], afterPhotos: [],
      technicianNotes: "", serviceStatus: null,
    },
    finalInspection: {
      overallStatus: null, workAreaClean: null,
      additionalServicesRecommended: null,
      additionalRecs: "", technicianNotes: "",
      customerSignatureUrl: null,
    },
  };
}

function fromRecord(r: Record<string, unknown>): FormData {
  const d = emptyForm();
  if (r.propertyData && typeof r.propertyData === "object") Object.assign(d.propertyData, r.propertyData);
  if (r.exteriorWashing && typeof r.exteriorWashing === "object") Object.assign(d.exteriorWashing, r.exteriorWashing);
  if (Array.isArray(r.acCleaning) && r.acCleaning.length > 0) d.acCleaning = r.acCleaning as AcUnit[];
  if (r.gutterCleaning && typeof r.gutterCleaning === "object") Object.assign(d.gutterCleaning, r.gutterCleaning);
  if (r.drivewayCleaning && typeof r.drivewayCleaning === "object") Object.assign(d.drivewayCleaning, r.drivewayCleaning);
  if (r.finalInspection && typeof r.finalInspection === "object") Object.assign(d.finalInspection, r.finalInspection);
  return d;
}

// ── Service status options ────────────────────────────────────────────────────
const SERVICE_STATUSES = ["Completed", "Partially Completed", "Unable to Complete", "Rescheduled", "Not Scheduled for This Visit"];

// ── UI helpers ────────────────────────────────────────────────────────────────

function Card({ title, badge, children }: { title: string; badge?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      <button type="button" onClick={() => setOpen(v => !v)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors">
        <div className="flex items-center gap-2">
          <p className="text-sm font-bold text-[#0A1628]">{title}</p>
          {badge && <span className="text-xs bg-orange-100 text-orange-700 font-semibold px-2 py-0.5 rounded-full">{badge}</span>}
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>
      {open && <div className="px-4 pb-4 space-y-3 border-t border-gray-100 pt-3">{children}</div>}
    </div>
  );
}

function SectionHeader({ title, subtitle, color = "#0A1628" }: { title: string; subtitle?: string; color?: string }) {
  return (
    <div className="rounded-2xl p-4" style={{ backgroundColor: color, opacity: 1 }}>
      <h2 className="text-base font-bold text-white">{title}</h2>
      {subtitle && <p className="text-xs text-blue-200 mt-0.5">{subtitle}</p>}
    </div>
  );
}

function Lbl({ children }: { children: React.ReactNode }) {
  return <label className="text-xs text-gray-500 font-medium mb-1 block">{children}</label>;
}

function TextIn({ value, onChange, placeholder, type = "text" }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" />;
}

function TA({ value, onChange, placeholder, rows = 2 }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  return <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm resize-none" />;
}

function Choice({ value, options, onChange }: { value: string | null; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => (
        <button key={o} type="button" onClick={() => onChange(o)}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${value === o ? "bg-[#0A1628] text-white border-[#0A1628]" : "bg-white text-gray-600 border-gray-200 hover:border-[#0A1628]"}`}>
          {o}
        </button>
      ))}
    </div>
  );
}

function Multi({ value, options, onChange, exclusive }: { value: string[]; options: string[]; onChange: (v: string[]) => void; exclusive?: string[] }) {
  function toggle(opt: string) {
    if (exclusive?.includes(opt)) {
      onChange([opt]);
    } else {
      const filtered = value.filter(v => !exclusive?.includes(v));
      onChange(filtered.includes(opt) ? filtered.filter(v => v !== opt) : [...filtered, opt]);
    }
  }
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => (
        <button key={o} type="button" onClick={() => toggle(o)}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${value.includes(o) ? "bg-[#0A1628] text-white border-[#0A1628]" : "bg-white text-gray-600 border-gray-200 hover:border-[#0A1628]"}`}>
          {o}
        </button>
      ))}
    </div>
  );
}

function YesNo({ value, onChange }: { value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <div className="flex gap-2">
      {([true, false] as boolean[]).map(v => (
        <button key={String(v)} type="button" onClick={() => onChange(v)}
          className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors ${value === v ? (v ? "bg-green-600 text-white border-green-600" : "bg-red-500 text-white border-red-500") : "bg-white text-gray-600 border-gray-200"}`}>
          {v ? "Yes" : "No"}
        </button>
      ))}
    </div>
  );
}

function PhotoStrip({ urls, onAdd, onRemove, label = "Add" }: { urls: string[]; onAdd: (url: string) => void; onRemove: (url: string) => void; label?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { startUpload } = useUploadThing("jobPhotos");
  const [uploading, setUploading] = useState(false);

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      const results = await startUpload(Array.from(files));
      if (results) {
        for (const r of results) {
          const url = (r as unknown as Record<string, string>).ufsUrl ?? (r as unknown as Record<string, string>).url;
          if (url) onAdd(url);
        }
      }
    } finally { setUploading(false); }
  }

  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {urls.map(url => (
        <div key={url} className="relative shrink-0">
          <img src={url} alt="" className="w-20 h-20 rounded-xl object-cover border border-gray-200" />
          <button type="button" onClick={() => onRemove(url)} className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5">
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
        className="shrink-0 w-20 h-20 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 hover:border-[#0A1628] hover:text-[#0A1628] transition-colors disabled:opacity-50">
        {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
        <span className="text-xs mt-1">{label}</span>
      </button>
      <input ref={inputRef} type="file" accept="image/*" multiple capture="environment" className="hidden"
        onChange={e => handleFiles(e.target.files)} />
    </div>
  );
}

function Checklist({ items, checked, onChange }: { items: string[]; checked: string[]; onChange: (v: string[]) => void }) {
  function toggle(item: string) {
    onChange(checked.includes(item) ? checked.filter(v => v !== item) : [...checked, item]);
  }
  return (
    <div className="space-y-2">
      {items.map(item => (
        <label key={item} className="flex items-center gap-2 cursor-pointer">
          <div onClick={() => toggle(item)}
            className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors shrink-0 ${checked.includes(item) ? "bg-[#0A1628] border-[#0A1628]" : "border-gray-300"}`}>
            {checked.includes(item) && <Check className="w-3 h-3 text-white" />}
          </div>
          <span className="text-sm text-gray-700">{item}</span>
        </label>
      ))}
    </div>
  );
}

// ── Progress bar ─────────────────────────────────────────────────────────────

function ProgressBar({ data }: { data: FormData }) {
  const services = [
    { name: "Exterior Washing", status: data.exteriorWashing.serviceStatus },
    { name: "AC Cleaning", status: data.acCleaning[0]?.serviceStatus ?? null },
    { name: "Gutter Cleaning", status: data.gutterCleaning.serviceStatus },
    { name: "Driveway Cleaning", status: data.drivewayCleaning.serviceStatus },
  ];
  const done = services.filter(s => s.status === "Completed").length;
  const pct = Math.round((done / services.length) * 100);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4">
      <div className="flex justify-between items-center mb-2">
        <p className="text-xs font-semibold text-[#0A1628]">Service Progress</p>
        <p className="text-xs font-bold text-[#0A1628]">{done}/{services.length} completed</p>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
        <div className="h-full bg-[#F97316] rounded-full transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {services.map(s => (
          <div key={s.name} className={`flex items-center gap-1.5 text-xs rounded-lg px-2 py-1 ${s.status === "Completed" ? "bg-green-50 text-green-700" : s.status ? "bg-orange-50 text-orange-700" : "bg-gray-50 text-gray-500"}`}>
            <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${s.status === "Completed" ? "bg-green-500" : s.status ? "bg-orange-400" : "bg-gray-300"}`} />
            <span className="truncate">{s.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main form ─────────────────────────────────────────────────────────────────

type JobInfo = {
  appointmentNumber: string; name: string; email: string; phone: string;
  address: string; city: string; service: string;
  preferredDate: string | null; technician: { name: string | null } | null;
};

export function AnnualMaintenanceForm({ jobId }: { jobId: string }) {
  const [data, setData] = useState<FormData>(emptyForm());
  const [job, setJob] = useState<JobInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);
  const [completedAt, setCompletedAt] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(msg: string, type: "ok" | "err" = "ok") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(() => {
    fetch(`/api/technician/jobs/${jobId}/annual-maintenance`)
      .then(r => r.json())
      .then(d => {
        if (d.record) {
          setData(fromRecord(d.record as Record<string, unknown>));
          setCompletedAt(d.record.completedAt ?? null);
        }
        if (d.job) setJob(d.job);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [jobId]);

  useEffect(() => { load(); }, [load]);

  function update(patch: Partial<FormData>) {
    const next = { ...data, ...patch };
    setData(next);
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => doSave(next), 2500);
  }

  function updateSection<K extends keyof FormData>(section: K, patch: Partial<FormData[K]>) {
    const next = { ...data, [section]: { ...(data[section] as object), ...patch } };
    setData(next as FormData);
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => doSave(next as FormData), 2500);
  }

  function updateAcUnit(idx: number, patch: Partial<AcUnit>) {
    const units = data.acCleaning.map((u, i) => i === idx ? { ...u, ...patch } : u);
    update({ acCleaning: units });
  }

  function addAcUnit() {
    update({ acCleaning: [...data.acCleaning, emptyAcUnit()] });
  }

  function removeAcUnit(idx: number) {
    if (data.acCleaning.length <= 1) return;
    update({ acCleaning: data.acCleaning.filter((_, i) => i !== idx) });
  }

  async function doSave(d: FormData) {
    setSaving(true);
    try {
      await fetch(`/api/technician/jobs/${jobId}/annual-maintenance`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyData: d.propertyData,
          exteriorWashing: d.exteriorWashing,
          acCleaning: d.acCleaning,
          gutterCleaning: d.gutterCleaning,
          drivewayCleaning: d.drivewayCleaning,
          finalInspection: d.finalInspection,
        }),
      });
    } finally { setSaving(false); }
  }

  async function handleSave() {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    setSaving(true);
    try {
      await doSave(data);
      showToast("Saved");
    } catch { showToast("Save failed", "err"); }
    finally { setSaving(false); }
  }

  async function handleComplete() {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    setSaving(true);
    await doSave(data);
    setSaving(false);
    setCompleting(true);
    try {
      const res = await fetch(`/api/technician/jobs/${jobId}/annual-maintenance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete" }),
      });
      const json = await res.json();
      if (!res.ok) showToast(json.error ?? "Could not complete form", "err");
      else { setCompletedAt(json.record.completedAt); showToast("Form completed ✓"); }
    } finally { setCompleting(false); }
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#0A1628]" /></div>;

  const isCompleted = !!completedAt;

  return (
    <div className="space-y-3 pb-32">
      {/* Completion banner */}
      {isCompleted && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-3 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-green-800">Form Completed</p>
            <p className="text-xs text-green-600">{new Date(completedAt!).toLocaleString("en-US", { timeZone: "America/New_York" })} ET</p>
          </div>
        </div>
      )}

      {/* Progress */}
      <ProgressBar data={data} />

      {/* Job Info Banner */}
      {job && (
        <div className="bg-[#0A1628] rounded-2xl p-4 text-white">
          <p className="text-xs text-blue-300 font-semibold uppercase tracking-wide">Annual Home Maintenance</p>
          <p className="text-base font-bold mt-0.5">{job.name}</p>
          <p className="text-sm text-blue-200">{job.address}, {job.city}</p>
          <div className="flex gap-3 mt-2 text-xs text-blue-300">
            <span>Job #{job.appointmentNumber}</span>
            {job.preferredDate && <span>{new Date(job.preferredDate).toLocaleDateString("en-US")}</span>}
            {job.technician?.name && <span>Tech: {job.technician.name}</span>}
          </div>
        </div>
      )}

      {/* ─── SECTION 1: Property & Customer Info ─── */}
      <SectionHeader title="1. Customer & Property Information" color="#0A1628" />

      <Card title="Property Details">
        <div>
          <Lbl>Property type</Lbl>
          <Choice value={data.propertyData.propertyType} options={["Single Family Home", "Townhouse", "Apartment Building", "Commercial Property", "Other"]} onChange={v => updateSection("propertyData", { propertyType: v })} />
        </div>
        <div>
          <Lbl>Number of stories</Lbl>
          <Choice value={data.propertyData.stories} options={["1 Story", "2 Stories", "3+ Stories"]} onChange={v => updateSection("propertyData", { stories: v })} />
        </div>
        <div>
          <Lbl>Overall property condition</Lbl>
          <Choice value={data.propertyData.overallCondition} options={["Excellent", "Good", "Fair", "Poor", "Not Assessed"]} onChange={v => updateSection("propertyData", { overallCondition: v })} />
        </div>
        <div>
          <Lbl>Exterior material (select all)</Lbl>
          <Multi value={data.propertyData.exteriorMaterial} options={["Brick", "Vinyl Siding", "Wood Siding", "Stucco", "Fiber Cement", "Stone", "Other"]} onChange={v => updateSection("propertyData", { exteriorMaterial: v })} />
        </div>
        <div>
          <Lbl>Water source available on site?</Lbl>
          <YesNo value={data.propertyData.waterSource} onChange={v => updateSection("propertyData", { waterSource: v })} />
        </div>
        <div>
          <Lbl>Pre-existing property damage?</Lbl>
          <Choice value={data.propertyData.existingDamage === null ? null : data.propertyData.existingDamage ? "Yes" : data.propertyData.existingDamage === false ? "No" : "Not Assessed"}
            options={["Yes", "No", "Not Assessed"]}
            onChange={v => updateSection("propertyData", { existingDamage: v === "Yes" ? true : v === "No" ? false : null })} />
        </div>
        {data.propertyData.existingDamage === true && (
          <>
            <div>
              <Lbl>Describe existing damage</Lbl>
              <TA value={data.propertyData.existingDamageDesc} onChange={v => updateSection("propertyData", { existingDamageDesc: v })} placeholder="Location and description..." />
            </div>
            <div>
              <Lbl>Damage photos</Lbl>
              <PhotoStrip urls={data.propertyData.existingDamagePhotos} onAdd={url => updateSection("propertyData", { existingDamagePhotos: [...data.propertyData.existingDamagePhotos, url] })} onRemove={url => updateSection("propertyData", { existingDamagePhotos: data.propertyData.existingDamagePhotos.filter(u => u !== url) })} />
            </div>
          </>
        )}
        <div>
          <Lbl>Is it safe to proceed? *</Lbl>
          <YesNo value={data.propertyData.safeToWork} onChange={v => updateSection("propertyData", { safeToWork: v })} />
        </div>
        {data.propertyData.safeToWork === false && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3">
            <p className="text-xs font-semibold text-red-700 mb-1">⚠ Safety concern — work cannot proceed</p>
            <TA value={data.propertyData.safetyNotes} onChange={v => updateSection("propertyData", { safetyNotes: v })} placeholder="Describe the safety concern..." />
          </div>
        )}
      </Card>

      {/* ─── SECTION 2: Exterior House Washing ─── */}
      <SectionHeader title="2. Exterior House Washing — Siding & Façade" color="#0A1628" />

      <Card title="Before Cleaning">
        <div>
          <Lbl>Surface condition</Lbl>
          <Choice value={data.exteriorWashing.surfaceCondition} options={["Excellent", "Good", "Fair", "Poor"]} onChange={v => updateSection("exteriorWashing", { surfaceCondition: v })} />
        </div>
        <div>
          <Lbl>Dirt level</Lbl>
          <Choice value={data.exteriorWashing.dirtLevel} options={["Light", "Moderate", "Heavy", "Severe"]} onChange={v => updateSection("exteriorWashing", { dirtLevel: v })} />
        </div>
        <div>
          <Lbl>Contaminants found</Lbl>
          <Multi value={data.exteriorWashing.contaminants} options={["Dirt", "Mold", "Mildew", "Algae", "Spider Webs", "Organic Stains", "Other", "None Observed"]} exclusive={["None Observed"]} onChange={v => updateSection("exteriorWashing", { contaminants: v })} />
        </div>
        <div>
          <Lbl>Existing damage</Lbl>
          <Multi value={data.exteriorWashing.existingDamage} options={["No Visible Damage", "Cracked Siding", "Loose Siding", "Peeling Paint", "Damaged Caulking", "Damaged Brick", "Other"]} exclusive={["No Visible Damage"]} onChange={v => updateSection("exteriorWashing", { existingDamage: v })} />
        </div>
        <div>
          <Lbl>Before photos</Lbl>
          <PhotoStrip urls={data.exteriorWashing.beforePhotos} onAdd={url => updateSection("exteriorWashing", { beforePhotos: [...data.exteriorWashing.beforePhotos, url] })} onRemove={url => updateSection("exteriorWashing", { beforePhotos: data.exteriorWashing.beforePhotos.filter(u => u !== url) })} />
        </div>
      </Card>

      <Card title="Work Performed">
        <div>
          <Lbl>Tasks completed</Lbl>
          <Checklist
            items={["Protected Sensitive Areas", "Protected Plants and Landscaping", "Applied Cleaning Solution", "Removed Dirt and Debris", "Treated Mold and Mildew", "Removed Algae", "Cleaned Front Façade", "Cleaned Rear Façade", "Cleaned Left Side", "Cleaned Right Side", "Rinsed Exterior Surfaces", "Cleaned Work Area"]}
            checked={data.exteriorWashing.workPerformed}
            onChange={v => updateSection("exteriorWashing", { workPerformed: v })} />
        </div>
        <div>
          <Lbl>Cleaning method</Lbl>
          <Choice value={data.exteriorWashing.cleaningMethod} options={["Soft Washing", "Low-Pressure Washing", "Pressure Washing", "Manual Cleaning"]} onChange={v => updateSection("exteriorWashing", { cleaningMethod: v })} />
        </div>
      </Card>

      <Card title="After Cleaning">
        <div>
          <Lbl>Final cleaning result</Lbl>
          <Choice value={data.exteriorWashing.finalResult} options={["Excellent", "Good", "Fair", "Poor"]} onChange={v => updateSection("exteriorWashing", { finalResult: v })} />
        </div>
        <div>
          <Lbl>Remaining stains?</Lbl>
          <YesNo value={data.exteriorWashing.remainingStains} onChange={v => updateSection("exteriorWashing", { remainingStains: v })} />
        </div>
        <div>
          <Lbl>Additional issues found?</Lbl>
          <YesNo value={data.exteriorWashing.additionalIssues} onChange={v => updateSection("exteriorWashing", { additionalIssues: v })} />
        </div>
        <div>
          <Lbl>Recommendations</Lbl>
          <Multi value={data.exteriorWashing.recommendations} options={["Routine Exterior Cleaning", "Siding Repair", "Painting Recommended", "Caulking Replacement", "Further Inspection", "None", "Other"]} exclusive={["None"]} onChange={v => updateSection("exteriorWashing", { recommendations: v })} />
        </div>
        <div>
          <Lbl>After photos</Lbl>
          <PhotoStrip urls={data.exteriorWashing.afterPhotos} onAdd={url => updateSection("exteriorWashing", { afterPhotos: [...data.exteriorWashing.afterPhotos, url] })} onRemove={url => updateSection("exteriorWashing", { afterPhotos: data.exteriorWashing.afterPhotos.filter(u => u !== url) })} />
        </div>
        <div>
          <Lbl>Technician notes</Lbl>
          <TA value={data.exteriorWashing.technicianNotes} onChange={v => updateSection("exteriorWashing", { technicianNotes: v })} placeholder="Optional notes..." />
        </div>
        <div>
          <Lbl>Service status *</Lbl>
          <Choice value={data.exteriorWashing.serviceStatus} options={SERVICE_STATUSES} onChange={v => updateSection("exteriorWashing", { serviceStatus: v })} />
        </div>
      </Card>

      {/* ─── SECTION 3: AC System Cleaning ─── */}
      <SectionHeader title="3. AC System Cleaning — Condenser Coils" color="#0A1628" />
      <p className="text-xs text-gray-500 px-1">Do not perform high-pressure cleaning that may damage fins. Follow manufacturer guidelines.</p>

      {data.acCleaning.map((unit, idx) => (
        <div key={unit.id} className="border-2 border-[#0A1628]/20 rounded-2xl overflow-hidden">
          <div className="bg-[#0A1628]/5 px-4 py-3 flex items-center justify-between">
            <p className="text-sm font-bold text-[#0A1628]">AC Unit {idx + 1}</p>
            {data.acCleaning.length > 1 && (
              <button type="button" onClick={() => removeAcUnit(idx)} className="text-red-500">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Lbl>Location</Lbl><TextIn value={unit.location} onChange={v => updateAcUnit(idx, { location: v })} placeholder="e.g. Backyard" /></div>
              <div><Lbl>Manufacturer</Lbl><TextIn value={unit.manufacturer} onChange={v => updateAcUnit(idx, { manufacturer: v })} placeholder="e.g. Carrier" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Lbl>Model #</Lbl><TextIn value={unit.modelNumber} onChange={v => updateAcUnit(idx, { modelNumber: v })} placeholder="Model number" /></div>
              <div><Lbl>Serial #</Lbl><TextIn value={unit.serialNumber} onChange={v => updateAcUnit(idx, { serialNumber: v })} placeholder="Serial number" /></div>
            </div>
            <div>
              <Lbl>Equipment type</Lbl>
              <Choice value={unit.equipmentType} options={["Central Air Conditioner", "Heat Pump", "Mini-Split", "Package Unit", "Other"]} onChange={v => updateAcUnit(idx, { equipmentType: v })} />
            </div>
            <div>
              <Lbl>Nameplate photo</Lbl>
              <PhotoStrip
                urls={unit.nameplatePhoto ? [unit.nameplatePhoto] : []}
                onAdd={url => updateAcUnit(idx, { nameplatePhoto: url })}
                onRemove={() => updateAcUnit(idx, { nameplatePhoto: null })}
                label="Nameplate" />
            </div>

            <div className="border-t border-gray-100 pt-3">
              <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Before Cleaning</p>
              <div>
                <Lbl>Outdoor unit condition</Lbl>
                <Choice value={unit.outdoorCondition} options={["Excellent", "Good", "Fair", "Poor"]} onChange={v => updateAcUnit(idx, { outdoorCondition: v })} />
              </div>
              <div>
                <Lbl>Condenser coil condition</Lbl>
                <Choice value={unit.coilCondition} options={["Clean", "Lightly Dirty", "Moderately Dirty", "Heavily Dirty", "Severely Blocked"]} onChange={v => updateAcUnit(idx, { coilCondition: v })} />
              </div>
              <div>
                <Lbl>Debris found</Lbl>
                <Multi value={unit.debrisFound} options={["Grass Clippings", "Leaves", "Dirt", "Dust", "Cottonwood", "Vegetation", "Other", "None"]} exclusive={["None"]} onChange={v => updateAcUnit(idx, { debrisFound: v })} />
              </div>
              <div>
                <Lbl>Visible airflow obstruction</Lbl>
                <Choice value={unit.airflowObstruction} options={["None", "Light", "Moderate", "Severe"]} onChange={v => updateAcUnit(idx, { airflowObstruction: v })} />
              </div>
              <div>
                <Lbl>Visible equipment issues</Lbl>
                <Multi value={unit.equipmentIssues} options={["No Visible Issues", "Bent Coil Fins", "Coil Corrosion", "Damaged Cabinet", "Damaged Refrigerant Line Insulation", "Vegetation Around Unit", "Visible Oil Residue", "Damaged Fan Guard", "Other"]} exclusive={["No Visible Issues"]} onChange={v => updateAcUnit(idx, { equipmentIssues: v })} />
              </div>
              <div>
                <Lbl>Safe to clean?</Lbl>
                <YesNo value={unit.safeToClean} onChange={v => updateAcUnit(idx, { safeToClean: v })} />
              </div>
              <div>
                <Lbl>Before photos</Lbl>
                <PhotoStrip urls={unit.beforePhotos} onAdd={url => updateAcUnit(idx, { beforePhotos: [...unit.beforePhotos, url] })} onRemove={url => updateAcUnit(idx, { beforePhotos: unit.beforePhotos.filter(u => u !== url) })} />
              </div>
            </div>

            <div className="border-t border-gray-100 pt-3">
              <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Work Performed</p>
              <Checklist
                items={["Equipment Safely Isolated", "Removed Leaves and Debris", "Removed Grass Clippings", "Cleaned Accessible Condenser Coils", "Applied Manufacturer-Compatible Coil Cleaner If Required", "Rinsed Condenser Coils", "Cleared Accessible Airflow Obstructions", "Cleaned Surrounding Area", "Safely Restored Equipment Operation"]}
                checked={unit.workPerformed}
                onChange={v => updateAcUnit(idx, { workPerformed: v })} />
            </div>

            <div className="border-t border-gray-100 pt-3">
              <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">After Cleaning</p>
              <div>
                <Lbl>Final coil cleanliness</Lbl>
                <Choice value={unit.coilCleanliness} options={["Excellent", "Good", "Fair", "Poor"]} onChange={v => updateAcUnit(idx, { coilCleanliness: v })} />
              </div>
              <div>
                <Lbl>Remaining airflow obstruction</Lbl>
                <Choice value={unit.remainingObstruction} options={["None Observed", "Light", "Moderate", "Severe", "Not Assessed"]} onChange={v => updateAcUnit(idx, { remainingObstruction: v })} />
              </div>
              <div>
                <Lbl>System operation after cleaning</Lbl>
                <Choice value={unit.systemOperation} options={["Operating Normally During Basic Observation", "Abnormal Operation Observed", "Not Tested", "Unable to Test"]} onChange={v => updateAcUnit(idx, { systemOperation: v })} />
              </div>
              <div>
                <Lbl>Additional issues found?</Lbl>
                <YesNo value={unit.additionalIssues} onChange={v => updateAcUnit(idx, { additionalIssues: v })} />
              </div>
              <div>
                <Lbl>Recommendations</Lbl>
                <Multi value={unit.recommendations} options={["Routine Condenser Cleaning", "Full HVAC Maintenance Recommended", "HVAC Diagnostic Recommended", "Refrigerant Line Insulation Replacement", "Vegetation Clearance", "None", "Other"]} exclusive={["None"]} onChange={v => updateAcUnit(idx, { recommendations: v })} />
              </div>
              <div>
                <Lbl>After photos</Lbl>
                <PhotoStrip urls={unit.afterPhotos} onAdd={url => updateAcUnit(idx, { afterPhotos: [...unit.afterPhotos, url] })} onRemove={url => updateAcUnit(idx, { afterPhotos: unit.afterPhotos.filter(u => u !== url) })} />
              </div>
              <div>
                <Lbl>Technician notes</Lbl>
                <TA value={unit.technicianNotes} onChange={v => updateAcUnit(idx, { technicianNotes: v })} placeholder="Optional notes..." />
              </div>
              <div>
                <Lbl>Service status *</Lbl>
                <Choice value={unit.serviceStatus} options={SERVICE_STATUSES} onChange={v => updateAcUnit(idx, { serviceStatus: v })} />
              </div>
            </div>
          </div>
        </div>
      ))}

      <button type="button" onClick={addAcUnit}
        className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-[#0A1628]/30 text-[#0A1628] rounded-2xl py-3 text-sm font-semibold hover:border-[#0A1628] transition-colors">
        <Plus className="w-4 h-4" />
        Add AC Unit
      </button>

      {/* ─── SECTION 4: Gutter Cleaning ─── */}
      <SectionHeader title="4. Gutter Cleaning — Full Clear-Out" color="#0A1628" />

      <Card title="Before Cleaning">
        <div>
          <Lbl>Gutter material</Lbl>
          <Choice value={data.gutterCleaning.gutterMaterial} options={["Aluminum", "Vinyl", "Steel", "Copper", "Other", "Unknown"]} onChange={v => updateSection("gutterCleaning", { gutterMaterial: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Lbl>Est. gutter length (ft)</Lbl><TextIn type="number" value={data.gutterCleaning.gutterLength} onChange={v => updateSection("gutterCleaning", { gutterLength: v })} placeholder="e.g. 120" /></div>
          <div><Lbl>Number of downspouts</Lbl><TextIn type="number" value={data.gutterCleaning.downspoutCount} onChange={v => updateSection("gutterCleaning", { downspoutCount: v })} placeholder="e.g. 4" /></div>
        </div>
        <div>
          <Lbl>Gutter guards installed?</Lbl>
          <Choice value={data.gutterCleaning.gutterGuards} options={["Yes", "No", "Partially Installed"]} onChange={v => updateSection("gutterCleaning", { gutterGuards: v })} />
        </div>
        <div>
          <Lbl>Gutter condition</Lbl>
          <Choice value={data.gutterCleaning.gutterCondition} options={["Excellent", "Good", "Fair", "Poor"]} onChange={v => updateSection("gutterCleaning", { gutterCondition: v })} />
        </div>
        <div>
          <Lbl>Clogging level</Lbl>
          <Choice value={data.gutterCleaning.cloggingLevel} options={["None", "Light", "Moderate", "Heavy", "Completely Blocked"]} onChange={v => updateSection("gutterCleaning", { cloggingLevel: v })} />
        </div>
        <div>
          <Lbl>Debris found</Lbl>
          <Multi value={data.gutterCleaning.debrisFound} options={["Leaves", "Pine Needles", "Dirt", "Mud", "Branches", "Standing Water", "Other"]} onChange={v => updateSection("gutterCleaning", { debrisFound: v })} />
        </div>
        <div>
          <Lbl>Existing damage</Lbl>
          <Multi value={data.gutterCleaning.existingDamage} options={["No Visible Damage", "Sagging Gutters", "Loose Gutters", "Cracks", "Holes", "Rust", "Leaking Joints", "Damaged Downspouts", "Damaged Fascia", "Other"]} exclusive={["No Visible Damage"]} onChange={v => updateSection("gutterCleaning", { existingDamage: v })} />
        </div>
        <div>
          <Lbl>Downspout condition</Lbl>
          <Choice value={data.gutterCleaning.downspoutCondition} options={["Clear", "Partially Blocked", "Completely Blocked", "Damaged", "Not Tested"]} onChange={v => updateSection("gutterCleaning", { downspoutCondition: v })} />
        </div>
        <div>
          <Lbl>Before photos</Lbl>
          <PhotoStrip urls={data.gutterCleaning.beforePhotos} onAdd={url => updateSection("gutterCleaning", { beforePhotos: [...data.gutterCleaning.beforePhotos, url] })} onRemove={url => updateSection("gutterCleaning", { beforePhotos: data.gutterCleaning.beforePhotos.filter(u => u !== url) })} />
        </div>
      </Card>

      <Card title="Work Performed">
        <Checklist
          items={["Removed Leaves and Debris", "Cleaned Front Gutters", "Cleaned Rear Gutters", "Cleaned Left Side Gutters", "Cleaned Right Side Gutters", "Cleared Accessible Downspouts", "Flushed Gutters with Water", "Tested Water Flow", "Cleaned Accessible Gutter Guards", "Removed Debris from Property", "Cleaned Work Area"]}
          checked={data.gutterCleaning.workPerformed}
          onChange={v => updateSection("gutterCleaning", { workPerformed: v })} />
      </Card>

      <Card title="After Cleaning">
        <div>
          <Lbl>Final gutter cleanliness</Lbl>
          <Choice value={data.gutterCleaning.finalCleanliness} options={["Excellent", "Good", "Fair", "Poor"]} onChange={v => updateSection("gutterCleaning", { finalCleanliness: v })} />
        </div>
        <div>
          <Lbl>Water flow after cleaning</Lbl>
          <Choice value={data.gutterCleaning.waterFlow} options={["Normal", "Partially Restricted", "Still Blocked", "Not Tested"]} onChange={v => updateSection("gutterCleaning", { waterFlow: v })} />
        </div>
        <div>
          <Lbl>Downspout status</Lbl>
          <Choice value={data.gutterCleaning.downspoutStatus} options={["Clear", "Partially Blocked", "Blocked", "Damaged", "Not Tested"]} onChange={v => updateSection("gutterCleaning", { downspoutStatus: v })} />
        </div>
        <div>
          <Lbl>Recommendations</Lbl>
          <Multi value={data.gutterCleaning.recommendations} options={["Routine Gutter Cleaning", "Gutter Repair", "Gutter Replacement", "Downspout Repair", "Gutter Guard Installation", "Fascia Repair", "None", "Other"]} exclusive={["None"]} onChange={v => updateSection("gutterCleaning", { recommendations: v })} />
        </div>
        <div>
          <Lbl>After photos</Lbl>
          <PhotoStrip urls={data.gutterCleaning.afterPhotos} onAdd={url => updateSection("gutterCleaning", { afterPhotos: [...data.gutterCleaning.afterPhotos, url] })} onRemove={url => updateSection("gutterCleaning", { afterPhotos: data.gutterCleaning.afterPhotos.filter(u => u !== url) })} />
        </div>
        <div>
          <Lbl>Technician notes</Lbl>
          <TA value={data.gutterCleaning.technicianNotes} onChange={v => updateSection("gutterCleaning", { technicianNotes: v })} placeholder="Optional notes..." />
        </div>
        <div>
          <Lbl>Service status *</Lbl>
          <Choice value={data.gutterCleaning.serviceStatus} options={SERVICE_STATUSES} onChange={v => updateSection("gutterCleaning", { serviceStatus: v })} />
        </div>
      </Card>

      {/* ─── SECTION 5: Driveway Cleaning ─── */}
      <SectionHeader title="5. Driveway Cleaning — Pressure Washing" color="#0A1628" />

      <Card title="Before Cleaning">
        <div>
          <Lbl>Surface material</Lbl>
          <Choice value={data.drivewayCleaning.surfaceMaterial} options={["Concrete", "Asphalt", "Pavers", "Brick", "Natural Stone", "Other"]} onChange={v => updateSection("drivewayCleaning", { surfaceMaterial: v })} />
        </div>
        <div>
          <Lbl>Est. surface area (sq ft)</Lbl>
          <TextIn type="number" value={data.drivewayCleaning.surfaceArea} onChange={v => updateSection("drivewayCleaning", { surfaceArea: v })} placeholder="e.g. 600" />
        </div>
        <div>
          <Lbl>Surface condition</Lbl>
          <Choice value={data.drivewayCleaning.surfaceCondition} options={["Excellent", "Good", "Fair", "Poor"]} onChange={v => updateSection("drivewayCleaning", { surfaceCondition: v })} />
        </div>
        <div>
          <Lbl>Dirt level</Lbl>
          <Choice value={data.drivewayCleaning.dirtLevel} options={["Light", "Moderate", "Heavy", "Severe"]} onChange={v => updateSection("drivewayCleaning", { dirtLevel: v })} />
        </div>
        <div>
          <Lbl>Stains found</Lbl>
          <Multi value={data.drivewayCleaning.stainsFound} options={["Oil Stains", "Grease", "Rust", "Dirt", "Mud", "Mold", "Mildew", "Algae", "Tire Marks", "Other"]} onChange={v => updateSection("drivewayCleaning", { stainsFound: v })} />
        </div>
        <div>
          <Lbl>Existing damage</Lbl>
          <Multi value={data.drivewayCleaning.existingDamage} options={["No Visible Damage", "Cracks", "Broken Concrete", "Surface Erosion", "Loose Pavers", "Damaged Asphalt", "Damaged Sealant", "Other"]} exclusive={["No Visible Damage"]} onChange={v => updateSection("drivewayCleaning", { existingDamage: v })} />
        </div>
        <div>
          <Lbl>Before photos</Lbl>
          <PhotoStrip urls={data.drivewayCleaning.beforePhotos} onAdd={url => updateSection("drivewayCleaning", { beforePhotos: [...data.drivewayCleaning.beforePhotos, url] })} onRemove={url => updateSection("drivewayCleaning", { beforePhotos: data.drivewayCleaning.beforePhotos.filter(u => u !== url) })} />
        </div>
      </Card>

      <Card title="Work Performed">
        <Checklist
          items={["Removed Loose Debris", "Applied Pre-Treatment", "Used Surface Cleaner", "Pressure Washed Suitable Surfaces", "Treated Oil Stains", "Treated Rust Stains", "Removed Algae", "Cleaned Driveway Edges", "Applied Post-Treatment", "Rinsed Surface", "Cleaned Surrounding Areas"]}
          checked={data.drivewayCleaning.workPerformed}
          onChange={v => updateSection("drivewayCleaning", { workPerformed: v })} />
      </Card>

      <Card title="After Cleaning">
        <div>
          <Lbl>Final cleaning result</Lbl>
          <Choice value={data.drivewayCleaning.finalResult} options={["Excellent", "Good", "Fair", "Poor"]} onChange={v => updateSection("drivewayCleaning", { finalResult: v })} />
        </div>
        <div>
          <Lbl>Remaining stains</Lbl>
          <Choice value={data.drivewayCleaning.remainingStains} options={["None", "Light", "Moderate", "Heavy"]} onChange={v => updateSection("drivewayCleaning", { remainingStains: v })} />
        </div>
        <div>
          <Lbl>Additional issues found?</Lbl>
          <YesNo value={data.drivewayCleaning.additionalIssues} onChange={v => updateSection("drivewayCleaning", { additionalIssues: v })} />
        </div>
        <div>
          <Lbl>Recommendations</Lbl>
          <Multi value={data.drivewayCleaning.recommendations} options={["Routine Driveway Cleaning", "Oil Stain Treatment", "Rust Removal", "Concrete Repair", "Driveway Sealing", "Drainage Improvement", "None", "Other"]} exclusive={["None"]} onChange={v => updateSection("drivewayCleaning", { recommendations: v })} />
        </div>
        <div>
          <Lbl>After photos</Lbl>
          <PhotoStrip urls={data.drivewayCleaning.afterPhotos} onAdd={url => updateSection("drivewayCleaning", { afterPhotos: [...data.drivewayCleaning.afterPhotos, url] })} onRemove={url => updateSection("drivewayCleaning", { afterPhotos: data.drivewayCleaning.afterPhotos.filter(u => u !== url) })} />
        </div>
        <div>
          <Lbl>Technician notes</Lbl>
          <TA value={data.drivewayCleaning.technicianNotes} onChange={v => updateSection("drivewayCleaning", { technicianNotes: v })} placeholder="Optional notes..." />
        </div>
        <div>
          <Lbl>Service status *</Lbl>
          <Choice value={data.drivewayCleaning.serviceStatus} options={SERVICE_STATUSES} onChange={v => updateSection("drivewayCleaning", { serviceStatus: v })} />
        </div>
      </Card>

      {/* ─── SECTION 6: Final Inspection ─── */}
      <SectionHeader title="6. Final Maintenance Inspection" color="#0A1628" />

      <Card title="Final Inspection">
        <div>
          <Lbl>Overall service status</Lbl>
          <Choice value={data.finalInspection.overallStatus} options={["All Scheduled Services Completed", "Partially Completed", "Additional Visit Required", "Unable to Complete"]} onChange={v => updateSection("finalInspection", { overallStatus: v })} />
        </div>
        <div>
          <Lbl>Work area left clean?</Lbl>
          <YesNo value={data.finalInspection.workAreaClean} onChange={v => updateSection("finalInspection", { workAreaClean: v })} />
        </div>
        <div>
          <Lbl>Additional services recommended?</Lbl>
          <YesNo value={data.finalInspection.additionalServicesRecommended} onChange={v => updateSection("finalInspection", { additionalServicesRecommended: v })} />
        </div>
        {data.finalInspection.additionalServicesRecommended && (
          <div>
            <Lbl>Additional recommendations</Lbl>
            <TA value={data.finalInspection.additionalRecs} onChange={v => updateSection("finalInspection", { additionalRecs: v })} rows={3} placeholder="Describe recommended services..." />
          </div>
        )}
        <div>
          <Lbl>Technician final notes</Lbl>
          <TA value={data.finalInspection.technicianNotes} onChange={v => updateSection("finalInspection", { technicianNotes: v })} rows={3} placeholder="Overall visit summary, notes for the customer..." />
        </div>
        <div>
          <Lbl>Customer signature (optional)</Lbl>
          {data.finalInspection.customerSignatureUrl ? (
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 text-xs text-green-600 font-semibold flex-1"><Check className="w-4 h-4" />Customer signed</span>
              <button type="button" onClick={() => updateSection("finalInspection", { customerSignatureUrl: null })} className="text-xs text-red-500 underline">Clear</button>
            </div>
          ) : (
            <SignaturePad onSubmit={async url => updateSection("finalInspection", { customerSignatureUrl: url })} />
          )}
        </div>
      </Card>

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-28 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl text-sm font-semibold shadow-lg ${toast.type === "ok" ? "bg-green-600 text-white" : "bg-red-600 text-white"}`}>
          {toast.msg}
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <ReportModal
          jobId={jobId}
          job={job}
          data={data}
          onClose={() => setShowReportModal(false)}
          onSent={() => { showToast("Report sent to customer ✓"); setShowReportModal(false); }}
        />
      )}

      {/* Fixed action bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 p-3 flex gap-2">
        <button type="button" onClick={handleSave} disabled={saving}
          className="flex items-center justify-center gap-1.5 border border-gray-300 text-gray-700 rounded-xl py-2.5 px-4 text-sm font-semibold disabled:opacity-50 shrink-0">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save
        </button>
        {!isCompleted ? (
          <button type="button" onClick={handleComplete} disabled={completing}
            className="flex-1 flex items-center justify-center gap-1.5 bg-[#0A1628] text-white rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50">
            {completing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Complete Form
          </button>
        ) : (
          <button type="button" onClick={() => setShowReportModal(true)}
            className="flex-1 flex items-center justify-center gap-1.5 bg-[#F97316] text-white rounded-xl py-2.5 text-sm font-semibold">
            <Sparkles className="w-4 h-4" />
            Generate &amp; Send Report
          </button>
        )}
      </div>
    </div>
  );
}

// ── Report Modal ──────────────────────────────────────────────────────────────

function ReportModal({ jobId, job, data, onClose, onSent }: {
  jobId: string;
  job: JobInfo | null;
  data: FormData;
  onClose: () => void;
  onSent: () => void;
}) {
  const [report, setReport] = useState("");
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [email, setEmail] = useState(job?.email ?? "");
  const [toast, setToast] = useState<string | null>(null);

  // Collect all photos for selection
  const allPhotos = [
    ...data.exteriorWashing.beforePhotos.map(u => ({ url: u, label: "Exterior Washing — Before", service: "exterior" })),
    ...data.exteriorWashing.afterPhotos.map(u => ({ url: u, label: "Exterior Washing — After", service: "exterior" })),
    ...data.acCleaning.flatMap((u, i) => [
      ...u.beforePhotos.map(url => ({ url, label: `AC Unit ${i + 1} — Before`, service: "ac" })),
      ...u.afterPhotos.map(url => ({ url, label: `AC Unit ${i + 1} — After`, service: "ac" })),
    ]),
    ...data.gutterCleaning.beforePhotos.map(u => ({ url: u, label: "Gutter Cleaning — Before", service: "gutter" })),
    ...data.gutterCleaning.afterPhotos.map(u => ({ url: u, label: "Gutter Cleaning — After", service: "gutter" })),
    ...data.drivewayCleaning.beforePhotos.map(u => ({ url: u, label: "Driveway Cleaning — Before", service: "driveway" })),
    ...data.drivewayCleaning.afterPhotos.map(u => ({ url: u, label: "Driveway Cleaning — After", service: "driveway" })),
  ];

  const [selected, setSelected] = useState<Set<string>>(new Set(allPhotos.map(p => p.url)));

  function togglePhoto(url: string) {
    setSelected(prev => { const s = new Set(prev); s.has(url) ? s.delete(url) : s.add(url); return s; });
  }

  async function generate() {
    setGenerating(true);
    try {
      const res = await fetch(`/api/technician/jobs/${jobId}/annual-maintenance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate-report" }),
      });
      const json = await res.json();
      if (res.ok) setReport(json.reportDraft ?? "");
      else setToast(json.error ?? "Failed to generate report");
    } finally { setGenerating(false); }
  }

  async function saveReport() {
    await fetch(`/api/technician/jobs/${jobId}/annual-maintenance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "save-report", reportDraft: report }),
    });
  }

  async function send() {
    if (!email.includes("@")) { setToast("Please enter a valid email address"); return; }
    await saveReport();
    setSending(true);
    try {
      const res = await fetch(`/api/technician/jobs/${jobId}/annual-maintenance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send-report", email, selectedPhotos: Array.from(selected) }),
      });
      const json = await res.json();
      if (res.ok) onSent();
      else setToast(json.error ?? "Failed to send");
    } finally { setSending(false); }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex flex-col">
      <div className="bg-white flex-1 overflow-y-auto rounded-t-3xl mt-16">
        <div className="sticky top-0 bg-white z-10 px-4 pt-4 pb-3 flex items-center justify-between border-b border-gray-100">
          <h3 className="text-base font-bold text-[#0A1628]">Generate &amp; Send Report</h3>
          <button type="button" onClick={onClose}><X className="w-5 h-5 text-gray-400" /></button>
        </div>

        <div className="p-4 space-y-4">
          {/* Email */}
          <div>
            <label className="text-xs text-gray-500 font-medium mb-1 block">Customer email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="customer@example.com"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" />
          </div>

          {/* Generate button */}
          {!report ? (
            <button type="button" onClick={generate} disabled={generating}
              className="w-full flex items-center justify-center gap-2 bg-[#0A1628] text-white rounded-xl py-3 text-sm font-semibold disabled:opacity-60">
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {generating ? "Generating AI Report…" : "Generate AI Report"}
            </button>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs text-gray-500 font-medium">Report — edit before sending</label>
                <button type="button" onClick={generate} disabled={generating}
                  className="text-xs text-[#0A1628] font-semibold flex items-center gap-1">
                  {generating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  Regenerate
                </button>
              </div>
              <textarea value={report} onChange={e => setReport(e.target.value)}
                rows={12} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-mono resize-none" />
            </div>
          )}

          {/* Photo selection */}
          {allPhotos.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs text-gray-500 font-medium">Photos to include</label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setSelected(new Set(allPhotos.map(p => p.url)))} className="text-xs text-[#0A1628] font-semibold">All</button>
                  <button type="button" onClick={() => setSelected(new Set())} className="text-xs text-gray-400">None</button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {allPhotos.map((p, i) => (
                  <div key={i} className="relative cursor-pointer" onClick={() => togglePhoto(p.url)}>
                    <img src={p.url} alt="" className={`w-16 h-16 rounded-lg object-cover border-2 transition-all ${selected.has(p.url) ? "border-[#0A1628]" : "border-gray-200 opacity-50"}`} />
                    {selected.has(p.url) && (
                      <div className="absolute top-0.5 right-0.5 bg-[#0A1628] rounded-full p-0.5">
                        <Check className="w-2.5 h-2.5 text-white" />
                      </div>
                    )}
                    <p className="text-xs text-gray-400 mt-0.5 w-16 truncate text-center">{p.label.split(" — ")[0]}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-400">{selected.size} of {allPhotos.length} photos selected</p>
            </div>
          )}

          {toast && <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl p-3">{toast}</div>}

          <button type="button" onClick={send} disabled={sending || !report || !email.includes("@")}
            className="w-full flex items-center justify-center gap-2 bg-[#F97316] text-white rounded-xl py-3 text-sm font-semibold disabled:opacity-50">
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send Report to Customer
          </button>
        </div>
      </div>
    </div>
  );
}
