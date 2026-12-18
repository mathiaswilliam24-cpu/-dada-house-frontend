"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft, Building2, MapPin, Bed, Bath, Square, CalendarPlus,
  User, Phone, Mail, Calendar, DollarSign, Plus, Pencil, Trash2,
  Briefcase, Receipt, Key, Settings, Check, X, Loader2, AlertCircle,
  ChevronRight, Clock, FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────
type Tenant = {
  id: string; firstName: string; lastName: string; phone: string; email?: string;
  leaseStart?: string; leaseEnd?: string; monthlyRent?: number; depositPaid?: number;
  notes?: string; isActive: boolean;
};
type Booking = {
  id: string; bookingNumber: string; status: string; preferredDate: string;
  preferredTime?: string; total: number; createdAt: string;
  invoice?: { id: string; total: number; status: string } | null;
};
type AccessCredential = {
  accessType: string; lockboxLocation?: string; parkingInstructions?: string;
  emergencyContact?: string; specialInstructions?: string;
};
type Property = {
  id: string; propertyName?: string; internalRef?: string; propertyType: string;
  address: string; unit?: string; city: string; state: string; zipCode: string;
  sqft?: number; bedrooms?: number; bathrooms?: number; floors?: number;
  hasGarage: boolean; photos: string[]; notes?: string;
  billingName?: string; billingPhone?: string; billingEmail?: string; billingAddress?: string;
  access?: AccessCredential | null;
  tenants: Tenant[]; bookings: Booking[];
};

const TYPE_LABELS: Record<string, string> = {
  SINGLE_FAMILY: "Single-Family", APARTMENT: "Apartment", TOWNHOUSE: "Townhouse",
  CONDO: "Condo", DUPLEX: "Duplex", MULTI_FAMILY: "Multi-Family", OTHER: "Other",
};
const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600", CONFIRMED: "bg-blue-100 text-blue-700",
  IN_PROGRESS: "bg-amber-100 text-amber-700", COMPLETED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-600",
};
const inputCls = "w-full border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:border-[#F97316]/60 bg-white";
const TABS = [
  { key: "overview", label: "Overview",  icon: Building2 },
  { key: "jobs",     label: "Jobs",       icon: Briefcase },
  { key: "invoices", label: "Invoices",   icon: Receipt },
  { key: "tenants",  label: "Tenants",    icon: User },
  { key: "billing",  label: "Billing",    icon: DollarSign },
  { key: "access",   label: "Access",     icon: Key },
];

