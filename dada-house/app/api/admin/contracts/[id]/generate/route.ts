import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { logContractEvent } from "@/lib/contracts";
import { ContractStatus } from "@/lib/generated/prisma/client";

export const maxDuration = 60;

function getOpenAI() {
  const OpenAI = require("openai");
  return new OpenAI.default({ apiKey: process.env.OPENAI_API_KEY });
}

type Params = { params: Promise<{ id: string }> };

const FLOORING_KEYWORDS = ["flooring", "vinyl", "lvp", "luxury vinyl", "tile", "ceramic", "hardwood", "laminate", "carpet", "staircase", "gym floor", "eva foam", "rubber flooring"];

function isFlooringContract(categories: string[]): boolean {
  return categories.some((c) =>
    FLOORING_KEYWORDS.some((kw) => c.toLowerCase().includes(kw))
  );
}

function buildFlooringPrompt(contract: {
  contractNumber: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  projectAddress: string;
  propertyType: string | null;
  occupancyStatus: string | null;
  projectName: string;
  categories: string[];
  assignedTechName: string | null;
  estimatedStart: Date | null;
  estimatedEnd: Date | null;
  formData: unknown;
  stateCode: string | null;
  materials: Array<{ materialName: string; color: string | null; quantity: number; unit: string | null; unitPrice: unknown }>;
  laborCost: unknown;
  materialCost: unknown;
  equipmentCost: unknown;
  disposalFee: unknown;
  permitFee: unknown;
  discount: unknown;
  subtotal: unknown;
  taxRate: unknown;
  taxAmount: unknown;
  total: unknown;
  paymentSchedule: unknown;
  workmanshipWarrantyMonths: number | null;
  manufacturerWarranty: string | null;
  warrantyExclusions: string | null;
  cancellationTerms: string | null;
}): string {
  const fd = (contract.formData ?? {}) as Record<string, unknown>;
  const governingLaw = (fd.governingLaw as string) || (contract.stateCode === "NC" ? "North Carolina" : "Texas");
  const disputeResolution = (fd.disputeResolution as string) || "Mediation";
  const stateForLaw = governingLaw.includes(" ") ? governingLaw : `the state of ${governingLaw}`;
  const pricingDisplay = (fd.pricingDisplay as string) || "separate";
  const rooms = Array.isArray(fd.flooringRooms) ? fd.flooringRooms as Array<Record<string, unknown>> : [];

  const DEFAULT_INCLUDED = [
    "Existing floor/carpet removal (as specified per room)",
    "Carpet padding and tack strip removal where applicable",
    "Ordinary subfloor preparation and cleaning",
    "Flooring material installation per manufacturer specifications",
    "Transition strips between rooms where needed",
    "Debris removal and final work area cleanup",
    "Labor",
  ];
  const DEFAULT_EXCLUDED = [
    "Baseboard installation, painting, or replacement",
    "Stair riser covering (unless explicitly listed in scope)",
    "Structural subfloor repairs or replacement",
    "Major floor leveling or self-leveling compound (triggers Change Order if discovered)",
    "Mold, mildew, or moisture damage remediation",
    "Electrical or plumbing work of any kind",
    "Furniture moving or storage",
    "Installation in areas not listed in this contract",
    "Any work outside the agreed scope without a signed Change Order",
  ];

  const rawIncluded = Array.isArray(fd.includedServices) ? fd.includedServices as string[] : [];
  const rawExcluded = Array.isArray(fd.excludedServices) ? fd.excludedServices as string[] : [];
  const includedServices = (rawIncluded.length > 0 ? rawIncluded : DEFAULT_INCLUDED).join("\n- ");
  const excludedServices = (rawExcluded.length > 0 ? rawExcluded : DEFAULT_EXCLUDED).join("\n- ");

  const roomsBreakdown = rooms.length > 0
    ? rooms.map((r, i) => {
        const roomName = (r.name || r.roomName || r.roomType || r.flooringType || `Room ${i + 1}`) as string;
        const lines: string[] = [`Room ${i + 1}: ${roomName}`];
        if (r.roomType) lines.push(`  Room Type: ${r.roomType}`);
        if (r.floorLevel) lines.push(`  Floor Level: ${r.floorLevel}`);
        lines.push(`  Flooring Type: ${r.flooringType ?? "Not specified"}`);
        if (r.sqft) lines.push(`  Area: ${r.sqft} sq ft`);
        if (r.existingFlooring) lines.push(`  Existing Flooring: ${r.existingFlooring}${r.removalIncluded ? " (removal included)" : " (removal NOT included)"}`);
        if (r.numSteps) lines.push(`  Steps: ${r.numSteps}`);
        if (r.vpPlankWidth) lines.push(`  Plank: ${r.vpPlankWidth}" W × ${r.vpPlankLength}" L × ${r.vpThickness} thick, ${r.vpWearLayer} wear layer, ${r.vpCoreType ?? ""} core, ${r.vpInstallMethod ?? ""}`);
        if (r.tileWidth) lines.push(`  Tile Size: ${r.tileWidth}"×${r.tileLength}", Grout: ${r.groutType ?? ""} ${r.groutColor ?? ""}, Pattern: ${r.pattern ?? ""}`);
        if (r.gymTileW) lines.push(`  Gym Tile: ${r.gymTileW}"×${r.gymTileL}", ${r.gymThickness} thick, interlocking: ${r.gymInterlocking ? "yes" : "no"}, surface: ${r.gymInstallSurface ?? ""}`);
        if (r.subfloorType) lines.push(`  Subfloor: ${r.subfloorType} — ${r.subfloorCondition ?? ""}`);
        if (r.specialInstructions || r.installNotes) lines.push(`  Notes: ${r.specialInstructions || r.installNotes}`);
        return lines.join("\n");
      }).join("\n\n")
    : `Room-by-room details to be documented on the job work order prior to installation start. Customer and DADA HOUSE shall confirm each room's flooring type, dimensions, and specifications before work begins. Any deviation from verbal agreements or unspecified rooms shall require a signed Change Order before proceeding.`;

  // Read materials from formData.materials (Step 5 wizard data) first; fall back to ContractMaterial table
  const fmMaterials = Array.isArray(fd.materials) ? fd.materials as Array<Record<string, unknown>> : [];
  const activeMaterials: Array<Record<string, unknown>> = fmMaterials.length > 0
    ? fmMaterials
    : contract.materials.map((m) => ({
        name: m.materialName, manufacturer: null, brand: null, model: null, sku: null,
        color: m.color, dimensions: null, thickness: null, quantity: m.quantity,
        unit: m.unit, unitPrice: m.unitPrice, totalPrice: null, notes: null, providedBy: null,
      }));

  const materialsList = activeMaterials.length > 0
    ? activeMaterials.map((m) => {
        const name = ((m.name || m.materialName || "Unknown Material") as string);
        const parts: string[] = [`- ${name}`];
        if (m.manufacturer || m.brand) parts[0] += ` (${[m.brand, m.manufacturer].filter(Boolean).join(" / ")})`;
        if (m.color) parts.push(`  Color: ${m.color}`);
        if (m.model || m.sku) parts.push(`  Model/SKU: ${[m.model, m.sku].filter(Boolean).join(" | ")}`);
        if (m.dimensions) parts.push(`  Dimensions: ${m.dimensions}`);
        if (m.thickness) parts.push(`  Thickness: ${m.thickness}`);
        const qty = Number(m.quantity) || 1;
        const unit = (m.unit as string) || "each";
        const price = Number(m.unitPrice) || 0;
        const total = m.totalPrice ? Number(m.totalPrice) : qty * price;
        parts.push(`  Qty: ${qty} ${unit} @ $${price.toFixed(2)} each = $${total.toFixed(2)}`);
        if (m.providedBy) parts.push(`  Provided by: ${m.providedBy}`);
        if (m.notes) parts.push(`  Notes: ${m.notes}`);
        return parts.join("\n");
      }).join("\n\n")
    : "Materials to be specified per Change Order or Material Approval. No specific products provided at this time.";

  // Use effective material cost from formData materials if DB field is 0
  const computedMatCost = activeMaterials.reduce((s, m) => {
    const qty = Number(m.quantity) || 1;
    const price = Number(m.unitPrice) || 0;
    return s + (m.totalPrice ? Number(m.totalPrice) : qty * price);
  }, 0);
  const effectiveMaterialCost = Number(contract.materialCost) > 0 ? contract.materialCost : computedMatCost;

  const total = Number(contract.total);
  const paymentSchedule = Array.isArray(contract.paymentSchedule) && (contract.paymentSchedule as unknown[]).length > 0
    ? (contract.paymentSchedule as Array<{ description: string; amount: number; dueDate?: string }>)
        .map((p) => `- ${p.description}: $${Number(p.amount).toFixed(2)}${p.dueDate ? ` (due ${p.dueDate})` : ""}`)
        .join("\n")
    : `⚠ PAYMENT SCHEDULE REQUIRED BEFORE SIGNING — standard schedule below (adjust if agreed otherwise):
- Deposit (30% upon contract signing): $${(total * 0.30).toFixed(2)}
- Progress Payment (50% when materials delivered / work begins): $${(total * 0.50).toFixed(2)}
- Final Payment (20% upon project completion and customer walk-through): $${(total * 0.20).toFixed(2)}
NOTE: Customer must initial the payment schedule before this contract is considered executed.`;

  return `You are a professional Texas licensed contractor writing a legally structured flooring installation contract. Generate a complete, professional FLOORING INSTALLATION & REPLACEMENT AGREEMENT based on the following project details.

CONTRACT DETAILS:
- Contract Number: ${contract.contractNumber}
- Date: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
- Customer: ${contract.customerName}
- Customer Email: ${contract.customerEmail ?? "Not provided"}
- Customer Phone: ${contract.customerPhone ?? "Not provided"}
- Property Address: ${contract.projectAddress}
- Property Type: ${contract.propertyType ?? "Residential"}
- Occupancy: ${contract.occupancyStatus ?? "Owner Occupied"}

PROJECT:
- Project Name: ${contract.projectName}
- Flooring Types: ${(contract.categories || []).join(", ")}
- Assigned Technician: ${contract.assignedTechName ?? "To be assigned"}
- Projected Start: ${contract.estimatedStart ? new Date(contract.estimatedStart).toLocaleDateString() : "To be scheduled"}
- Projected Completion: ${contract.estimatedEnd ? new Date(contract.estimatedEnd).toLocaleDateString() : "To be scheduled"}
${fd.projectDescription ? `- Scope Overview: ${fd.projectDescription}` : ""}
${fd.specialInstructions ? `- Special Access / Notes: ${fd.specialInstructions}` : ""}

ROOM-BY-ROOM SCOPE:
${roomsBreakdown}

MATERIALS SPECIFIED:
${materialsList}

INCLUDED SERVICES:
- ${includedServices}

EXCLUDED SERVICES (explicitly NOT included in this contract):
- ${excludedServices}

PRICING DISPLAY MODE: ${pricingDisplay === "combined" ? "COMBINED — show Labor and Materials as one single line item called 'Labor & Materials'" : "SEPARATE — show Labor and Materials as two distinct line items"}

PRICING:
${pricingDisplay === "combined"
  ? `- Labor & Materials: $${(Number(contract.laborCost) + Number(effectiveMaterialCost)).toFixed(2)}`
  : `- Labor: $${Number(contract.laborCost).toFixed(2)}\n- Materials: $${Number(effectiveMaterialCost).toFixed(2)}`}
- Equipment: $${Number(contract.equipmentCost).toFixed(2)}
- Disposal: $${Number(contract.disposalFee).toFixed(2)}
- Permit Fees: $${Number(contract.permitFee).toFixed(2)}
- Discount: -$${Number(contract.discount).toFixed(2)}
- Subtotal: $${Number(contract.subtotal).toFixed(2)}
- Tax (${Number(contract.taxRate)}%): $${Number(contract.taxAmount).toFixed(2)}
- TOTAL: $${Number(contract.total).toFixed(2)}

PAYMENT SCHEDULE:
${paymentSchedule}

WARRANTY:
- Workmanship Warranty: ${contract.workmanshipWarrantyMonths ? `${contract.workmanshipWarrantyMonths} months` : "90 days"} from installation completion date
- Manufacturer Warranty: ${contract.manufacturerWarranty ?? "Per manufacturer terms — customer retains all original packaging and receipts"}
- Warranty Exclusions: ${contract.warrantyExclusions ?? "Normal wear and tear, water damage from flooding or leaks not caused by installation, damage from moving furniture, pet damage, or modifications by others"}

CANCELLATION TERMS:
${contract.cancellationTerms ?? "Customer may cancel within 3 business days of signing for a full refund of any deposit. After 3 days, a cancellation fee of 20% of the contract total applies to cover preparation costs including material ordering and scheduling."}

Write the full contract as plain text with these clearly labeled sections:
1. PARTIES AND PROPERTY
2. SCOPE OF WORK (include the room-by-room breakdown with flooring type and area for each room)
3. MATERIALS AND PRODUCTS (list ALL specified products with brand, model, SKU, dimensions, color, quantity and unit price — do not omit any material that was provided above)
4. INCLUDED SERVICES (list every included service explicitly)
5. EXCLUDED SERVICES (list every excluded service explicitly — this protects both parties)
6. PROJECT SCHEDULE
7. CONTRACT PRICE AND PAYMENT TERMS (reference the exact payment amounts and trigger events)
8. CHANGE ORDER POLICY (mandatory: any work beyond original scope, any additional damage discovered, any material substitution requires a written, signed Change Order before work proceeds; no verbal authorizations accepted)
9. MATERIAL SUBSTITUTION POLICY (if specified material is unavailable, DADA HOUSE will present a Material Approval form for customer selection before ordering an alternative)
10. WORKMANSHIP WARRANTY — USE EXACTLY the duration from the WARRANTY section above: ${contract.workmanshipWarrantyMonths ? `${contract.workmanshipWarrantyMonths} months` : "90 days"} — do NOT change this number under any circumstances
11. MANUFACTURER WARRANTY (specify product warranty terms, who registers, who files claims)
12. CUSTOMER RESPONSIBILITIES (furniture removal, pet/child access restriction, climate control, subfloor access)
13. DADA HOUSE RESPONSIBILITIES (surface preparation, cleanup, disposal of old flooring if included)
14. EXISTING CONDITIONS DISCLAIMER (subfloor condition, moisture levels, levelness — hidden damage triggers Change Order)
15. CANCELLATION POLICY — USE EXACTLY this text: "${contract.cancellationTerms ?? "Customer may cancel within 3 business days of signing for a full refund of any deposit. After 3 days, a cancellation fee of 20% of the contract total applies to cover preparation costs including material ordering and scheduling."}"
16. SIGNATURE BLOCKS — format EXACTLY as follows, two blocks separated by a blank line:

**Customer / Property Owner:**
Signature: _________________________
Date: _____________________________

**DADA HOUSE LLC:**
Date: _____________________________

(Note: "DADA HOUSE LLC" is already the company's legal signature — do NOT add a Signature line on DADA HOUSE LLC's block. Only the customer signs; DADA HOUSE LLC countersigns with date only.)

CRITICAL LANGUAGE RULE — STRICTLY ENFORCED:
- NEVER use the word "contractor" or "Contractor" anywhere in the contract
- Always write "DADA HOUSE" or "DADA HOUSE LLC" instead
- Example: instead of "The contractor shall..." write "DADA HOUSE shall..."
- Example: instead of "Contractor Responsibilities" write "DADA HOUSE Responsibilities"
- This rule applies to every single sentence, section heading, and clause in the document

IMPORTANT RULES:
- Never invent prices, quantities, dimensions, or areas not provided above
- Use ONLY the numbers from the pricing section above — do not calculate or modify them
- Do not invent warranty terms beyond what is specified
- ${stateForLaw} law applies
- Include this exact note at the end of the contract (before signatures): "Note: Work cannot begin until this contract is signed. Any modifications to the scope require a signed Change Order."
- In Section 3, list EVERY material from the MATERIALS SPECIFIED section above with its full details
- In Section 5, explicitly list each excluded service so the customer cannot later claim it was implied
- Keep the tone professional but plain-language (avoid excessive legalese)`;
}

