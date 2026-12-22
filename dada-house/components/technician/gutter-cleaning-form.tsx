"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Loader2, Check, ChevronDown, ChevronUp, Camera, Trash2,
  CheckCircle2, AlertTriangle, Send, Save,
} from "lucide-react";
import { useUploadThing } from "@/lib/uploadthing-components";
import {
  GUTTER_PROPERTY_TYPES, GUTTER_STORIES, GUTTER_ACCESS_TYPES, GUTTER_LADDERS,
  GUTTER_CONDITIONS, GUTTER_DEBRIS_LEVELS, GUTTER_DEBRIS_TYPES, GUTTER_WORK_PERFORMED,
  GUTTER_DEBRIS_DISPOSALS, GUTTER_FLOW_TESTS, GUTTER_CONDITION_AFTERS,
  GUTTER_STRUCTURAL_FINDINGS, GUTTER_FASCIA_CONDITIONS, GUTTER_SOFFIT_CONDITIONS,
  GUTTER_RECOMMENDATIONS, getMissingGutterFields,
} from "@/lib/gutter-cleaning-fields";

const SignaturePad = dynamic(() => import("@/components/portal/signature-pad"), { ssr: false });

type GutterData = {
  propertyType: string | null; stories: string | null; accessType: string[];
  ladderUsed: string | null; safeToWork: boolean | null; safetyNotes: string;
  gutterCondition: string | null; downspoutCount: string; downspoutsBlocked: string;
  debrisLevel: string | null; debrisType: string[]; gutterGuardsPresent: boolean | null;
  gutterGuardsCondition: string; moistureOrMold: boolean | null; beforeNotes: string;
  beforePhotos: string[];
  workPerformed: string[]; debrisDisposal: string | null; downspoutsChecked: boolean | null;
  afterPhotos: string[];
  conditionAfter: string | null; flowTest: string | null; remainingIssues: string;
  structuralFindings: string[]; fasciaCondition: string | null; soffitCondition: string | null;
  recommendations: string[]; recommendationsNotes: string;
  customerPresent: boolean | null; workExplained: boolean | null; customerNotes: string;
  technicianSignatureUrl: string | null; customerSignatureUrl: string | null;
  completedAt: string | null;
};

function emptyData(): GutterData {
  return {
    propertyType: null, stories: null, accessType: [], ladderUsed: null,
    safeToWork: null, safetyNotes: "",
    gutterCondition: null, downspoutCount: "", downspoutsBlocked: "",
    debrisLevel: null, debrisType: [], gutterGuardsPresent: null,
    gutterGuardsCondition: "", moistureOrMold: null, beforeNotes: "",
    beforePhotos: [],
    workPerformed: [], debrisDisposal: null, downspoutsChecked: null,
    afterPhotos: [],
    conditionAfter: null, flowTest: null, remainingIssues: "",
    structuralFindings: [], fasciaCondition: null, soffitCondition: null,
    recommendations: [], recommendationsNotes: "",
    customerPresent: null, workExplained: null, customerNotes: "",
    technicianSignatureUrl: null, customerSignatureUrl: null, completedAt: null,
  };
}

