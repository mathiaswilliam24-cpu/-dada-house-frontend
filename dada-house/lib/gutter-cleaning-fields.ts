export const GUTTER_PROPERTY_TYPES = ["Single Family", "Multi Family", "Townhouse", "Commercial"];
export const GUTTER_STORIES = ["1", "2", "3+"];
export const GUTTER_ACCESS_TYPES = ["Ground-level gutters", "Extension ladder", "Roof access required", "Scaffolding required"];
export const GUTTER_LADDERS = ["6 ft step ladder", "8 ft step ladder", "Extension ladder 20 ft", "Extension ladder 28 ft+"];
export const GUTTER_CONDITIONS = ["Good", "Fair", "Poor", "Critical"];
export const GUTTER_DEBRIS_LEVELS = ["Light", "Moderate", "Heavy", "Excessive"];
export const GUTTER_DEBRIS_TYPES = ["Leaves", "Twigs & Branches", "Pine Needles", "Dirt / Sediment", "Moss / Algae", "Shingle Granules", "Animal Waste", "Bird Nests"];
export const GUTTER_WORK_PERFORMED = [
  "Gutter hand-cleaning",
  "Downspout flushing",
  "Downspout snaking",
  "Gutter rinsing",
  "Debris bagging",
  "Gutter guard cleaning",
  "End cap resealing",
  "Spike/screw tightening",
];
export const GUTTER_DEBRIS_DISPOSALS = ["Bagged and removed from property", "Bagged and left at property", "Blown/swept to lawn area"];
export const GUTTER_FLOW_TESTS = ["Passed — full flow through all downspouts", "Partial flow — some restriction remains", "Failed — blocked, needs follow-up"];
export const GUTTER_CONDITION_AFTERS = ["Excellent", "Good", "Needs minor repair", "Needs immediate repair"];
export const GUTTER_STRUCTURAL_FINDINGS = [
  "Sagging gutters",
  "Holes / cracks in gutter",
  "Loose spikes / screws",
  "Separated seams",
  "Improper slope",
  "Downspout disconnected",
  "Downspout damaged",
  "Missing end cap",
];
export const GUTTER_FASCIA_CONDITIONS = ["Good", "Minor staining", "Rot beginning", "Rot severe"];
export const GUTTER_SOFFIT_CONDITIONS = ["Good", "Minor staining", "Water damage", "Severe damage"];
export const GUTTER_RECOMMENDATIONS = [
  "Gutter repair / re-sealing",
  "Gutter replacement (section)",
  "Full gutter replacement",
  "Gutter guard installation",
  "Downspout extension",
  "Fascia board repair",
  "Re-slope gutter",
  "Annual maintenance contract",
];

export function getMissingGutterFields(record: {
  safeToWork: boolean | null | undefined;
  gutterCondition: string | null | undefined;
  beforePhotos: string[];
  afterPhotos: string[];
  workPerformed: string[];
  conditionAfter: string | null | undefined;
  flowTest: string | null | undefined;
  completedAt?: Date | null;
}): string[] {
  const missing: string[] = [];
  if (record.safeToWork === null || record.safeToWork === undefined) missing.push("Safety assessment");
  if (!record.gutterCondition) missing.push("Initial gutter condition");
  if (!record.beforePhotos.length) missing.push("At least 1 before photo");
  if (!record.workPerformed.length) missing.push("Work performed");
  if (!record.afterPhotos.length) missing.push("At least 1 after photo");
  if (!record.conditionAfter) missing.push("Gutter condition after");
  if (!record.flowTest) missing.push("Downspout flow test result");
  return missing;
}
