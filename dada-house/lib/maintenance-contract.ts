import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";

/**
 * Maintenance plan contract helpers shared by the signing page, the printable contract,
 * the signed-contract PDF and the email sent after signature.
 */

type SystemLike = { propertyId: string | null; nickname: string | null; coolingType: string | null; heatingType: string | null; brand: string | null; model: string | null; age: string | null };
type PropertyLike = { id: string; nickname: string | null; address: string; apt: string | null; city: string; state: string; zipCode: string; systemCount: number };

export type ContractFacts = {
  numberOfSystems: number;
  systemTypes: string[];
  systemMakeModel: string | null;
  properties: PropertyLike[];
  hvacSystems: SystemLike[];
  // Home Maintenance Plan extra fields
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  annualTotal?: number | null;
  membershipNumber?: string | null;
  membershipStartDate?: Date | null;
  renewalDate?: Date | null;
  billingAddress?: unknown;
  agreementVersion?: string | null;
  createdAt?: Date;
  id?: string;
};

export const propertyLine = (p: PropertyLike) => `${p.address}${p.apt ? `, ${p.apt}` : ""}, ${p.city}, ${p.state} ${p.zipCode}`;

function systemLabel(s: SystemLike): string {
  const kind = [s.coolingType, s.heatingType].filter(Boolean).join(" + ");
  const make = [s.brand, s.model].filter(Boolean).join(" ");
  return [s.nickname, kind, make, s.age ? `age ${s.age}` : null].filter(Boolean).join(" · ") || "HVAC system";
}

/** "106 Main St, Jacksonville, NC 28540 — 1 system (Central AC + Gas Furnace)" for each covered address. */
export function describeSystems(c: ContractFacts): string {
  if (c.properties.length) {
    return c.properties.map((p) => {
      const systems = c.hvacSystems.filter((s) => s.propertyId === p.id).map(systemLabel);
      return `${propertyLine(p)} — ${p.systemCount} system${p.systemCount === 1 ? "" : "s"}${systems.length ? ` (${systems.join("; ")})` : ""}`;
    }).join(" | ");
  }
  return [c.systemTypes.join(" + "), c.systemMakeModel].filter(Boolean).join(" · ") || "As listed in this agreement";
}