function buildGenericPrompt(contract: {
  contractNumber: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  projectAddress: string;
  propertyType: string | null;
  occupancyStatus: string | null;
  projectName: string;
  categories: string[];
  assignedTechName: string | null;
  estimatedStart: Date | null;
  estimatedEnd: Date | null;
  formData: unknown;
  stateCode: string | null;
  materials: Array<{ materialName: string; color: string | null; quantity: number; unit: string | null; unitPrice: unknown }>;
  laborCost: unknown;
  materialCost: unknown;
  equipmentCost: unknown;
  disposalFee: unknown;
  permitFee: unknown;
  discount: unknown;
  subtotal: unknown;
  taxRate: unknown;
  taxAmount: unknown;
  total: unknown;
  paymentSchedule: unknown;
  workmanshipWarrantyMonths: number | null;
  manufacturerWarranty: string | null;
  warrantyExclusions: string | null;
  cancellationTerms: string | null;
}): string {
  const fd = (contract.formData ?? {}) as Record<string, unknown>;
  const governingLaw = (fd.governingLaw as string) || (contract.stateCode === "NC" ? "North Carolina" : "Texas");
  const disputeResolution = (fd.disputeResolution as string) || "Mediation";
  const stateForLaw = governingLaw.includes(" ") ? governingLaw : `the state of ${governingLaw}`;
  const pricingDisplay = (fd.pricingDisplay as string) || "separate";

  const fmMaterials = Array.isArray(fd.materials) ? fd.materials as Array<Record<string, unknown>> : [];
  const activeMaterials: Array<Record<string, unknown>> = fmMaterials.length > 0
    ? fmMaterials
    : contract.materials.map((m) => ({
        name: m.materialName, manufacturer: null, brand: null, model: null, sku: null,
        color: m.color, dimensions: null, thickness: null, quantity: m.quantity,
        unit: m.unit, unitPrice: m.unitPrice, totalPrice: null, notes: null, providedBy: null,
      }));

  const materialsList = activeMaterials.length > 0
    ? activeMaterials.map((m) => {
        const name = ((m.name || m.materialName || "Unknown Material") as string);
        const parts: string[] = [`- ${name}`];
        if (m.manufacturer || m.brand) parts[0] += ` (${[m.brand, m.manufacturer].filter(Boolean).join(" / ")})`;
        if (m.color) parts.push(`  Color: ${m.color}`);
        if (m.model || m.sku) parts.push(`  Model/SKU: ${[m.model, m.sku].filter(Boolean).join(" | ")}`);
        if (m.dimensions) parts.push(`  Dimensions: ${m.dimensions}`);
        const qty = Number(m.quantity) || 1;
        const unit = (m.unit as string) || "each";
        const price = Number(m.unitPrice) || 0;
        const total = m.totalPrice ? Number(m.totalPrice) : qty * price;
        parts.push(`  Qty: ${qty} ${unit} @ $${price.toFixed(2)} each = $${total.toFixed(2)}`);
        if (m.notes) parts.push(`  Notes: ${m.notes}`);
        return parts.join("\n");
      }).join("\n\n")
    : "No materials specified";

  const computedMatCost = activeMaterials.reduce((s, m) => {
    const qty = Number(m.quantity) || 1;
    const price = Number(m.unitPrice) || 0;
    return s + (m.totalPrice ? Number(m.totalPrice) : qty * price);
  }, 0);
  const effectiveMaterialCost = Number(contract.materialCost) > 0 ? contract.materialCost : computedMatCost;

  const paymentSchedule = Array.isArray(contract.paymentSchedule) && (contract.paymentSchedule as unknown[]).length > 0
    ? (contract.paymentSchedule as Array<{ description: string; amount: number; dueDate?: string }>)
        .map((p) => `- ${p.description}: $${Number(p.amount).toFixed(2)}${p.dueDate ? ` (due ${p.dueDate})` : ""}`)
        .join("\n")
    : `⚠ PAYMENT SCHEDULE REQUIRED BEFORE SIGNING — standard schedule below (adjust if agreed otherwise):
- Deposit (30% upon contract signing): $${(Number(contract.total) * 0.30).toFixed(2)}
- Progress Payment (50% when materials delivered / work begins): $${(Number(contract.total) * 0.50).toFixed(2)}
- Final Payment (20% upon project completion and customer walk-through): $${(Number(contract.total) * 0.20).toFixed(2)}
NOTE: Customer must initial the payment schedule before this contract is considered executed.`;

  return `You are a professional DADA HOUSE LLC representative writing a legally structured home-services contract. Generate a complete, professional contract document based on the following project details.

CONTRACT DETAILS:
- Contract Number: ${contract.contractNumber}
- Date: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
- Customer: ${contract.customerName}
- Customer Email: ${contract.customerEmail ?? "Not provided"}
- Customer Phone: ${contract.customerPhone ?? "Not provided"}
- Property Address: ${contract.projectAddress}
- Property Type: ${contract.propertyType ?? "Residential"}
- Occupancy: ${contract.occupancyStatus ?? "Owner Occupied"}

PROJECT:
- Project Name: ${contract.projectName}
- Service Types: ${(contract.categories || []).join(", ")}
- Assigned Technician: ${contract.assignedTechName ?? "To be assigned"}
- Projected Start: ${contract.estimatedStart ? new Date(contract.estimatedStart).toLocaleDateString() : "To be scheduled"}
- Projected Completion: ${contract.estimatedEnd ? new Date(contract.estimatedEnd).toLocaleDateString() : "To be scheduled"}
${fd.projectDescription ? `- Scope Overview: ${fd.projectDescription}` : ""}
${fd.specialInstructions ? `- Special Access / Notes: ${fd.specialInstructions}` : ""}

SCOPE OF WORK:
${JSON.stringify(fd.workSpecs ?? {}, null, 2)}

MATERIALS:
${materialsList}

PRICING DISPLAY MODE: ${pricingDisplay === "combined" ? "COMBINED — show Labor and Materials as one single line item called 'Labor & Materials'" : "SEPARATE — show Labor and Materials as two distinct line items"}

PRICING:
${pricingDisplay === "combined"
  ? `- Labor & Materials: $${(Number(contract.laborCost) + Number(effectiveMaterialCost)).toFixed(2)}`
  : `- Labor: $${Number(contract.laborCost).toFixed(2)}\n- Materials: $${Number(effectiveMaterialCost).toFixed(2)}`}
- Equipment: $${Number(contract.equipmentCost).toFixed(2)}
- Disposal: $${Number(contract.disposalFee).toFixed(2)}
- Permit Fees: $${Number(contract.permitFee).toFixed(2)}
- Discount: -$${Number(contract.discount).toFixed(2)}
- Subtotal: $${Number(contract.subtotal).toFixed(2)}
- Tax (${Number(contract.taxRate)}%): $${Number(contract.taxAmount).toFixed(2)}
- TOTAL: $${Number(contract.total).toFixed(2)}

PAYMENT SCHEDULE:
${paymentSchedule}

WARRANTY:
- Workmanship Warranty: ${contract.workmanshipWarrantyMonths ? `${contract.workmanshipWarrantyMonths} months` : "1 year"}
- Manufacturer Warranty: ${contract.manufacturerWarranty ?? "Per manufacturer terms"}
- Warranty Exclusions: ${contract.warrantyExclusions ?? "Normal wear and tear, damage caused by others"}

CANCELLATION TERMS:
${contract.cancellationTerms ?? "Customer may cancel within 3 business days of signing for a full refund of any deposit. After 3 days, a cancellation fee of 20% of the contract total applies to cover preparation costs."}

Write the full contract as plain text with these clearly labeled sections:
1. PARTIES AND PROPERTY
2. SCOPE OF WORK
3. MATERIALS AND PRODUCTS (list ALL materials with brand, model, color, dimensions, quantity and unit price)
4. PROJECT SCHEDULE
5. CONTRACT PRICE AND PAYMENT TERMS
6. CHANGE ORDER POLICY (include: no work beyond original scope without signed Change Order, any additional work discovered during project requires written authorization before proceeding)
7. WORKMANSHIP WARRANTY — USE EXACTLY the duration from the WARRANTY section above: ${contract.workmanshipWarrantyMonths ? `${contract.workmanshipWarrantyMonths} months` : "1 year"} — do NOT change this number
8. MANUFACTURER WARRANTY
9. CUSTOMER RESPONSIBILITIES
10. DADA HOUSE RESPONSIBILITIES
11. EXISTING CONDITIONS DISCLAIMER
12. CANCELLATION POLICY — USE EXACTLY this text: "${contract.cancellationTerms ?? "Customer may cancel within 3 business days of signing for a full refund of any deposit. After 3 days, a cancellation fee of 20% of the contract total applies to cover preparation costs."}"
13. LIMITATION OF LIABILITY
14. ENTIRE AGREEMENT
15. SIGNATURE BLOCKS — format EXACTLY as follows, two blocks separated by a blank line:

**Customer / Property Owner:**
Signature: _________________________
Date: _____________________________

**DADA HOUSE LLC:**
Date: _____________________________

(Note: "DADA HOUSE LLC" is already the company's legal signature — do NOT add a Signature line on DADA HOUSE LLC's block. Only the customer signs; DADA HOUSE LLC countersigns with date only.)

CRITICAL LANGUAGE RULE — STRICTLY ENFORCED:
- NEVER use the word "contractor" or "Contractor" anywhere in the contract
- Always write "DADA HOUSE" or "DADA HOUSE LLC" instead
- Example: instead of "The contractor shall..." write "DADA HOUSE shall..."
- Example: instead of "Contractor Responsibilities" write "DADA HOUSE Responsibilities"
- This rule applies to every single sentence, section heading, and clause in the document

IMPORTANT RULES:
- Never invent prices, quantities, or dimensions not provided above
- Use only the numbers from the pricing section above — do not calculate or modify them
- Do not invent warranty terms beyond what is specified
- ${stateForLaw} law applies
- In Section 3, list EVERY material from the MATERIALS section above with its full details
- Include this exact note at the end of the contract (before signatures): "Note: Work cannot begin until this contract is signed. Any modifications to the scope require a signed Change Order."`;
}

