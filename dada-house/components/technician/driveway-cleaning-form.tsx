"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Loader2, Check, ChevronDown, ChevronUp, Camera, Trash2,
  CheckCircle2, AlertTriangle, Send, Save,
} from "lucide-react";
import { useUploadThing } from "@/lib/uploadthing-components";
import {
  DRIVEWAY_SURFACE_TYPES, DRIVEWAY_CONDITIONS, DRIVEWAY_STAIN_TYPES, DRIVEWAY_ALGAE_LEVELS,
  DRIVEWAY_PRESSURE_LEVELS, DRIVEWAY_NOZZLES, DRIVEWAY_CHEMICALS,
  DRIVEWAY_WORK_PERFORMED, DRIVEWAY_ADDITIONAL, DRIVEWAY_CONDITION_AFTERS,
  DRIVEWAY_RATINGS, DRIVEWAY_RECOMMENDATIONS, getMissingDrivewayFields,
} from "@/lib/driveway-cleaning-fields";

const SignaturePad = dynamic(() => import("@/components/portal/signature-pad"), { ssr: false });

type DrivewayData = {
  surfaceType: string[]; totalSqFt: string; numberOfAreas: string; areaDescriptions: string;
  overallCondition: string | null; stainTypes: string[]; mossOrAlgaeLevel: string | null;
  cracksDamage: boolean | null; cracksDamageNotes: string; beforeNotes: string;
  beforePhotos: string[];
  pressureLevel: string | null; nozzleType: string | null; chemicalsUsed: string[]; chemicalNotes: string;
  areasWashed: string[]; additionalTreatment: string[];
  afterPhotos: string[];
  conditionAfter: string | null; surfaceRating: string | null; remainingIssues: string;
  damageFound: boolean | null; findingNotes: string;
  recommendations: string[]; recommendationsNotes: string;
  customerPresent: boolean | null; workExplained: boolean | null; customerNotes: string;
  technicianSignatureUrl: string | null; customerSignatureUrl: string | null;
  completedAt: string | null;
};

function emptyData(): DrivewayData {
  return {
    surfaceType: [], totalSqFt: "", numberOfAreas: "", areaDescriptions: "",
    overallCondition: null, stainTypes: [], mossOrAlgaeLevel: null,
    cracksDamage: null, cracksDamageNotes: "", beforeNotes: "",
    beforePhotos: [],
    pressureLevel: null, nozzleType: null, chemicalsUsed: [], chemicalNotes: "",
    areasWashed: [], additionalTreatment: [],
    afterPhotos: [],
    conditionAfter: null, surfaceRating: null, remainingIssues: "",
    damageFound: null, findingNotes: "",
    recommendations: [], recommendationsNotes: "",
    customerPresent: null, workExplained: null, customerNotes: "",
    technicianSignatureUrl: null, customerSignatureUrl: null, completedAt: null,
  };
}

