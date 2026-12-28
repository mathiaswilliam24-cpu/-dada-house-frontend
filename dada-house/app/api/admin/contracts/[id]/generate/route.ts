import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { logContractEvent } from "@/lib/contracts";
import { ContractStatus } from "@/lib/generated/prisma/client";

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
  const rooms = Array.isArray(fd.flooringRooms) ? fd.flooringRooms as Array<Record<string, unknown>> : [];
  const includedServices = Array.isArray(fd.includedServices) ? (fd.includedServices as string[]).join("\n- ") : "Standard installation";
  const excludedServices = Array.isArray(fd.excludedServices) ? (fd.excludedServices as string[]).join("\n- ") : "None specified";

  const roomsBreakdown = rooms.length > 0
    ? rooms.map((r, i) => {
        const lines: string[] = [`Room ${i + 1}: ${r.roomName ?? "Unnamed"}`];
        lines.push(`  Flooring Type: ${r.flooringType ?? "Not specified"}`);
        if (r.sqft) lines.push(`  Area: ${r.sqft} sq ft`);
        if (r.numSteps) lines.push(`  Steps: ${r.numSteps}`);
        if (r.plankWidth) lines.push(`  Plank: ${r.plankWidth}" W × ${r.plankLength}" L × ${r.thickness}mm thick, ${r.wearLayer} wear layer`);
        if (r.tileDimensions) lines.push(`  Tile Size: ${r.tileDimensions}, Grout: ${r.groutType ?? ""} ${r.groutColor ?? ""}`);
        if (r.gymTileW) lines.push(`  Gym Tile: ${r.gymTileW}"×${r.gymTileL}", ${r.gymThickness}mm, interlocking: ${r.gymInterlocking ? "yes" : "no"}`);
        if (r.installNotes) lines.push(`  Notes: ${r.installNotes}`);
        return lines.join("\n");
      }).join("\n\n")
    : "Room details not specified";

  const materialsList = contract.materials.length > 0
    ? contract.materials.map((m) => `- ${m.materialName}${m.color ? ` (${m.color})` : ""}: qty ${m.quantity} ${m.unit ?? "each"} @ $${Number(m.unitPrice).toFixed(2)} each`).join("\n")
    : "Materials to be specified per Change Order or Material Approval";

  const paymentSchedule = Array.isArray(contract.paymentSchedule) && (contract.paymentSchedule as unknown[]).length > 0
    ? (contract.paymentSchedule as Array<{ description: string; amount: number; dueDate?: string }>)
        .map((p) => `- ${p.description}: $${Number(p.amount).toFixed(2)}${p.dueDate ? ` (due ${p.dueDate})` : ""}`)
        .join("\n")
    : "To be determined";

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

ROOM-BY-ROOM SCOPE:
${roomsBreakdown}

MATERIALS SPECIFIED:
${materialsList}

INCLUDED SERVICES:
- ${includedServices}

EXCLUDED SERVICES (explicitly NOT included in this contract):
- ${excludedServices}

PRICING:
- Labor: $${Number(contract.laborCost).toFixed(2)}
- Materials: $${Number(contract.materialCost).toFixed(2)}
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
3. MATERIALS AND PRODUCTS (list all specified products with dimensions, brand, model if provided)
4. INCLUDED SERVICES (list every included service explicitly)
5. EXCLUDED SERVICES (list every excluded service explicitly — this protects both parties)
6. PROJECT SCHEDULE
7. CONTRACT PRICE AND PAYMENT TERMS (reference the exact payment amounts and trigger events)
8. CHANGE ORDER POLICY (mandatory: any work beyond original scope, any additional damage discovered, any material substitution requires a written, signed Change Order before work proceeds; no verbal authorizations accepted)
9. MATERIAL SUBSTITUTION POLICY (if specified material is unavailable, contractor will present Material Approval form for customer selection before ordering alternative)
10. WORKMANSHIP WARRANTY (specify what is covered, duration, claim process)
11. MANUFACTURER WARRANTY (specify product warranty terms, who registers, who files claims)
12. CUSTOMER RESPONSIBILITIES (furniture removal, pet/child access restriction, climate control, subfloor access)
13. CONTRACTOR RESPONSIBILITIES (surface preparation, cleanup, disposal of old flooring if included)
14. EXISTING CONDITIONS DISCLAIMER (subfloor condition, moisture levels, levelness — hidden damage triggers Change Order)
15. CANCELLATION POLICY
16. GOVERNING LAW AND DISPUTE RESOLUTION (Mediation first, then binding arbitration in Harris County, Texas)
17. SIGNATURE BLOCKS (Customer / Property Owner and Contractor / DADA HOUSE LLC, with date lines)