const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
const fmtD = (d: Date | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" }) : "________";
const fmtP = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

/** Fills the blanks of the plan's contract template ("Number of systems covered: ____", …) with this customer's facts. */
export function fillContractHtml(html: string, c: ContractFacts): string {
  // Legacy HVAC blanks
  let out = html
    .replace(/(Number of systems covered:\s*)_{3,}/i, `$1<strong>${c.numberOfSystems}</strong>`)
    .replace(/(Description of Systems\/Areas Served:\s*)_{3,}/i, `$1<strong>${esc(describeSystems(c))}</strong>`);

  // Home Plan {{PLACEHOLDER}} tokens
  if (out.includes("{{")) {
    const billing = (c.billingAddress && typeof c.billingAddress === "object") ? c.billingAddress as Record<string, unknown> : {};
    const propertyAddr = c.properties.length
      ? propertyLine(c.properties[0])
      : [billing["address"], billing["city"], billing["state"], billing["zip"]].filter(Boolean).join(", ") || "________";

    const tierMap: Record<number, { label: string; profile: string }> = {
      389: { label: "Standard", profile: "1-story · up to 1,500 sq ft · 1-car driveway" },
      589: { label: "Medium",   profile: "2-story · 1,500–2,500 sq ft · 2-car driveway" },
      789: { label: "Large",    profile: "2-story · 2,500–3,500 sq ft · 2-car driveway or more" },
    };
    const tierInfo = c.annualTotal ? (tierMap[c.annualTotal] ?? { label: "Custom", profile: String(billing["homeProfile"] ?? "") }) : { label: "________", profile: "________" };

    const agreementNumber = c.membershipNumber
      ? `HMP-${c.membershipNumber}`
      : c.id ? `HMP-${c.id.slice(-6).toUpperCase()}` : "________";

    const customerName = [c.firstName, c.lastName].filter(Boolean).join(" ") || "________";
    const startDate = fmtD(c.membershipStartDate ?? c.createdAt);
    const endDate   = (() => {
      const base = c.renewalDate ?? (c.membershipStartDate ? new Date(new Date(c.membershipStartDate).setFullYear(new Date(c.membershipStartDate).getFullYear() + 1)) : null);
      return fmtD(base);
    })();

    out = out
      .replace(/\{\{AGREEMENT_NUMBER\}\}/g, esc(agreementNumber))
      .replace(/\{\{AGREEMENT_DATE\}\}/g,   esc(fmtD(c.createdAt)))
      .replace(/\{\{CUSTOMER_NAME\}\}/g,     esc(customerName))
      .replace(/\{\{CUSTOMER_EMAIL\}\}/g,    esc(c.email ?? "________"))
      .replace(/\{\{CUSTOMER_PHONE\}\}/g,    esc(c.phone ?? "________"))
      .replace(/\{\{PROPERTY_ADDRESS\}\}/g,  esc(propertyAddr))
      .replace(/\{\{PLAN_TIER\}\}/g,         esc(tierInfo.label))
      .replace(/\{\{HOME_PROFILE\}\}/g,      esc(tierInfo.profile))
      .replace(/\{\{ANNUAL_PRICE\}\}/g,      c.annualTotal ? esc(fmtP(c.annualTotal)) : "________")
      .replace(/\{\{MEMBERSHIP_NUMBER\}\}/g, esc(c.membershipNumber ?? agreementNumber))
      .replace(/\{\{START_DATE\}\}/g,        esc(startDate))
      .replace(/\{\{END_DATE\}\}/g,          esc(endDate));
  }

  return out;
}

export type PaymentReceipt = {
  amountPaid: number | null;     // dollars
  subtotal: number | null;
  total: number | null;
  invoiceNumber: string | null;
  paidAt: Date | null;
  receiptUrl: string | null;     // Stripe hosted invoice / receipt page
  invoicePdfUrl: string | null;
  periodLabel: string;           // "Annual" | "Monthly"
};

/** The first payment, read from Stripe (never guessed). Falls back to what the contract recorded at activation. */
export async function getPaymentReceipt(c: {
  stripeSubscriptionId: string | null; billingInterval: string | null; paidAt: Date | null;
}): Promise<PaymentReceipt> {
  const base: PaymentReceipt = {
    amountPaid: null, subtotal: null, total: null, invoiceNumber: null, paidAt: c.paidAt, receiptUrl: null, invoicePdfUrl: null,
    periodLabel: c.billingInterval === "monthly" ? "Monthly" : "Annual",
  };
  if (!c.stripeSubscriptionId) return base;
  try {
    const sub = await getStripe().subscriptions.retrieve(c.stripeSubscriptionId, { expand: ["latest_invoice"] });
    const inv = sub.latest_invoice as Stripe.Invoice | null;
    if (!inv || typeof inv === "string") return base;
    const paidTs = inv.status_transitions?.paid_at;
    return {
      ...base,
      amountPaid: inv.amount_paid / 100,
      subtotal: inv.subtotal / 100,
      total: inv.total / 100,
      invoiceNumber: inv.number ?? null,
      paidAt: paidTs ? new Date(paidTs * 1000) : c.paidAt,
      receiptUrl: inv.hosted_invoice_url ?? null,
      invoicePdfUrl: inv.invoice_pdf ?? null,
    };
  } catch (err) {
    console.error("getPaymentReceipt", err);
    return base;
  }
}

export const fmtUsd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
export const fmtDate = (d: Date | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" }) : "—";

/** Statement the customer signs (stored with the signature as evidence). */
export const CONTRACT_SIGNATURE_STATEMENT =
  "I have read and agree to this DADA HOUSE HVAC Maintenance Plan agreement, including the automatic renewal and the recurring credit card payment authorization.";