function fixWarrantyDuration(text: string, warrantyMonths: number | null): string {
  if (!warrantyMonths || warrantyMonths === 12) return text;
  const correct = `${warrantyMonths} months`;
  // Target only the WORKMANSHIP WARRANTY section to avoid touching manufacturer warranty
  return text.replace(
    /(\bWORKMANSHIP WARRANTY\b[\s\S]*?)(?=\n\d+\.\s+[A-Z]|\n##|\n###|$)/gi,
    (section) =>
      section
        .replace(/\b12[\s-]?months?\b/gi, correct)
        .replace(/\bone[\s-]?\(?1\)?[\s-]?year\b/gi, correct)
        .replace(/\b1[\s-]?year\b/gi, correct)
        .replace(/\btwelve[\s-]?months?\b/gi, correct)
        .replace(/\b12-month\b/gi, `${warrantyMonths}-month`)
  );
}

function postProcessContract(text: string): string {
  return text
    // Replace "contractor" / "Contractor" but NOT "subcontractor" / "general contractor" compound words
    .replace(/\bThe [Cc]ontractor\b/g, "DADA HOUSE")
    .replace(/\bthe [Cc]ontractor\b/g, "DADA HOUSE")
    .replace(/\b[Cc]ontractor shall\b/g, "DADA HOUSE shall")
    .replace(/\b[Cc]ontractor will\b/g, "DADA HOUSE will")
    .replace(/\b[Cc]ontractor is\b/g, "DADA HOUSE is")
    .replace(/\b[Cc]ontractor agrees\b/g, "DADA HOUSE agrees")
    .replace(/\b[Cc]ontractor may\b/g, "DADA HOUSE may")
    .replace(/\b[Cc]ontractor must\b/g, "DADA HOUSE must")
    .replace(/\b[Cc]ontractor has\b/g, "DADA HOUSE has")
    .replace(/\b[Cc]ontractor provides\b/g, "DADA HOUSE provides")
    .replace(/\b[Cc]ontractor Responsibilities\b/g, "DADA HOUSE Responsibilities")
    .replace(/\b[Cc]ontractor's [Rr]esponsibilities\b/g, "DADA HOUSE Responsibilities")
    .replace(/\b[Cc]ontractor's\b/g, "DADA HOUSE's")
    // Strip any Governing Law / Dispute Resolution section GPT adds
    .replace(/\n+#{0,3}\s*\d{0,2}\.?\s*GOVERNING LAW[^\n]*\n[\s\S]*?(?=\n#{0,3}\s*\d{1,2}\.|$)/gi, "\n")
    .replace(/\n+#{0,3}\s*\d{0,2}\.?\s*DISPUTE RESOLUTION[^\n]*\n[\s\S]*?(?=\n#{0,3}\s*\d{1,2}\.|$)/gi, "\n")
    // Collapse excess blank lines from removals
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function runGeneration(id: string, userId: string, userName: string, userRole: string) {
  const contract = await db.smartContract.findUnique({
    where: { id },
    include: { lineItems: true, materials: true },
  });
  if (!contract) return { error: "Not found" };
  if (!process.env.OPENAI_API_KEY) return { error: "OpenAI API key not configured" };

  const categories = (contract.categories as string[]) || [];
  const flooring = isFlooringContract(categories);
  const prompt = flooring ? buildFlooringPrompt(contract) : buildGenericPrompt(contract);

  const openai = getOpenAI();
  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    max_tokens: 4500,
  });

  const contractText = fixWarrantyDuration(
    postProcessContract(completion.choices[0]?.message?.content ?? ""),
    contract.workmanshipWarrantyMonths
  );

  await db.smartContract.update({
    where: { id },
    data: { contractText, status: ContractStatus.AI_GENERATED },
  });

  await logContractEvent({
    contractId: id,
    eventType: "CONTRACT_AI_GENERATED",
    description: `Contract text generated using AI (GPT-4o) — ${flooring ? "Flooring Agreement" : "General Contract"}`,
    userId,
    userName,
    userRole,
    metadata: { model: "gpt-4o", tokens: completion.usage?.total_tokens, type: flooring ? "flooring" : "generic" },
  });

  return { success: true, contractText };
}

export async function POST(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"];
  if (!ADMIN_ROLES.includes(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const result = await runGeneration(id, session.user.id, session.user.name ?? session.user.email ?? "Admin", session.user.role);
  if (result.error) return NextResponse.json({ error: result.error }, { status: result.error === "Not found" ? 404 : 500 });
  return NextResponse.json(result);
}

// GET — triggers regeneration directly from browser URL bar (admin only), then redirects back
export async function GET(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.redirect(new URL("/auth/login", req.url));
  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"];
  if (!ADMIN_ROLES.includes(session.user.role)) return NextResponse.redirect(new URL("/admin", req.url));

  const { id } = await params;
  const result = await runGeneration(id, session.user.id, session.user.name ?? session.user.email ?? "Admin", session.user.role);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.redirect(new URL(`/admin/contracts/${id}`, req.url));
}