function fromRecord(r: Record<string, unknown>): GutterData {
  return {
    propertyType: (r.propertyType as string) ?? null,
    stories: (r.stories as string) ?? null,
    accessType: (r.accessType as string[]) ?? [],
    ladderUsed: (r.ladderUsed as string) ?? null,
    safeToWork: r.safeToWork != null ? (r.safeToWork as boolean) : null,
    safetyNotes: (r.safetyNotes as string) ?? "",
    gutterCondition: (r.gutterCondition as string) ?? null,
    downspoutCount: r.downspoutCount != null ? String(r.downspoutCount) : "",
    downspoutsBlocked: r.downspoutsBlocked != null ? String(r.downspoutsBlocked) : "",
    debrisLevel: (r.debrisLevel as string) ?? null,
    debrisType: (r.debrisType as string[]) ?? [],
    gutterGuardsPresent: r.gutterGuardsPresent != null ? (r.gutterGuardsPresent as boolean) : null,
    gutterGuardsCondition: (r.gutterGuardsCondition as string) ?? "",
    moistureOrMold: r.moistureOrMold != null ? (r.moistureOrMold as boolean) : null,
    beforeNotes: (r.beforeNotes as string) ?? "",
    beforePhotos: (r.beforePhotos as string[]) ?? [],
    workPerformed: (r.workPerformed as string[]) ?? [],
    debrisDisposal: (r.debrisDisposal as string) ?? null,
    downspoutsChecked: r.downspoutsChecked != null ? (r.downspoutsChecked as boolean) : null,
    afterPhotos: (r.afterPhotos as string[]) ?? [],
    conditionAfter: (r.conditionAfter as string) ?? null,
    flowTest: (r.flowTest as string) ?? null,
    remainingIssues: (r.remainingIssues as string) ?? "",
    structuralFindings: (r.structuralFindings as string[]) ?? [],
    fasciaCondition: (r.fasciaCondition as string) ?? null,
    soffitCondition: (r.soffitCondition as string) ?? null,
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

// ── UI building blocks ───────────────────────────────────────────────────────

function Card({ title, children, badge }: { title: string; children: React.ReactNode; badge?: string }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      <button type="button" onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors">
        <div className="flex items-center gap-2">
          <p className="text-sm font-bold text-gray-900">{title}</p>
          {badge && <span className="text-xs bg-red-100 text-red-700 font-semibold px-2 py-0.5 rounded-full">{badge}</span>}
        </div>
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

function TextArea({ value, onChange, placeholder, rows = 2 }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  return <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={rows} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm resize-none" />;
}

function ChoiceRow({ value, options, onChange }: { value: string | null; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o} type="button" onClick={() => onChange(o)}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${value === o ? "bg-[#1B3FA8] text-white border-[#1B3FA8]" : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"}`}>
          {o}
        </button>
      ))}
    </div>
  );
}

function MultiCheck({ value, options, onChange }: { value: string[]; options: string[]; onChange: (v: string[]) => void }) {
  function toggle(opt: string) {
    onChange(value.includes(opt) ? value.filter((v) => v !== opt) : [...value, opt]);
  }
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o} type="button" onClick={() => toggle(o)}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${value.includes(o) ? "bg-[#1B3FA8] text-white border-[#1B3FA8]" : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"}`}>
          {o}
        </button>
      ))}
    </div>
  );
}

