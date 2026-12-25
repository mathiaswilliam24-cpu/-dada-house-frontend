"use client";

import { useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";

const UTM_KEY = "dada_utm";

function Capture() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const gclid   = searchParams.get("gclid");
    const source  = searchParams.get("utm_source");
    const medium  = searchParams.get("utm_medium");
    const campaign= searchParams.get("utm_campaign");
    const content = searchParams.get("utm_content");
    const term    = searchParams.get("utm_term");

    if (gclid || source || medium) {
      try {
        sessionStorage.setItem(UTM_KEY, JSON.stringify({ gclid, source, medium, campaign, content, term }));
      } catch { /* private mode */ }
    }
  }, [searchParams]);

  return null;
}

/** Drop anywhere in the public layout — captures UTM/gclid on first page view and stores in sessionStorage. */
export function UTMCapture() {
  return (
    <Suspense>
      <Capture />
    </Suspense>
  );
}

/** Read the stored UTM data and build a human-readable leadSource string. */
export function getLeadSource(): string | null {
  try {
    const raw = sessionStorage.getItem(UTM_KEY);
    if (!raw) return null;
    const { gclid, source, medium, campaign } = JSON.parse(raw) as Record<string, string | null>;
    if (gclid) return `google-cpc${campaign ? ` / ${campaign}` : ""}`;
    if (source) return [source, medium, campaign].filter(Boolean).join(" / ");
    return null;
  } catch {
    return null;
  }
}
