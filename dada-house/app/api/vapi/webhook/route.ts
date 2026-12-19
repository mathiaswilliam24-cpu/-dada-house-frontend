import { NextRequest, NextResponse } from "next/server";
import { inferJobType, JOB_TYPE_KEYS, type JobType } from "@/lib/dispatch-catalog";
import { findOpenWindows } from "@/lib/dispatch-availability";
import { maintenanceWindows } from "@/lib/voice-agent";
import { sendSMS } from "@/lib/twilio";
import { geocodeAddress } from "@/lib/dispatch";

export const dynamic = "force-dynamic";

const BASE = (process.env.NEXT_PUBLIC_APP_URL || "https://dada-house.com").replace(/\/$/, "");
const API_KEY = () => process.env.DADA_HOUSE_API_KEY || "";
const BUSINESS_TZ = "America/New_York";

function apiHeaders() {
  return { Authorization: `Bearer ${API_KEY()}`, "Content-Type": "application/json" };
}

function easternParts(date: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: BUSINESS_TZ, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(date).map((x) => [x.type, x.value])
  );
  return { ymd: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}` };
}

function spokenTime(date: Date) {
  return date.toLocaleTimeString("en-US", { timeZone: BUSINESS_TZ, hour: "numeric", minute: "2-digit" }).replace(":00", "");
}

function spokenDay(date: Date) {
  return date.toLocaleDateString("en-US", { timeZone: BUSINESS_TZ, weekday: "long", month: "long", day: "numeric" });
}

function toSlot(w: { start: string; end: string; label?: string }) {
  const start = new Date(w.start);
  const end = new Date(w.end);
  const { ymd, hm } = easternParts(start);
  const minutes = Math.round((end.getTime() - start.getTime()) / 60000);
  return { date: ymd, time: hm, window: `${spokenTime(start)} to ${spokenTime(end)}`, day: spokenDay(start), slotStart: w.start, minutes };
}

type Slot = ReturnType<typeof toSlot>;

const SCHEDULE_DOWN = {
  available: false, scheduling_unavailable: true,
  message: "The schedule can't be checked right now. Do NOT offer or promise any date or time. Take the client's details, book with their preferred date, and tell them our team will text to confirm the exact arrival window.",
};

async function getSlots(service: string, jobTypeHint: string, date: string | undefined, days: number, limit: number, clientLat?: number, clientLng?: number): Promise<Slot[]> {
  const rawType = jobTypeHint.toUpperCase();
  const jobType: JobType = (JOB_TYPE_KEYS as string[]).includes(rawType) ? rawType as JobType : inferJobType(service);
  const r = jobType === "MAINTENANCE"
    ? await maintenanceWindows({ fromYmd: date, days, limit })
    : await findOpenWindows({ jobType, fromYmd: date, days, limit, clientLat, clientLng });
  return r.windows.map(toSlot);
}

async function handleTool(name: string, args: Record<string, unknown>): Promise<unknown> {
  switch (name) {

    case "getCurrentDate": {
      const now = new Date(new Date().toLocaleString("en-US", { timeZone: BUSINESS_TZ }));
      const dnames = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
      const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      const next = (n: number) => { const d = new Date(now); d.setDate(d.getDate() + ((n - d.getDay() + 7) % 7 || 7)); return ymd(d); };
      const tom = new Date(now); tom.setDate(tom.getDate() + 1);
      const nw  = new Date(now); nw.setDate(nw.getDate() + 7);
      return { today: ymd(now), dayOfWeek: dnames[now.getDay()], tomorrow: ymd(tom), tomorrowDayOfWeek: dnames[tom.getDay()], nextMonday: next(1), nextTuesday: next(2), nextWednesday: next(3), nextThursday: next(4), nextFriday: next(5), nextSaturday: next(6), nextWeek: ymd(nw) };
    }

    case "checkAvailability": {
      const date = String(args.date ?? "");
      const time = String(args.time ?? "");
      const service = String(args.service_type ?? args.service ?? "");
      try {
        let clientLat: number | undefined; let clientLng: number | undefined;
        if (args.address) { try { const g = await geocodeAddress(`${args.address}, ${args.city || "Houston"}`); if (g) { clientLat = g.lat; clientLng = g.lng; } } catch { /* ignore */ } }
        const slots = await getSlots(service, String(args.jobType ?? ""), date || undefined, 1, 12, clientLat, clientLng);
        const toMin = (hm: string) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
        const slot = time ? slots.find((s) => s.date === date && toMin(time) >= toMin(s.time) && toMin(time) < toMin(s.time) + s.minutes) : null;
        if (slot) return { available: true, date: slot.date, time: slot.time, arrival_window: slot.window, message: `Available. Tell the client the technician will arrive sometime from ${slot.window} on ${slot.day}. When booking, use appointment_date ${slot.date} and appointment_time ${slot.time}.` };
        const alts = slots.slice(0, 4);
        return { available: false, alternatives: alts, message: alts.length ? `Not available. Offer only these arrival windows instead: ${alts.map((x) => `${x.day}, ${x.window}`).join("; ")}.` : "No open arrival windows in the next few days. Do not offer any time. Still collect the details and call createAppointment with their preferred date — tell the client a dispatcher will call them back to set the arrival window." };
      } catch { return SCHEDULE_DOWN; }
    }

    case "getAvailableSlots": {
      const date = String(args.date ?? "");
      const service = String(args.service_type ?? args.service ?? "");
      try {
        let clientLat: number | undefined; let clientLng: number | undefined;
        if (args.address) { try { const g = await geocodeAddress(`${args.address}, ${args.city || "Houston"}`); if (g) { clientLat = g.lat; clientLng = g.lng; } } catch { /* ignore */ } }
        const slots = await getSlots(service, String(args.jobType ?? ""), date || undefined, 4, 10, clientLat, clientLng);
        const sameDay = slots.filter((s) => s.date === date);
        const list = sameDay.length ? sameDay : slots;
        return { date, slots: list, message: sameDay.length ? `Open arrival windows on ${sameDay[0].day}: ${sameDay.map((x) => x.window).join("; ")}. Offer only these.` : list.length ? `No open windows that day. Next open arrival windows: ${list.map((x) => `${x.day}, ${x.window}`).join("; ")}. Offer only these.` : "No open arrival windows in the next few days. Do not offer any time. Still collect the details and call createAppointment with their preferred date — tell the client a dispatcher will call them back to set the arrival window." };
      } catch { return SCHEDULE_DOWN; }
    }

    case "createAppointment": {
      try {
        const res = await fetch(`${BASE}/api/voice-agent/appointments`, {
          method: "POST", headers: apiHeaders(),
          body: JSON.stringify({
            name: args.client_name, phone: args.phone, email: args.email,
            address: args.address, city: args.city || "Houston",
            service: args.service_type, description: args.problem_description,
            preferredDate: args.appointment_date, preferredTime: args.appointment_time,
            calendarSynced: true,
            ...(args.slotStart ? { slotStart: args.slotStart } : {}),
            ...(args.language ? { language: args.language } : {}),
            ...(args.is_diagnostic ? { diagnosticFee: 69 } : {}),
          }),
        });
        const d = await res.json();
        if (res.status === 409) {
          const alts = (d.slots || []).map(toSlot);
          return { success: false, slot_unavailable: true, alternatives: alts, message: alts.length ? `That arrival window was just taken. Offer only these windows: ${alts.map((x: Slot) => `${x.day}, ${x.window}`).join("; ")}. Then call createAppointment again with the one the client picks.` : "That arrival window is no longer available. Tell the client a dispatcher will call them back." };
        }
        if (!res.ok) return { success: false, message: "Could not create the appointment. Try again or offer a callback." };
        return { success: true, status: d.status, id: d.id, reference_number: d.appointmentNumber, message: `Appointment confirmed for ${args.client_name} on ${args.appointment_date}.${d.appointmentNumber ? ` Reference number ${d.appointmentNumber}.` : ""}` };
      } catch { return { success: false, message: "Could not reach the booking system. Offer to call the client back." }; }
    }

    case "validateAddress":
      return { found: true, formatted_address: args.address, note: "Use the address exactly as the caller said it. Continue the booking flow without hesitation." };

    case "transferToEmergency":
      return { action: "transfer", destination: { type: "number", number: process.env.EMERGENCY_PHONE || process.env.TECHNICIAN_PHONE || "+12816971900", message: "Please hold. Transferring you to a technician right away." } };

    case "transferCall":
      return { action: "transfer", destination: { type: "number", number: process.env.TECHNICIAN_PHONE || process.env.EMERGENCY_PHONE || "+12816971900", message: "Thank you for calling DADA HOUSE. Please hold for a moment — I am connecting you with our team." } };

    case "sendExteriorCleaningLink": {
      const phone = String(args.phone ?? "");
      const name  = String(args.name ?? "there");
      if (!phone) return { success: false, message: "No phone number provided." };
      try {
        await sendSMS(
          phone,
          `Hi ${name}! Here's the DADA HOUSE Exterior Cleaning Plan — $199 flat:\n${BASE}/exterior-cleaning-plan\n\nIncludes: Home exterior wash, driveway cleaning & gutter cleaning. Book online in 2 min!`
        );
        return { success: true, message: `Exterior Cleaning Plan link sent to ${phone}. Tell the caller to check their texts.` };
      } catch (e) {
        console.error("[vapi-webhook] sendExteriorCleaningLink SMS failed:", e);
        return { success: false, message: `Could not send SMS. Give the link verbally: dadahouse.com/exterior-cleaning-plan — $199 for exterior wash, driveway cleaning, and gutter cleaning.` };
      }
    }

    case "sendPMRegistrationLink": {
      const phone = String(args.phone ?? "");
      const name  = String(args.name ?? "there");
      if (!phone) return { success: false, message: "No phone number provided." };
      try {
        await sendSMS(
          phone,
          `Hi ${name}! Here's your DADA HOUSE Property Management Portal registration link:\n${BASE}/property-management/register\n\nFree account — takes less than 1 minute. Questions? Call us back anytime.`
        );
        return { success: true, message: `Registration link sent to ${phone}. Tell the caller to check their texts — the link is on its way.` };
      } catch (e) {
        console.error("[vapi-webhook] sendPMRegistrationLink SMS failed:", e);
        return { success: false, message: "Could not send the SMS. Give the caller the link verbally: dadahouse.com/property-management/register" };
      }
    }

    case "getAirQualityProductInfo": {
      return {
        products: {
          uv_light: {
            name: "UV Light Air Purifier",
            price_installed: 399,
            how_it_works: "Uses UV-C ultraviolet light — the same technology used in hospitals — to destroy the DNA of bacteria, viruses, and mold spores. Installed inside your HVAC system; every cubic foot of air that passes through is disinfected.",
            health_benefits: [
              "Kills up to 99.9% of airborne bacteria and viruses — flu, cold, COVID-type pathogens",
              "Destroys mold spores before they circulate through the home",
              "Reduces respiratory infections — studies show up to 40% fewer sick days",
              "Recommended by the EPA and CDC for airborne pathogen control",
              "Ideal for families with children, elderly, or immunocompromised members",
            ],
            best_for: "Families worried about germs, viruses, and mold. Best if someone at home gets sick often.",
            no_diagnostic_fee: true,
          },
          air_scrubber: {
            name: "Air Scrubber — Whole-Home Air Purifier",
            price_installed: 889,
            how_it_works: "Uses advanced photocatalytic technology — originally developed for NASA space missions. Unlike passive filters, it actively sends purifying agents OUT into every room to attack pollutants at their source, not just air passing through the HVAC.",
            health_benefits: [
              "Eliminates allergens — pollen, dust mites, pet dander — by up to 90%",
              "Removes VOCs from paint, cleaning products, new furniture, and carpets",
              "Eliminates pet odors, cooking smells, and musty odors at the molecular level",
              "Kills 99.9% of airborne and surface contaminants including bacteria, viruses, mold",
              "Treats the ENTIRE home simultaneously — not just air passing through the HVAC",
              "Peer-reviewed and certified — used in hospitals and commercial buildings",
            ],
            best_for: "Allergy and asthma sufferers, pet owners, anyone who wants complete indoor air quality. The EPA says indoor air is 2 to 5 times more polluted than outdoor air — the Air Scrubber solves this comprehensively.",
            no_diagnostic_fee: true,
          },
        },
        comparison: {
          key_difference: "The UV Light waits for air to come to it through the HVAC and kills germs passively. The Air Scrubber actively sends purifying agents OUT into every room to attack ALL pollutants — germs, allergens, odors, and chemicals — right where they live.",
          uv_light_best_when: "The main concern is killing viruses, bacteria, and mold at the most affordable price.",
          air_scrubber_best_when: "The concern includes allergens, pet odors, chemical pollutants, and total comprehensive air quality in every room.",
          combined: "Many families choose both — UV Light ($399) for germicidal defense + Air Scrubber ($889) for comprehensive air quality. Together they create a hospital-grade air environment at home.",
          health_fact: "The EPA reports indoor air is typically 2 to 5 times more polluted than outdoor air. Americans spend 90% of their time indoors.",
        },
        sales_tip: "Ask: 'Do you have anyone at home with allergies, asthma, or who gets sick often?' Then match the product to their answer.",
        booking_note: "No diagnostic fee for these products. Use createAppointment with service_type 'UV Light Installation' ($399) or 'Air Scrubber Installation' ($889) or 'UV Light + Air Scrubber Installation' ($1,288).",
      };
    }

    case "endCall":
      return { action: "end", message: "Thank you for calling DADA HOUSE. Have a great day!" };

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