IMPORTANT RULES:
- Never invent prices, quantities, dimensions, or areas not provided above
- Use ONLY the numbers from the pricing section above — do not calculate or modify them
- Do not invent warranty terms beyond what is specified
- Texas contractor law applies
- Include a note that work cannot begin until this contract is signed by all parties
- Include a note that any modifications to scope require a signed Change Order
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
  const materialsList = contract.materials.length > 0
    ? contract.materials.map((m) => `- ${m.materialName}${m.color ? ` (${m.color})` : ""}: qty ${m.quantity} ${m.unit ?? "each"} @ $${Number(m.unitPrice).toFixed(2)} each`).join("\n")
    : "No materials specified";

  const paymentSchedule = Array.isArray(contract.paymentSchedule) && (contract.paymentSchedule as unknown[]).length > 0
    ? (contract.paymentSchedule as Array<{ description: string; amount: number; dueDate?: string }>)
        .map((p) => `- ${p.description}: $${Number(p.amount).toFixed(2)}${p.dueDate ? ` (due ${p.dueDate})` : ""}`)
        .join("\n")
    : "To be determined";

  return `You are a professional Texas contractor writing a legally structured home-services contract. Generate a complete, professional contract document based on the following project details.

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

SCOPE OF WORK:
${JSON.stringify(contract.formData, null, 2)}

MATERIALS:
${materialsList}

PRICING:
- Labor: $${Number(contract.laborCost).toFixed(2)}
- Materials: $${Number(contract.materialCost).toFixed(2)}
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
3. MATERIALS AND PRODUCTS
4. PROJECT SCHEDULE
5. CONTRACT PRICE AND PAYMENT TERMS
6. CHANGE ORDER POLICY (include: no work beyond original scope without signed Change Order, any additional work discovered during project requires written authorization before proceeding)
7. WORKMANSHIP WARRANTY
8. MANUFACTURER WARRANTY
9. CUSTOMER RESPONSIBILITIES
10. CONTRACTOR RESPONSIBILITIES
11. EXISTING CONDITIONS DISCLAIMER
12. CANCELLATION POLICY
13. LIMITATION OF LIABILITY
14. DISPUTE RESOLUTION (Mediation first, then binding arbitration in Texas)
15. GOVERNING LAW (State of Texas)
16. ENTIRE AGREEMENT
17. SIGNATURE BLOCKS (Customer / Property Owner and Contractor / DADA HOUSE LLC)

IMPORTANT RULES:
- Never invent prices, quantities, or dimensions not provided above
- Use only the numbers from the pricing section above — do not calculate or modify them
- Do not invent warranty terms beyond what is specified
- Texas contractor law applies
- Include a note that work cannot begin until this contract is signed by all parties
- Include a note that any modifications require a signed Change Order`;
}

export async function POST(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"];
  if (!ADMIN_ROLES.includes(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;

  const contract = await db.smartContract.findUnique({
    where: { id },
    include: { lineItems: true, materials: true },
  });
  if (!contract) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OpenAI API key not configured" }, { status: 500 });
  }

  const categories = (contract.categories as string[]) || [];
  const flooring = isFlooringContract(categories);

  const prompt = flooring
    ? buildFlooringPrompt(contract)
    : buildGenericPrompt(contract);

  const openai = getOpenAI();
  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    max_tokens: 4500,
  });

  const contractText = completion.choices[0]?.message?.content ?? "";

  await db.smartContract.update({
    where: { id },
    data: {
      contractText,
      status: ContractStatus.AI_GENERATED,
    },
  });

  await logContractEvent({
    contractId: id,
    eventType: "CONTRACT_AI_GENERATED",
    description: `Contract text generated using AI (GPT-4o) — ${flooring ? "Flooring Agreement" : "General Contract"}`,
    userId: session.user.id,
    userName: session.user.name ?? session.user.email ?? "Admin",
    userRole: session.user.role,
    metadata: { model: "gpt-4o", tokens: completion.usage?.total_tokens, type: flooring ? "flooring" : "generic" },
  });

  return NextResponse.json({ success: true, contractText });
}
