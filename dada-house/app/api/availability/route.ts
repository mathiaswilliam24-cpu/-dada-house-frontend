import { NextRequest, NextResponse } from "next/server";
import { getBusySlots, ALL_SLOTS } from "@/lib/google-calendar";
import { findOpenWindows } from "@/lib/dispatch-availability";
import { inferJobType, geocodeAddress } from "@/lib/dispatch";

export const dynamic = "force-dynamic";

// Parse "8:00 AM" → minutes since midnight
function slotMinutes(slot: string): number {
  const [time, meridiem] = slot.split(" ");
  let [h, m] = time.split(":").map(Number);
  if (meridiem === "PM" && h !== 12) h += 12;
  if (meridiem === "AM" && h === 12) h = 0;
  return h * 60 + m;
}

// A slot is available if it falls inside any open dispatch window
function slotsFromWindows(windows: { start: string; end: string }[]): string[] {
  return ALL_SLOTS.filter((slot) => {
    const sm = slotMinutes(slot);
    return windows.some((w) => {
      const ws = new Date(w.start);
      const we = new Date(w.end);
      const wStartMin = ws.getHours() * 60 + ws.getMinutes();
      const wEndMin = we.getHours() * 60 + we.getMinutes();
      return sm >= wStartMin && sm < wEndMin;
    });
  });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const slot = searchParams.get("slot");
  const service = searchParams.get("service") ?? "";
  const address = searchParams.get("address") ?? "";
  const city = searchParams.get("city") ?? "";

  if (!date) {
    return NextResponse.json({ error: "date required" }, { status: 400 });
  }

  // Geocode the client's address (provided at step 1 of the form, known by step 2 when slots are loaded)
  let clientCoords: { lat: number; lng: number } | null = null;
  if (address) {
    const fullAddress = city ? `${address}, ${city}` : address;
    clientCoords = await geocodeAddress(fullAddress).catch(() => null);
  }

  // --- Primary source: dispatch board (same as Sarah) ---
  try {
    const jobType = inferJobType(service) ?? "SERVICE";
    const result = await findOpenWindows({
      jobType, fromYmd: date, days: 1, limit: 20,
      ...(clientCoords ? { clientLat: clientCoords.lat, clientLng: clientCoords.lng } : {}),
    });
    if (result.windows.length > 0) {
      const availableSlots = slotsFromWindows(result.windows);
      if (slot) {
        return NextResponse.json({ available: availableSlots.includes(slot), availableSlots });
      }
      return NextResponse.json({
        availableSlots,
        busySlots: ALL_SLOTS.filter((s) => !availableSlots.includes(s)),
      });
    }
  } catch (err) {
    console.error("[availability] dispatch board error:", err);
  }

  // --- Fallback: Google Calendar ---
  const busySlots = await getBusySlots(date);
  const availableSlots = ALL_SLOTS.filter((s) => !busySlots.includes(s));
  if (slot) {
    return NextResponse.json({ available: !busySlots.includes(slot), availableSlots });
  }
  return NextResponse.json({ availableSlots, busySlots });
}