function fromRecord(r: Record<string, unknown>): DrivewayData {
  return {
    surfaceType: (r.surfaceType as string[]) ?? [],
    totalSqFt: r.totalSqFt != null ? String(r.totalSqFt) : "",
    numberOfAreas: r.numberOfAreas != null ? String(r.numberOfAreas) : "",
    areaDescriptions: (r.areaDescriptions as string) ?? "",
    overallCondition: (r.overallCondition as string) ?? null,
    stainTypes: (r.stainTypes as string[]) ?? [],
    mossOrAlgaeLevel: (r.mossOrAlgaeLevel as string) ?? null,
    cracksDamage: r.cracksDamage != null ? (r.cracksDamage as boolean) : null,
    cracksDamageNotes: (r.cracksDamageNotes as string) ?? "",
    beforeNotes: (r.beforeNotes as string) ?? "",
    beforePhotos: (r.beforePhotos as string[]) ?? [],
    pressureLevel: (r.pressureLevel as string) ?? null,
    nozzleType: (r.nozzleType as string) ?? null,
    chemicalsUsed: (r.chemicalsUsed as string[]) ?? [],
    chemicalNotes: (r.chemicalNotes as string) ?? "",
    areasWashed: (r.areasWashed as string[]) ?? [],
    additionalTreatment: (r.additionalTreatment as string[]) ?? [],
    afterPhotos: (r.afterPhotos as string[]) ?? [],
    conditionAfter: (r.conditionAfter as string) ?? null,
    surfaceRating: (r.surfaceRating as string) ?? null,
    remainingIssues: (r.remainingIssues as string) ?? "",
    damageFound: r.damageFound != null ? (r.damageFound as boolean) : null,
    findingNotes: (r.findingNotes as string) ?? "",
    recommendations: (r.recommendations as string[]) ?? [],
    recommendationsNotes: (r.recommendationsNotes as string) ?? "",
    customerPresent: r.customerPresent != null ? (r.customerPresent as boolean) : null,
    workExplained: r.workExplained != null ? (r.workExplained as boolean) : null,
    customerNotes: (r.customerNotes as string) ?? "",
    technicianSignatureUrl: (r.technicianSignatureUrl as string) ?? null,
    customerSignatureUrl: (r.customerSignatureUrl as string) ?? null,
    completedAt: (r.completedAt as string) ?? null,
  };
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      <button type="button" onClick={() => setOpen((v) => !v)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors">
        <p className="text-sm font-bold text-gray-900">{title}</p>
        {open ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>
      {open && <div className="px-4 pb-4 space-y-3 border-t border-gray-100 pt-3">{children}</div>}
    </div>
  );
}
function Label({ children }: { children: React.ReactNode }) {
  return <label className="text-xs text-gray-500 font-medium mb-1 block">{children}</label>;
}
function TextInput({ value, onChange, placeholder, type = "text" }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" />;
}
function TextArea({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={2} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm resize-none" />;
}
function ChoiceRow({ value, options, onChange }: { value: string | null; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o} type="button" onClick={() => onChange(o)}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${value === o ? "bg-[#1B3FA8] text-white border-[#1B3FA8]" : "bg-white text-gray-600 border-gray-200"}`}>
          {o}
        </button>
      ))}
    </div>
  );
}
function MultiCheck({ value, options, onChange }: { value: string[]; options: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o} type="button"
          onClick={() => onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o])}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${value.includes(o) ? "bg-[#1B3FA8] text-white border-[#1B3FA8]" : "bg-white text-gray-600 border-gray-200"}`}>
          {o}
        </button>
      ))}
    </div>
  );
}
function YesNo({ value, onChange }: { value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <div className="flex gap-2">
      {([true, false] as boolean[]).map((v) => (
        <button key={String(v)} type="button" onClick={() => onChange(v)}
          className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors ${value === v ? (v ? "bg-green-600 text-white border-green-600" : "bg-red-500 text-white border-red-500") : "bg-white text-gray-600 border-gray-200"}`}>
          {v ? "Yes" : "No"}
        </button>
      ))}
    </div>
  );
}
function PhotoStrip({ urls, onAdd, onRemove }: { urls: string[]; onAdd: (url: string) => void; onRemove: (url: string) => void }) {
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
      {urls.map((url) => (
        <div key={url} className="relative shrink-0">
          <img src={url} alt="" className="w-24 h-24 rounded-xl object-cover border border-gray-200" />
          <button type="button" onClick={() => onRemove(url)} className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5">
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
        className="shrink-0 w-24 h-24 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 hover:border-[#1B3FA8] hover:text-[#1B3FA8] transition-colors disabled:opacity-50">
        {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
        <span className="text-xs mt-1">Add</span>
      </button>
      <input ref={inputRef} type="file" accept="image/*" multiple capture="environment" className="hidden" onChange={(e) => handleFiles(e.target.files)} />
    </div>
  );
}

export function DrivewayCleaningForm({ jobId }: { jobId: string }) {
  const [data, setData] = useState<DrivewayData>(emptyData());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [sending, setSending] = useState(false);
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);
  const [showSendModal, setShowSendModal] = useState(false);
  const [sendEmail, setSendEmail] = useState("");
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(msg: string, type: "ok" | "err" = "ok") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(() => {
    fetch(`/api/technician/jobs/${jobId}/driveway-cleaning`)
      .then((r) => r.json())
      .then((d) => { if (d.record) setData(fromRecord(d.record)); setLoading(false); })
      .catch(() => setLoading(false));
  }, [jobId]);

  useEffect(() => { load(); }, [load]);

  function update(patch: Partial<DrivewayData>) {
    setData((prev) => ({ ...prev, ...patch }));
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => save({ ...data, ...patch }), 2000);
  }

  async function save(d: DrivewayData) {
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { ...d };
      payload.totalSqFt = d.totalSqFt !== "" ? Number(d.totalSqFt) : null;
      payload.numberOfAreas = d.numberOfAreas !== "" ? Number(d.numberOfAreas) : null;
      await fetch(`/api/technician/jobs/${jobId}/driveway-cleaning`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } finally { setSaving(false); }
  }

  async function handleSaveNow() {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { ...data };
      payload.totalSqFt = data.totalSqFt !== "" ? Number(data.totalSqFt) : null;
      payload.numberOfAreas = data.numberOfAreas !== "" ? Number(data.numberOfAreas) : null;
      await fetch(`/api/technician/jobs/${jobId}/driveway-cleaning`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      showToast("Saved");
    } catch { showToast("Save failed", "err"); }
    finally { setSaving(false); }
  }

  async function handleComplete() {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    await handleSaveNow();
    setCompleting(true);
    try {
      const res = await fetch(`/api/technician/jobs/${jobId}/driveway-cleaning`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete" }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.missing) setMissingFields(json.missing);
        showToast(json.error ?? "Could not complete form", "err");
      } else {
        setData((prev) => ({ ...prev, completedAt: json.record.completedAt }));
        setMissingFields([]);
        showToast("Form completed ✓");
      }
    } finally { setCompleting(false); }
  }

  async function handleSendReport() {
    setSending(true);
    try {
      const res = await fetch(`/api/technician/jobs/${jobId}/driveway-cleaning`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send-report", email: sendEmail }),
      });
      const json = await res.json();
      if (!res.ok) showToast(json.error ?? "Failed to send", "err");
      else { showToast("Report sent to customer ✓"); setShowSendModal(false); }
    } finally { setSending(false); }
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#1B3FA8]" /></div>;

  const isCompleted = !!data.completedAt;

  return (
    <div className="space-y-3 pb-24">
      {isCompleted && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-3 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-green-800">Form Completed</p>
            <p className="text-xs text-green-600">{new Date(data.completedAt!).toLocaleString("en-US", { timeZone: "America/New_York" })} ET</p>
          </div>
        </div>
      )}
      {missingFields.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-3">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <p className="text-sm font-semibold text-red-800">Missing required fields</p>
          </div>
          {missingFields.map((f) => <p key={f} className="text-xs text-red-600 ml-6">• {f}</p>)}
        </div>
      )}

      <Card title="A — Surface Info">
        <div><Label>Surface type (select all)</Label><MultiCheck value={data.surfaceType} options={DRIVEWAY_SURFACE_TYPES} onChange={(v) => update({ surfaceType: v })} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Total sq ft</Label><TextInput type="number" value={data.totalSqFt} onChange={(v) => update({ totalSqFt: v })} placeholder="e.g. 600" /></div>
          <div><Label>Number of areas</Label><TextInput type="number" value={data.numberOfAreas} onChange={(v) => update({ numberOfAreas: v })} placeholder="e.g. 2" /></div>
        </div>
        <div><Label>Area descriptions</Label><TextInput value={data.areaDescriptions} onChange={(v) => update({ areaDescriptions: v })} placeholder="e.g. Main driveway + side path" /></div>
      </Card>

      <Card title="B — Pre-Wash Assessment">
        <div><Label>Overall condition *</Label><ChoiceRow value={data.overallCondition} options={DRIVEWAY_CONDITIONS} onChange={(v) => update({ overallCondition: v })} /></div>
        <div><Label>Stain types (select all)</Label><MultiCheck value={data.stainTypes} options={DRIVEWAY_STAIN_TYPES} onChange={(v) => update({ stainTypes: v })} /></div>
        <div><Label>Moss / algae level</Label><ChoiceRow value={data.mossOrAlgaeLevel} options={DRIVEWAY_ALGAE_LEVELS} onChange={(v) => update({ mossOrAlgaeLevel: v })} /></div>
        <div><Label>Cracks or structural damage?</Label><YesNo value={data.cracksDamage} onChange={(v) => update({ cracksDamage: v })} /></div>
        {data.cracksDamage && <div><Label>Damage notes</Label><TextArea value={data.cracksDamageNotes} onChange={(v) => update({ cracksDamageNotes: v })} placeholder="Describe location and severity..." /></div>}
        <div><Label>Notes</Label><TextArea value={data.beforeNotes} onChange={(v) => update({ beforeNotes: v })} placeholder="Any pre-wash observations..." /></div>
      </Card>

      <Card title="C — Before Photos *">
        <PhotoStrip urls={data.beforePhotos} onAdd={(url) => update({ beforePhotos: [...data.beforePhotos, url] })} onRemove={(url) => update({ beforePhotos: data.beforePhotos.filter((u) => u !== url) })} />
        {data.beforePhotos.length === 0 && <p className="text-xs text-red-500">At least 1 before photo required</p>}
      </Card>

      <Card title="D — Equipment & Method">
        <div><Label>Pressure level</Label><ChoiceRow value={data.pressureLevel} options={DRIVEWAY_PRESSURE_LEVELS} onChange={(v) => update({ pressureLevel: v })} /></div>
        <div><Label>Nozzle type</Label><ChoiceRow value={data.nozzleType} options={DRIVEWAY_NOZZLES} onChange={(v) => update({ nozzleType: v })} /></div>
        <div><Label>Chemicals used</Label><MultiCheck value={data.chemicalsUsed} options={DRIVEWAY_CHEMICALS} onChange={(v) => update({ chemicalsUsed: v })} /></div>
        <div><Label>Chemical notes</Label><TextInput value={data.chemicalNotes} onChange={(v) => update({ chemicalNotes: v })} placeholder="Dilution ratios, dwell time..." /></div>
      </Card>

      <Card title="E — Work Performed *">
        <div><Label>Areas washed *</Label><MultiCheck value={data.areasWashed} options={DRIVEWAY_WORK_PERFORMED} onChange={(v) => update({ areasWashed: v })} /></div>
        <div><Label>Additional treatment</Label><MultiCheck value={data.additionalTreatment} options={DRIVEWAY_ADDITIONAL} onChange={(v) => update({ additionalTreatment: v })} /></div>
      </Card>

      <Card title="F — After Photos *">
        <PhotoStrip urls={data.afterPhotos} onAdd={(url) => update({ afterPhotos: [...data.afterPhotos, url] })} onRemove={(url) => update({ afterPhotos: data.afterPhotos.filter((u) => u !== url) })} />
        {data.afterPhotos.length === 0 && <p className="text-xs text-red-500">At least 1 after photo required</p>}
      </Card>

      <Card title="G — Post-Wash Assessment">
        <div><Label>Condition after *</Label><ChoiceRow value={data.conditionAfter} options={DRIVEWAY_CONDITION_AFTERS} onChange={(v) => update({ conditionAfter: v })} /></div>
        <div><Label>Surface rating</Label><ChoiceRow value={data.surfaceRating} options={DRIVEWAY_RATINGS} onChange={(v) => update({ surfaceRating: v })} /></div>
        <div><Label>Remaining issues</Label><TextArea value={data.remainingIssues} onChange={(v) => update({ remainingIssues: v })} placeholder="Describe any remaining issues..." /></div>
      </Card>

      <Card title="H — Structural Findings">
        <div><Label>Damage found?</Label><YesNo value={data.damageFound} onChange={(v) => update({ damageFound: v })} /></div>
        {data.damageFound && <div><Label>Finding notes</Label><TextArea value={data.findingNotes} onChange={(v) => update({ findingNotes: v })} placeholder="Describe location and severity..." /></div>}
      </Card>

      <Card title="I — Recommendations">
        <div><Label>Recommended services</Label><MultiCheck value={data.recommendations} options={DRIVEWAY_RECOMMENDATIONS} onChange={(v) => update({ recommendations: v })} /></div>
        <div><Label>Notes</Label><TextArea value={data.recommendationsNotes} onChange={(v) => update({ recommendationsNotes: v })} placeholder="Additional recommendations..." /></div>
      </Card>

      <Card title="J — Customer Communication">
        <div><Label>Customer present?</Label><YesNo value={data.customerPresent} onChange={(v) => update({ customerPresent: v })} /></div>
        <div><Label>Work explained to customer?</Label><YesNo value={data.workExplained} onChange={(v) => update({ workExplained: v })} /></div>
        <div><Label>Customer notes</Label><TextArea value={data.customerNotes} onChange={(v) => update({ customerNotes: v })} placeholder="Comments or concerns..." /></div>
      </Card>

      <Card title="K — Signatures">
        <div>
          <Label>Technician signature</Label>
          {data.technicianSignatureUrl ? (
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 text-xs text-green-600 font-semibold flex-1"><Check className="w-4 h-4" />Signed</span>
              <button type="button" onClick={() => update({ technicianSignatureUrl: null })} className="text-xs text-red-500 underline">Clear</button>
            </div>
          ) : (
            <SignaturePad onSubmit={async (url) => update({ technicianSignatureUrl: url })} />
          )}
        </div>
        <div>
          <Label>Customer signature</Label>
          {data.customerSignatureUrl ? (
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 text-xs text-green-600 font-semibold flex-1"><Check className="w-4 h-4" />Signed</span>
              <button type="button" onClick={() => update({ customerSignatureUrl: null })} className="text-xs text-red-500 underline">Clear</button>
            </div>
          ) : (
            <SignaturePad onSubmit={async (url) => update({ customerSignatureUrl: url })} />
          )}
        </div>
      </Card>

      {toast && (
        <div className={`fixed bottom-28 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl text-sm font-semibold shadow-lg ${toast.type === "ok" ? "bg-green-600 text-white" : "bg-red-600 text-white"}`}>
          {toast.msg}
        </div>
      )}

      {showSendModal && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50" onClick={() => setShowSendModal(false)}>
          <div className="w-full bg-white rounded-t-3xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-gray-900">Send Report to Customer</h3>
            <p className="text-sm text-gray-500">Enter the customer&apos;s email address to send the PDF report.</p>
            <div>
              <Label>Customer email *</Label>
              <TextInput type="email" value={sendEmail} onChange={setSendEmail} placeholder="customer@example.com" />
            </div>
            <button type="button" disabled={!sendEmail.includes("@") || sending} onClick={handleSendReport}
              className="w-full flex items-center justify-center gap-2 bg-[#1B3FA8] text-white rounded-xl py-3 text-sm font-semibold disabled:opacity-50">
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Send Report
            </button>
            <button type="button" onClick={() => setShowSendModal(false)} className="w-full text-sm text-gray-500 py-2">Cancel</button>
          </div>
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 p-3 flex gap-2">
        <button type="button" onClick={handleSaveNow} disabled={saving}
          className="flex-1 flex items-center justify-center gap-1.5 border border-gray-300 text-gray-700 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save
        </button>
        {!isCompleted ? (
          <button type="button" onClick={handleComplete} disabled={completing}
            className="flex-1 flex items-center justify-center gap-1.5 bg-[#1B3FA8] text-white rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50">
            {completing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Complete Form
          </button>
        ) : (
          <button type="button" onClick={() => setShowSendModal(true)}
            className="flex-1 flex items-center justify-center gap-1.5 bg-green-600 text-white rounded-xl py-2.5 text-sm font-semibold">
            <Send className="w-4 h-4" />
            Send Report
          </button>
        )}
      </div>
    </div>
  );
}