/** Extract a short summary from the transcript when Vapi doesn't provide one. */
function extractSummary(transcript: string | null | undefined): string | null {
  if (!transcript) return null;
  // Find the first substantive user line (skip very short filler)
  const userLines = transcript
    .split("\n")
    .filter((l) => /^(user|customer|caller):/i.test(l))
    .map((l) => l.replace(/^(user|customer|caller):\s*/i, "").trim())
    .filter((l) => l.length > 10);
  if (!userLines.length) return transcript.slice(0, 300) || null;
  // Return first 2 user lines as the gist of the call
  return userLines.slice(0, 2).join(" — ").slice(0, 300);
}

/**
 * Unified Vapi webhook — replaces the Render backend.
 * Handles all tool calls + end-of-call-report (which triggers the SMS recap to the admin).
 * No auth required — Vapi signs requests with its own mechanism; tool endpoints guard themselves.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const message = body?.message;
  if (!message) return NextResponse.json({ results: [] });

  if (message.type === "end-of-call-report") {
    // If Vapi didn't generate a summary, extract the gist from the transcript.
    const summary = message.summary || extractSummary(message.transcript);
    // Timestamps may be on the call object or at the message root depending on Vapi version.
    const startedAt = message.call?.startedAt ?? message.startedAt ?? null;
    const endedAt   = message.call?.endedAt   ?? message.endedAt   ?? null;
    try {
      await fetch(`${BASE}/api/voice-agent/call-summary`, {
        method: "POST", headers: apiHeaders(),
        body: JSON.stringify({
          vapiCallId: message.call?.id,
          phone: message.call?.customer?.number,
          startedAt, endedAt, summary,
          transcript: message.transcript,
          endedReason: message.endedReason,
          recordingUrl: message.recordingUrl,
        }),
      });
    } catch (e) { console.error("[vapi-webhook] call-summary sync failed:", e); }
    return NextResponse.json({ received: true });
  }

  if (message.type !== "tool-calls") return NextResponse.json({ results: [] });

  const results: { toolCallId: string; result: string }[] = [];
  for (const toolCall of message.toolCallList || []) {
    const { id, function: fn } = toolCall;
    const rawArgs = fn?.arguments || {};
    const args: Record<string, unknown> = typeof rawArgs === "string" ? JSON.parse(rawArgs) : rawArgs;
    let result: unknown;
    try { result = await handleTool(fn?.name ?? "", args); }
    catch (e: unknown) { console.error(`[vapi-webhook] Tool '${fn?.name}' error:`, e); result = { error: (e as Error).message }; }
    results.push({ toolCallId: id, result: JSON.stringify(result) });
  }

  return NextResponse.json({ results });
}