function YesNo({ value, onChange, labelYes = "Yes", labelNo = "No" }: { value: boolean | null; onChange: (v: boolean) => void; labelYes?: string; labelNo?: string }) {
  return (
    <div className="flex gap-2">
      {[true, false].map((v) => (
        <button key={String(v)} type="button" onClick={() => onChange(v)}
          className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors ${value === v ? (v ? "bg-green-600 text-white border-green-600" : "bg-red-500 text-white border-red-500") : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"}`}>
          {v ? labelYes : labelNo}
        </button>
      ))}
    </div>
  );
}

function PhotoStrip({ urls, onAdd, onRemove, label, uploading }: {
  urls: string[]; onAdd: (url: string) => void; onRemove: (url: string) => void;
  label: string; uploading: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { startUpload } = useUploadThing("jobPhotos");

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    const toUpload = Array.from(files);
    const results = await startUpload(toUpload);
    if (results) {
      for (const r of results) {
        const url = (r as unknown as Record<string, string>).ufsUrl ?? (r as unknown as Record<string, string>).url;
        if (url) onAdd(url);
      }
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {urls.map((url) => (
          <div key={url} className="relative shrink-0">
            <img src={url} alt="" className="w-24 h-24 rounded-xl object-cover border border-gray-200" />
            <button type="button" onClick={() => onRemove(url)}
              className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5">
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="shrink-0 w-24 h-24 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 hover:border-[#1B3FA8] hover:text-[#1B3FA8] transition-colors disabled:opacity-50">
          {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
          <span className="text-xs mt-1">{label}</span>
        </button>
      </div>
      <input ref={inputRef} type="file" accept="image/*" multiple capture="environment" className="hidden"
        onChange={(e) => handleFiles(e.target.files)} />
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function GutterCleaningForm({ jobId }: { jobId: string }) {
  const [data, setData] = useState<GutterData>(emptyData());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [sending, setSending] = useState(false);
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);
  const [uploadingBefore, setUploadingBefore] = useState(false);
  const [uploadingAfter, setUploadingAfter] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [sendEmail, setSendEmail] = useState("");
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(msg: string, type: "ok" | "err" = "ok") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(() => {
    fetch(`/api/technician/jobs/${jobId}/gutter-cleaning`)
      .then((r) => r.json())
      .then((d) => { if (d.record) setData(fromRecord(d.record)); setLoading(false); })
      .catch(() => setLoading(false));
  }, [jobId]);

  useEffect(() => { load(); }, [load]);

  function update(patch: Partial<GutterData>) {
    setData((prev) => ({ ...prev, ...patch }));
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => save({ ...data, ...patch }), 2000);
  }

  async function save(d: GutterData) {
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { ...d };
      if (d.downspoutCount !== "") payload.downspoutCount = Number(d.downspoutCount);
      else payload.downspoutCount = null;
      if (d.downspoutsBlocked !== "") payload.downspoutsBlocked = Number(d.downspoutsBlocked);
      else payload.downspoutsBlocked = null;
      await fetch(`/api/technician/jobs/${jobId}/gutter-cleaning`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveNow() {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { ...data };
      if (data.downspoutCount !== "") payload.downspoutCount = Number(data.downspoutCount);
      else payload.downspoutCount = null;
      if (data.downspoutsBlocked !== "") payload.downspoutsBlocked = Number(data.downspoutsBlocked);
      else payload.downspoutsBlocked = null;
      await fetch(`/api/technician/jobs/${jobId}/gutter-cleaning`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      showToast("Saved");
    } catch {
      showToast("Save failed", "err");
    } finally {
      setSaving(false);
    }
  }

  async function handleComplete() {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    await handleSaveNow();
    setCompleting(true);
    try {
      const res = await fetch(`/api/technician/jobs/${jobId}/gutter-cleaning`, {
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
    } finally {
      setCompleting(false);
    }
  }

  async function handleSendReport() {
    setSending(true);
    try {
      const res = await fetch(`/api/technician/jobs/${jobId}/gutter-cleaning`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send-report", email: sendEmail }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error ?? "Failed to send", "err");
      } else {
        showToast("Report sent to customer ✓");
        setShowSendModal(false);
      }
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#1B3FA8]" /></div>;
  }

  const isCompleted = !!data.completedAt;

  return (
    <div className="space-y-3 pb-24">
      {/* Status bar */}
      {isCompleted && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-3 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-green-800">Form Completed</p>
            <p className="text-xs text-green-600">
              {new Date(data.completedAt!).toLocaleString("en-US", { timeZone: "America/New_York" })} ET
            </p>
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

      {/* A — Property & Access */}
      <Card title="A — Property & Access">
        <div>
          <Label>Property type</Label>
          <ChoiceRow value={data.propertyType} options={GUTTER_PROPERTY_TYPES} onChange={(v) => update({ propertyType: v })} />
        </div>
        <div>
          <Label>Stories</Label>
          <ChoiceRow value={data.stories} options={GUTTER_STORIES} onChange={(v) => update({ stories: v })} />
        </div>
        <div>
          <Label>Access type (select all that apply)</Label>
          <MultiCheck value={data.accessType} options={GUTTER_ACCESS_TYPES} onChange={(v) => update({ accessType: v })} />
        </div>
        <div>
          <Label>Ladder used</Label>
          <ChoiceRow value={data.ladderUsed} options={GUTTER_LADDERS} onChange={(v) => update({ ladderUsed: v })} />
        </div>
        <div>
          <Label>Safe to work? *</Label>
          <YesNo value={data.safeToWork} onChange={(v) => update({ safeToWork: v })} labelYes="Yes — safe" labelNo="No — unsafe" />
        </div>
        {data.safeToWork === false && (
          <div>
            <Label>Safety notes</Label>
            <TextArea value={data.safetyNotes} onChange={(v) => update({ safetyNotes: v })} placeholder="Describe the safety concern..." />
          </div>
        )}
      </Card>

      {/* B — Initial Assessment */}
      <Card title="B — Initial Roof & Gutter Assessment">
        <div>
          <Label>Overall gutter condition *</Label>
          <ChoiceRow value={data.gutterCondition} options={GUTTER_CONDITIONS} onChange={(v) => update({ gutterCondition: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Total downspouts</Label>
            <TextInput type="number" value={data.downspoutCount} onChange={(v) => update({ downspoutCount: v })} placeholder="e.g. 4" />
          </div>
          <div>
            <Label>Blocked downspouts</Label>
            <TextInput type="number" value={data.downspoutsBlocked} onChange={(v) => update({ downspoutsBlocked: v })} placeholder="e.g. 1" />
          </div>
        </div>
        <div>
          <Label>Debris level *</Label>
          <ChoiceRow value={data.debrisLevel} options={GUTTER_DEBRIS_LEVELS} onChange={(v) => update({ debrisLevel: v })} />
        </div>
        <div>
          <Label>Debris types (select all)</Label>
          <MultiCheck value={data.debrisType} options={GUTTER_DEBRIS_TYPES} onChange={(v) => update({ debrisType: v })} />
        </div>
        <div>
          <Label>Gutter guards present?</Label>
          <YesNo value={data.gutterGuardsPresent} onChange={(v) => update({ gutterGuardsPresent: v })} />
        </div>
        {data.gutterGuardsPresent && (
          <div>
            <Label>Gutter guard condition</Label>
            <TextInput value={data.gutterGuardsCondition} onChange={(v) => update({ gutterGuardsCondition: v })} placeholder="e.g. Good, clogged, damaged" />
          </div>
        )}
        <div>
          <Label>Moisture or mold present?</Label>
          <YesNo value={data.moistureOrMold} onChange={(v) => update({ moistureOrMold: v })} />
        </div>
        <div>
          <Label>Notes</Label>
          <TextArea value={data.beforeNotes} onChange={(v) => update({ beforeNotes: v })} placeholder="Any initial observations..." />
        </div>
      </Card>

      {/* C — Before Photos */}
      <Card title="C — Before Photos *">
        <PhotoStrip
          urls={data.beforePhotos}
          onAdd={(url) => update({ beforePhotos: [...data.beforePhotos, url] })}
          onRemove={(url) => update({ beforePhotos: data.beforePhotos.filter((u) => u !== url) })}
          label="Add photo"
          uploading={uploadingBefore}
        />
        {data.beforePhotos.length === 0 && (
          <p className="text-xs text-red-500">At least 1 before photo required</p>
        )}
      </Card>

      {/* D — Work Performed */}
      <Card title="D — Work Performed">
        <div>
          <Label>Tasks completed (select all) *</Label>
          <MultiCheck value={data.workPerformed} options={GUTTER_WORK_PERFORMED} onChange={(v) => update({ workPerformed: v })} />
        </div>
        <div>
          <Label>Debris disposal</Label>
          <ChoiceRow value={data.debrisDisposal} options={GUTTER_DEBRIS_DISPOSALS} onChange={(v) => update({ debrisDisposal: v })} />
        </div>
        <div>
          <Label>Downspouts checked for obstructions?</Label>
          <YesNo value={data.downspoutsChecked} onChange={(v) => update({ downspoutsChecked: v })} />
        </div>
      </Card>

      {/* E — After Photos */}
      <Card title="E — After Photos *">
        <PhotoStrip
          urls={data.afterPhotos}
          onAdd={(url) => update({ afterPhotos: [...data.afterPhotos, url] })}
          onRemove={(url) => update({ afterPhotos: data.afterPhotos.filter((u) => u !== url) })}
          label="Add photo"
          uploading={uploadingAfter}
        />
        {data.afterPhotos.length === 0 && (
          <p className="text-xs text-red-500">At least 1 after photo required</p>
        )}
      </Card>

      {/* F — Gutter Condition After */}
      <Card title="F — Gutter Condition After">
        <div>
          <Label>Condition after cleaning *</Label>
          <ChoiceRow value={data.conditionAfter} options={GUTTER_CONDITION_AFTERS} onChange={(v) => update({ conditionAfter: v })} />
        </div>
        <div>
          <Label>Downspout flow test *</Label>
          <ChoiceRow value={data.flowTest} options={GUTTER_FLOW_TESTS} onChange={(v) => update({ flowTest: v })} />
        </div>
        <div>
          <Label>Remaining issues (if any)</Label>
          <TextArea value={data.remainingIssues} onChange={(v) => update({ remainingIssues: v })} placeholder="Describe any remaining issues..." />
        </div>
      </Card>

      {/* G — Structural Findings */}
      <Card title="G — Structural Findings">
        <div>
          <Label>Issues found (select all)</Label>
          <MultiCheck value={data.structuralFindings} options={GUTTER_STRUCTURAL_FINDINGS} onChange={(v) => update({ structuralFindings: v })} />
        </div>
        {data.structuralFindings.length > 0 && (
          <>
            <div>
              <Label>Fascia condition</Label>
              <ChoiceRow value={data.fasciaCondition} options={GUTTER_FASCIA_CONDITIONS} onChange={(v) => update({ fasciaCondition: v })} />
            </div>
            <div>
              <Label>Soffit condition</Label>
              <ChoiceRow value={data.soffitCondition} options={GUTTER_SOFFIT_CONDITIONS} onChange={(v) => update({ soffitCondition: v })} />
            </div>
          </>
        )}
        {data.structuralFindings.length === 0 && (
          <p className="text-xs text-gray-400">No structural issues found — select any that apply above.</p>
        )}
      </Card>

      {/* H — Recommendations */}
      <Card title="H — Recommendations">
        <div>
          <Label>Recommended services (select all)</Label>
          <MultiCheck value={data.recommendations} options={GUTTER_RECOMMENDATIONS} onChange={(v) => update({ recommendations: v })} />
        </div>
        <div>
          <Label>Notes</Label>
          <TextArea value={data.recommendationsNotes} onChange={(v) => update({ recommendationsNotes: v })} placeholder="Additional recommendations..." />
        </div>
      </Card>

      {/* I — Customer Communication */}
      <Card title="I — Customer Communication">
        <div>
          <Label>Customer present during service?</Label>
          <YesNo value={data.customerPresent} onChange={(v) => update({ customerPresent: v })} />
        </div>
        <div>
          <Label>Work explained to customer?</Label>
          <YesNo value={data.workExplained} onChange={(v) => update({ workExplained: v })} />
        </div>
        <div>
          <Label>Customer notes</Label>
          <TextArea value={data.customerNotes} onChange={(v) => update({ customerNotes: v })} placeholder="Any comments or concerns from customer..." />
        </div>
      </Card>

      {/* J — Signatures */}
      <Card title="J — Signatures">
        <div>
          <Label>Technician signature</Label>
          {data.technicianSignatureUrl ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-green-600 font-semibold flex-1">
                <Check className="w-4 h-4" /> Signed
              </div>
              <button type="button" onClick={() => update({ technicianSignatureUrl: null })}
                className="text-xs text-red-500 underline">Clear</button>
            </div>
          ) : (
            <SignaturePad onSubmit={async (url) => update({ technicianSignatureUrl: url })} />
          )}
        </div>
        <div>
          <Label>Customer signature</Label>
          {data.customerSignatureUrl ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-green-600 font-semibold flex-1">
                <Check className="w-4 h-4" /> Signed
              </div>
              <button type="button" onClick={() => update({ customerSignatureUrl: null })}
                className="text-xs text-red-500 underline">Clear</button>
            </div>
          ) : (
            <SignaturePad onSubmit={async (url) => update({ customerSignatureUrl: url })} />
          )}
        </div>
      </Card>

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-28 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl text-sm font-semibold shadow-lg ${toast.type === "ok" ? "bg-green-600 text-white" : "bg-red-600 text-white"}`}>
          {toast.msg}
        </div>
      )}

      {/* Send Report Modal */}
      {showSendModal && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50" onClick={() => setShowSendModal(false)}>
          <div className="w-full bg-white rounded-t-3xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-gray-900">Send Report to Customer</h3>
            <p className="text-sm text-gray-500">Enter the customer&apos;s email address to send the PDF report.</p>
            <div>
              <Label>Customer email *</Label>
              <TextInput
                type="email"
                value={sendEmail}
                onChange={setSendEmail}
                placeholder="customer@example.com"
              />
            </div>
            <button
              type="button"
              disabled={!sendEmail.includes("@") || sending}
              onClick={handleSendReport}
              className="w-full flex items-center justify-center gap-2 bg-[#1B3FA8] text-white rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Send Report
            </button>
            <button type="button" onClick={() => setShowSendModal(false)} className="w-full text-sm text-gray-500 py-2">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Fixed action bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 p-3 flex gap-2">
        <button
          type="button"
          onClick={handleSaveNow}
          disabled={saving}
          className="flex-1 flex items-center justify-center gap-1.5 border border-gray-300 text-gray-700 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save
        </button>
        {!isCompleted ? (
          <button
            type="button"
            onClick={handleComplete}
            disabled={completing}
            className="flex-2 flex-1 flex items-center justify-center gap-1.5 bg-[#1B3FA8] text-white rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            {completing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Complete Form
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowSendModal(true)}
            className="flex-2 flex-1 flex items-center justify-center gap-1.5 bg-green-600 text-white rounded-xl py-2.5 text-sm font-semibold"
          >
            <Send className="w-4 h-4" />
            Send Report
          </button>
        )}
      </div>
    </div>
  );
}
