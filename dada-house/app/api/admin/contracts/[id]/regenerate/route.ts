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

function isFlooring(categories: string[]): boolean {
  return categories.some((c) => FLOORING_KEYWORDS.some((kw) => c.toLowerCase().includes(kw)));
}

export async function GET(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user) return NextResponse.redirect(new URL("/auth/login", req.url));
  const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "DISPATCHER"];
  if (!ADMIN_ROLES.includes(session.user.role)) return NextResponse.redirect(new URL("/admin", req.url));

  const { id } = await params;

  try {
  const contract = await db.smartContract.findUnique({
    where: { id },
    include: { lineItems: true, materials: true },
  });
  if (!contract) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: "OpenAI key missing" }, { status: 500 });

  // Build prompt inline (same logic as generate route)
  const fd = (contract.formData ?? {}) as Record<string, unknown>;
  const categories = (contract.categories as string[]) || [];
  const governingLaw = (fd.governingLaw as string) || (contract.stateCode === "NC" ? "North Carolina" : "Texas");
  const stateForLaw = governingLaw.includes(" ") ? governingLaw : `the state of ${governingLaw}`;
  const pricingDisplay = (fd.pricingDisplay as string) || "separate";
  const disputeResolution = (fd.disputeResolution as string) || "Mediation";

  const fmMaterials = Array.isArray(fd.materials) ? fd.materials as Array<Record<string, unknown>> : [];
  const activeMaterials: Array<Record<string, unknown>> = fmMaterials.length > 0
    ? fmMaterials
    : contract.materials.map((m) => ({ name: m.materialName, brand: null, model: null, sku: null, color: m.color, quantity: m.quantity, unit: m.unit, unitPrice: m.unitPrice, totalPrice: null }));

  const materialsList = activeMaterials.length > 0
    ? activeMaterials.map((m) => {
        const name = (m.name || m.materialName || "Unknown") as string;
        const parts = [`- ${name}`];
        if (m.brand || m.manufacturer) parts[0] += ` (${[m.brand, m.manufacturer].filter(Boolean).join(" / ")})`;
        if (m.color) parts.push(`  Color: ${m.color}`);
        if (m.model || m.sku) parts.push(`  Model/SKU: ${[m.model, m.sku].filter(Boolean).join(" | ")}`);
        const qty = Number(m.quantity) || 1;
        const price = Number(m.unitPrice) || 0;
        const total = m.totalPrice ? Number(m.totalPrice) : qty * price;
        parts.push(`  Qty: ${qty} ${(m.unit as string) || "each"} @ $${price.toFixed(2)} = $${total.toFixed(2)}`);
        if (m.notes) parts.push(`  Notes: ${m.notes}`);
        return parts.join("\n");
      }).join("\n\n")
    : "No materials specified";

  const computedMatCost = activeMaterials.reduce((s, m) => {
    const qty = Number(m.quantity) || 1;
    const price = Number(m.unitPrice) || 0;
    return s + (m.totalPrice ? Number(m.totalPrice) : qty * price);
  }, 0);
  const effectiveMaterialCost = Number(contract.materialCost) > 0 ? Number(contract.materialCost) : computedMatCost;

  const total = Number(contract.total);
  const paymentSchedule = Array.isArray(contract.paymentSchedule) && (contract.paymentSchedule as unknown[]).length > 0
    ? (contract.paymentSchedule as Array<{ description: string; amount: number; dueDate?: string }>)
        .map((p) => `- ${p.description}: $${Number(p.amount).toFixed(2)}${p.dueDate ? ` (due ${p.dueDate})` : ""}`)
        .join("\n")
    : `⚠ PAYMENT SCHEDULE REQUIRED BEFORE SIGNING:\n- Deposit (30%): $${(total * 0.30).toFixed(2)}\n- Progress (50%): $${(total * 0.50).toFixed(2)}\n- Final (20%): $${(total * 0.20).toFixed(2)}\nNOTE: Customer must initial before contract is executed.`;

  const pricingLines = pricingDisplay === "combined"
    ? `- Labor & Materials: $${(Number(contract.laborCost) + effectiveMaterialCost).toFixed(2)}`
    : `- Labor: $${Number(contract.laborCost).toFixed(2)}\n- Materials: $${effectiveMaterialCost.toFixed(2)}`;

  // Room breakdown for flooring
  const rooms = Array.isArray(fd.flooringRooms) ? fd.flooringRooms as Array<Record<string, unknown>> : [];
  const roomsBreakdown = rooms.length > 0
    ? rooms.map((r, i) => {
        const roomName = (r.name || r.roomName || r.roomType || r.flooringType || `Room ${i + 1}`) as string;
        const lines = [`Room ${i + 1}: ${roomName}`];
        if (r.roomType) lines.push(`  Room Type: ${r.roomType}`);
        if (r.floorLevel) lines.push(`  Floor Level: ${r.floorLevel}`);
        if (r.flooringType) lines.push(`  Flooring: ${r.flooringType}`);
        if (r.sqft) lines.push(`  Area: ${r.sqft} sq ft`);
        if (r.existingFlooring) lines.push(`  Existing: ${r.existingFlooring}${r.removalIncluded ? " (removal included)" : ""}`);
        if (r.vpPlankWidth) lines.push(`  Plank: ${r.vpPlankWidth}"W × ${r.vpPlankLength}"L × ${r.vpThickness}, ${r.vpWearLayer} wear`);
        if (r.tileWidth) lines.push(`  Tile: ${r.tileWidth}"×${r.tileLength}", Grout: ${r.groutType ?? ""} ${r.groutColor ?? ""}`);
        if (r.gymTileW) lines.push(`  Gym Tile: ${r.gymTileW}"×${r.gymTileL}", ${r.gymThickness}, interlocking: ${r.gymInterlocking ? "yes" : "no"}`);
        if (r.specialInstructions) lines.push(`  Notes: ${r.specialInstructions}`);
        return lines.join("\n");
      }).join("\n\n")
    : "Room details to be confirmed per job work order before installation begins.";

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
    "Structural subfloor repairs or replacement",
    "Major floor leveling or self-leveling compound",
    "Mold, mildew, or moisture damage remediation",
    "Electrical or plumbing work of any kind",
    "Furniture moving or storage",
    "Any work outside the agreed scope without a signed Change Order",
  ];
  const rawIncluded = Array.isArray(fd.includedServices) ? fd.includedServices as string[] : [];
  const rawExcluded = Array.isArray(fd.excludedServices) ? fd.excludedServices as string[] : [];
  const includedServices = (rawIncluded.length > 0 ? rawIncluded : DEFAULT_INCLUDED).join("\n- ");
  const excludedServices = (rawExcluded.length > 0 ? rawExcluded : DEFAULT_EXCLUDED).join("\n- ");

  const warrantyDuration = contract.workmanshipWarrantyMonths ? `${contract.workmanshipWarrantyMonths} months` : "90 days";
  const cancellationText = contract.cancellationTerms ?? "Customer may cancel within 3 business days of signing for a full refund. After 3 days, a 20% cancellation fee applies.";

  const isFlooringJob = isFlooring(categories);

  const prompt = `You are writing a professional home-services contract for DADA HOUSE LLC.
Generate a complete contract based on the details below.

CONTRACT: ${contract.contractNumber} — Date: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
CUSTOMER: ${contract.customerName} | ${contract.customerEmail ?? ""} | ${contract.customerPhone ?? ""}
PROPERTY: ${contract.projectAddress} | ${contract.propertyType ?? "Residential"} | ${contract.occupancyStatus ?? "Owner Occupied"}
PROJECT: ${contract.projectName} | Services: ${categories.join(", ")}
TECHNICIAN: ${contract.assignedTechName ?? "To be assigned"}
START: ${contract.estimatedStart ? new Date(contract.estimatedStart).toLocaleDateString() : "To be scheduled"}
END: ${contract.estimatedEnd ? new Date(contract.estimatedEnd).toLocaleDateString() : "To be scheduled"}
${fd.projectDescription ? `SCOPE OVERVIEW: ${fd.projectDescription}` : ""}
${fd.specialInstructions ? `SPECIAL ACCESS / NOTES: ${fd.specialInstructions}` : ""}

${isFlooringJob ? `ROOMS:\n${roomsBreakdown}` : `SCOPE:\n${JSON.stringify(fd.workSpecs ?? {}, null, 2)}`}

MATERIALS:
${materialsList}

${isFlooringJob ? `INCLUDED:\n- ${includedServices}\n\nEXCLUDED:\n- ${excludedServices}` : ""}

PRICING (${pricingDisplay === "combined" ? "combined" : "separate"}):
${pricingLines}
- Equipment: $${Number(contract.equipmentCost).toFixed(2)}
- Disposal: $${Number(contract.disposalFee).toFixed(2)}
- Permit Fees: $${Number(contract.permitFee).toFixed(2)}
- Discount: -$${Number(contract.discount).toFixed(2)}
- Subtotal: $${Number(contract.subtotal).toFixed(2)}
- Tax (${Number(contract.taxRate)}%): $${Number(contract.taxAmount).toFixed(2)}
- TOTAL: $${total.toFixed(2)}

PAYMENT SCHEDULE:
${paymentSchedule}

WARRANTY: ${warrantyDuration} workmanship | ${contract.manufacturerWarranty ?? "Per manufacturer"}
CANCELLATION: ${cancellationText}

SECTIONS TO INCLUDE (numbered, in order):
1. PARTIES AND PROPERTY
2. SCOPE OF WORK${isFlooringJob ? " (include full room-by-room breakdown)" : ""}
3. MATERIALS AND PRODUCTS (list ALL materials with full details)
${isFlooringJob ? "4. INCLUDED SERVICES\n5. EXCLUDED SERVICES (list each explicitly)\n6. PROJECT SCHEDULE\n7. CONTRACT PRICE AND PAYMENT TERMS" : "4. PROJECT SCHEDULE\n5. CONTRACT PRICE AND PAYMENT TERMS"}
${isFlooringJob ? "8" : "6"}. CHANGE ORDER POLICY
${isFlooringJob ? "9" : "7"}. MATERIAL SUBSTITUTION POLICY (DADA HOUSE will present Material Approval form before substituting)
${isFlooringJob ? "10" : "8"}. WORKMANSHIP WARRANTY — USE EXACTLY: ${warrantyDuration} — do NOT change this
${isFlooringJob ? "11" : "9"}. MANUFACTURER WARRANTY
${isFlooringJob ? "12" : "10"}. CUSTOMER RESPONSIBILITIES
${isFlooringJob ? "13" : "11"}. DADA HOUSE RESPONSIBILITIES
${isFlooringJob ? "14" : "12"}. EXISTING CONDITIONS DISCLAIMER
${isFlooringJob ? "15" : "13"}. CANCELLATION POLICY — USE EXACTLY: "${cancellationText}"
${isFlooringJob ? "16" : "14"}. SIGNATURE BLOCKS — EXACT FORMAT:

**Customer / Property Owner:**
Signature: _________________________
Date: _____________________________

**DADA HOUSE LLC:**
Date: _____________________________

CRITICAL RULES:
- NEVER use "contractor" — always write "DADA HOUSE" or "DADA HOUSE LLC"
- Use ONLY the numbers provided above — do not invent or recalculate
- Do not invent warranty terms
- Include this note before signatures: "Note: Work cannot begin until this contract is signed. Any modifications to the scope require a signed Change Order."
- Keep tone professional and plain-language`;

  function fixWarranty(text: string): string {
    const warrantyMonths = contract?.workmanshipWarrantyMonths ?? null;
    if (!warrantyMonths || warrantyMonths === 12) return text;
    const correct = `${warrantyMonths} months`;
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

  function postProcess(text: string): string {
    return text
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
      .replace(/\n+#{0,3}\s*\d{0,2}\.?\s*GOVERNING LAW[^\n]*\n[\s\S]*?(?=\n#{0,3}\s*\d{1,2}\.|$)/gi, "\n")
      .replace(/\n+#{0,3}\s*\d{0,2}\.?\s*DISPUTE RESOLUTION[^\n]*\n[\s\S]*?(?=\n#{0,3}\s*\d{1,2}\.|$)/gi, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  const openai = getOpenAI();
  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    max_tokens: 4500,
  });

  const contractText = fixWarranty(postProcess(completion.choices[0]?.message?.content ?? ""));

  await db.smartContract.update({
    where: { id },
    data: { contractText, status: ContractStatus.AI_GENERATED },
  });

  await logContractEvent({
    contractId: id,
    eventType: "CONTRACT_AI_GENERATED",
    description: "Contract regenerated via direct URL",
    userId: session.user.id,
    userName: session.user.name ?? session.user.email ?? "Admin",
    userRole: session.user.role,
  });

  return NextResponse.redirect(new URL(`/admin/contracts/${id}`, req.url));
  } catch (err) {
    console.error("Regenerate error:", err);
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.redirect(new URL(`/admin/contracts/${id}?error=${encodeURIComponent(msg)}`, req.url));
  }
}