// ── Tenant Form ───────────────────────────────────────────────────────────────
function TenantForm({ propertyId, tenant, onSave, onCancel }: {
  propertyId: string; tenant?: Tenant; onSave: (t: Tenant) => void; onCancel: () => void;
}) {
  const [form, setForm] = useState({
    firstName: tenant?.firstName ?? "", lastName: tenant?.lastName ?? "",
    phone: tenant?.phone ?? "", email: tenant?.email ?? "",
    notes: tenant?.notes ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true); setError(null);
    const url = tenant ? `/api/pm/properties/${propertyId}/tenants/${tenant.id}` : `/api/pm/properties/${propertyId}/tenants`;
    const method = tenant ? "PATCH" : "POST";
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Error"); setSaving(false); return; }
      onSave(data.tenant);
    } catch { setError("Network error"); setSaving(false); }
  }

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
      <h3 className="font-black text-[#0A1628]">{tenant ? "Edit Tenant" : "Add Tenant"}</h3>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="block text-xs font-bold text-slate-500 mb-1">First Name *</label><input value={form.firstName} onChange={(e) => set("firstName", e.target.value)} className={inputCls} placeholder="John" /></div>
        <div><label className="block text-xs font-bold text-slate-500 mb-1">Last Name *</label><input value={form.lastName} onChange={(e) => set("lastName", e.target.value)} className={inputCls} placeholder="Doe" /></div>
        <div><label className="block text-xs font-bold text-slate-500 mb-1">Phone *</label><input value={form.phone} onChange={(e) => set("phone", e.target.value)} className={inputCls} placeholder="+1 (555) 000-0000" /></div>
        <div><label className="block text-xs font-bold text-slate-500 mb-1">Email</label><input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className={inputCls} placeholder="john@email.com" /></div>
      </div>
      <div><label className="block text-xs font-bold text-slate-500 mb-1">Notes</label><textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} className={inputCls} placeholder="Additional notes…" /></div>
      {error && <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700"><AlertCircle size={13} />{error}</div>}
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-4 py-2 border border-slate-200 text-slate-600 text-sm font-bold rounded-xl hover:bg-slate-50">Cancel</button>
        <button onClick={save} disabled={saving || !form.firstName || !form.lastName || !form.phone} className="flex items-center gap-1.5 px-4 py-2 bg-[#F97316] hover:bg-[#ea6a0a] disabled:opacity-40 text-white text-sm font-black rounded-xl">
          {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Save
        </button>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function PropertyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const propertyId = params.id as string;

  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("overview");
  const [addingTenant, setAddingTenant] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [savingBilling, setSavingBilling] = useState(false);
  const [billing, setBilling] = useState({ billingName: "", billingPhone: "", billingEmail: "", billingAddress: "" });

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/pm/properties/${propertyId}`);
    const data = await res.json();
    if (data.property) {
      setProperty(data.property);
      setBilling({
        billingName:    data.property.billingName    ?? "",
        billingPhone:   data.property.billingPhone   ?? "",
        billingEmail:   data.property.billingEmail   ?? "",
        billingAddress: data.property.billingAddress ?? "",
      });
    }
    setLoading(false);
  }, [propertyId]);

  useEffect(() => { load(); }, [load]);

  async function saveBilling() {
    setSavingBilling(true);
    await fetch(`/api/pm/properties/${propertyId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(billing) });
    setSavingBilling(false);
  }

  async function removeTenant(tenantId: string) {
    if (!confirm("Remove this tenant?")) return;
    await fetch(`/api/pm/properties/${propertyId}/tenants/${tenantId}`, { method: "DELETE" });
    setProperty((p) => p ? { ...p, tenants: p.tenants.filter((t) => t.id !== tenantId) } : p);
  }

  if (loading) return <div className="flex items-center justify-center py-20 text-slate-400 text-sm"><Loader2 size={20} className="animate-spin mr-2" /> Loading…</div>;
  if (!property) return <div className="text-center py-20 text-slate-400">Property not found. <Link href="/pm-portal/properties" className="text-[#F97316] font-bold">Go back</Link></div>;

  const fullAddress = `${property.address}${property.unit ? ` #${property.unit}` : ""}, ${property.city}, ${property.state} ${property.zipCode}`;
  const streetViewUrl = `https://maps.googleapis.com/maps/api/streetview?size=1200x400&location=${encodeURIComponent(fullAddress)}&key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}`;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Back */}
      <Link href="/pm-portal/properties" className="inline-flex items-center gap-1.5 text-slate-400 hover:text-slate-700 text-sm font-semibold transition-colors">
        <ArrowLeft size={15} /> All Properties
      </Link>

      {/* Hero */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="relative h-48">
          <Image src={property.photos?.[0] || streetViewUrl} alt={fullAddress} fill className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <span className="absolute top-4 right-4 bg-black/50 backdrop-blur-sm text-white/80 text-xs font-semibold px-2.5 py-1 rounded-full">
            {TYPE_LABELS[property.propertyType] ?? property.propertyType}
          </span>
          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
            <div>
              <h1 className="text-white font-black text-xl leading-tight">{property.propertyName || property.address}</h1>
              <p className="text-white/60 text-sm mt-0.5">{fullAddress}</p>
            </div>
            <button
              onClick={() => { setTab("jobs"); setAddingTenant(false); }}
              className="shrink-0 flex items-center gap-1.5 bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black text-xs px-4 py-2.5 rounded-xl transition-colors"
            >
              <CalendarPlus size={13} /> Book Service
            </button>
          </div>
        </div>

        {/* Stats bar */}
        <div className="flex flex-wrap gap-x-6 gap-y-2 px-5 py-3 border-t border-slate-100 text-sm text-slate-600">
          {property.bedrooms != null && <span className="flex items-center gap-1.5"><Bed size={13} className="text-slate-400" /> {property.bedrooms} bd</span>}
          {property.bathrooms != null && <span className="flex items-center gap-1.5"><Bath size={13} className="text-slate-400" /> {property.bathrooms} ba</span>}
          {property.sqft && <span className="flex items-center gap-1.5"><Square size={13} className="text-slate-400" /> {property.sqft.toLocaleString()} sq ft</span>}
          {property.internalRef && <span className="flex items-center gap-1.5 text-slate-400 text-xs">Ref: {property.internalRef}</span>}
          <span className="flex items-center gap-1.5"><Briefcase size={13} className="text-slate-400" /> {property.bookings.length} job{property.bookings.length !== 1 ? "s" : ""}</span>
          <span className="flex items-center gap-1.5"><User size={13} className="text-slate-400" /> {property.tenants.length} tenant{property.tenants.length !== 1 ? "s" : ""}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-colors",
              tab === key ? "bg-[#F97316] text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-400"
            )}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* ── Overview ──────────────────────────────────────────────────────────── */}
      {tab === "overview" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-black text-[#0A1628]">Property Details</h2>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            {[
              ["Address",    fullAddress],
              ["Type",       TYPE_LABELS[property.propertyType] ?? property.propertyType],
              ["Bedrooms",   property.bedrooms?.toString() ?? "—"],
              ["Bathrooms",  property.bathrooms?.toString() ?? "—"],
              ["Sq Ft",      property.sqft?.toLocaleString() ?? "—"],
              ["Floors",     property.floors?.toString() ?? "—"],
              ["Garage",     property.hasGarage ? "Yes" : "No"],
              ["Ref",        property.internalRef ?? "—"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">{label}</span>
                <span className="font-semibold text-slate-800">{value}</span>
              </div>
            ))}
          </div>
          {property.notes && (
            <div className="bg-slate-50 rounded-xl p-4 text-sm text-slate-700">
              <p className="font-bold text-slate-500 text-xs mb-1">Notes</p>
              {property.notes}
            </div>
          )}
        </div>
      )}

      {/* ── Jobs ──────────────────────────────────────────────────────────────── */}
      {tab === "jobs" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-black text-[#0A1628]">Jobs</h2>
            <Link href={`/pm-portal/properties?book=${property.id}`} className="flex items-center gap-1.5 bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black text-xs px-4 py-2 rounded-xl transition-colors">
              <Plus size={13} /> New Job
            </Link>
          </div>
          {property.bookings.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl py-12 text-center text-slate-400 text-sm">No jobs yet for this property.</div>
          ) : (
            property.bookings.map((b) => (
              <Link key={b.id} href={`/pm-portal/jobs/${b.id}`} className="block bg-white border border-slate-200 hover:border-[#F97316]/40 rounded-2xl p-4 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-black text-slate-800 text-sm">#{b.bookingNumber}</p>
                    <p className="text-slate-400 text-xs mt-0.5">{new Date(b.preferredDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}{b.preferredTime ? ` · ${b.preferredTime}` : ""}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn("text-xs font-bold px-2.5 py-1 rounded-full", STATUS_COLORS[b.status] ?? "bg-slate-100 text-slate-600")}>{b.status}</span>
                    <span className="font-black text-[#F97316]">${b.total.toFixed(2)}</span>
                    <ChevronRight size={14} className="text-slate-400" />
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      )}

      {/* ── Invoices ──────────────────────────────────────────────────────────── */}
      {tab === "invoices" && (
        <div className="space-y-3">
          <h2 className="font-black text-[#0A1628]">Invoices & Receipts</h2>
          {property.bookings.filter((b) => b.invoice).length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl py-12 text-center text-slate-400 text-sm">No invoices yet for this property.</div>
          ) : (
            property.bookings.filter((b) => b.invoice).map((b) => (
              <Link key={b.id} href={`/pm-portal/invoices/${b.invoice!.id}`} className="block bg-white border border-slate-200 hover:border-[#F97316]/40 rounded-2xl p-4 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-black text-slate-800 text-sm flex items-center gap-1.5"><FileText size={13} className="text-[#F97316]" /> Invoice · Job #{b.bookingNumber}</p>
                    <p className="text-slate-400 text-xs mt-0.5">{new Date(b.preferredDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn("text-xs font-bold px-2.5 py-1 rounded-full", b.invoice!.status === "PAID" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700")}>
                      {b.invoice!.status}
                    </span>
                    <span className="font-black text-[#F97316]">${b.invoice!.total.toFixed(2)}</span>
                    <ChevronRight size={14} className="text-slate-400" />
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      )}

      {/* ── Tenants ───────────────────────────────────────────────────────────── */}
      {tab === "tenants" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-black text-[#0A1628]">Tenants</h2>
            {!addingTenant && !editingTenant && (
              <button onClick={() => setAddingTenant(true)} className="flex items-center gap-1.5 bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black text-xs px-4 py-2 rounded-xl transition-colors">
                <Plus size={13} /> Add Tenant
              </button>
            )}
          </div>

          {addingTenant && (
            <TenantForm
              propertyId={property.id}
              onSave={(t) => { setProperty((p) => p ? { ...p, tenants: [t, ...p.tenants] } : p); setAddingTenant(false); }}
              onCancel={() => setAddingTenant(false)}
            />
          )}

          {editingTenant && (
            <TenantForm
              propertyId={property.id}
              tenant={editingTenant}
              onSave={(t) => { setProperty((p) => p ? { ...p, tenants: p.tenants.map((x) => x.id === t.id ? t : x) } : p); setEditingTenant(null); }}
              onCancel={() => setEditingTenant(null)}
            />
          )}

          {property.tenants.length === 0 && !addingTenant ? (
            <div className="bg-white border border-slate-200 rounded-2xl py-12 text-center text-slate-400 text-sm">No tenants added yet.</div>
          ) : (
            property.tenants.filter((t) => t.id !== editingTenant?.id).map((t) => (
              <div key={t.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-black text-[#0A1628]">{t.firstName} {t.lastName}</p>
                    <div className="flex flex-wrap gap-3 mt-1 text-sm text-slate-500">
                      <span className="flex items-center gap-1"><Phone size={12} /> {t.phone}</span>
                      {t.email && <span className="flex items-center gap-1"><Mail size={12} /> {t.email}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => { setEditingTenant(t); setAddingTenant(false); }} className="p-2 border border-slate-200 hover:border-slate-400 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"><Pencil size={13} /></button>
                    <button onClick={() => removeTenant(t.id)} className="p-2 border border-slate-200 hover:border-red-300 text-slate-400 hover:text-red-500 rounded-lg transition-colors"><Trash2 size={13} /></button>
                  </div>
                </div>
                {t.notes && <p className="text-xs text-slate-400 italic">{t.notes}</p>}
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Billing ───────────────────────────────────────────────────────────── */}
      {tab === "billing" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-black text-[#0A1628]">Billing Contact</h2>
          <p className="text-slate-400 text-sm">Person or company responsible for invoices for this property (may differ from tenant).</p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="block text-xs font-bold text-slate-500 mb-1.5">Billing Name</label><input value={billing.billingName} onChange={(e) => setBilling((b) => ({ ...b, billingName: e.target.value }))} className={inputCls} placeholder="Company or full name" /></div>
            <div><label className="block text-xs font-bold text-slate-500 mb-1.5">Phone</label><input value={billing.billingPhone} onChange={(e) => setBilling((b) => ({ ...b, billingPhone: e.target.value }))} className={inputCls} placeholder="+1 (555) 000-0000" /></div>
            <div><label className="block text-xs font-bold text-slate-500 mb-1.5">Email</label><input type="email" value={billing.billingEmail} onChange={(e) => setBilling((b) => ({ ...b, billingEmail: e.target.value }))} className={inputCls} placeholder="billing@company.com" /></div>
            <div><label className="block text-xs font-bold text-slate-500 mb-1.5">Billing Address</label><input value={billing.billingAddress} onChange={(e) => setBilling((b) => ({ ...b, billingAddress: e.target.value }))} className={inputCls} placeholder="123 Main St, City, NC 12345" /></div>
          </div>
          <div className="flex justify-end">
            <button onClick={saveBilling} disabled={savingBilling} className="flex items-center gap-1.5 bg-[#F97316] hover:bg-[#ea6a0a] disabled:opacity-50 text-white font-black px-6 py-2.5 rounded-xl text-sm transition-colors">
              {savingBilling ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Save Billing Info
            </button>
          </div>
        </div>
      )}

      {/* ── Access ────────────────────────────────────────────────────────────── */}
      {tab === "access" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-black text-[#0A1628]">Access Instructions</h2>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-700">
            Access codes are encrypted and only visible to the assigned technician. Never shared in emails or public reports.
          </div>
          {property.access ? (
            <div className="space-y-3 text-sm">
              {[
                ["Access Type",           property.access.accessType],
                ["Lockbox Location",      property.access.lockboxLocation],
                ["Parking",               property.access.parkingInstructions],
                ["Emergency Contact",     property.access.emergencyContact],
                ["Special Instructions",  property.access.specialInstructions],
              ].filter(([, v]) => v).map(([label, value]) => (
                <div key={label as string} className="flex justify-between gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-500 shrink-0">{label}</span>
                  <span className="font-semibold text-slate-800 text-right">{value}</span>
                </div>
              ))}
              <p className="text-slate-400 text-xs italic">Access codes (if set) are hidden for security — visible only to the assigned technician.</p>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-400 text-sm">No access instructions set. Contact DADA HOUSE to configure access for this property.</div>
          )}
        </div>
      )}
    </div>
  );
}
