export const DRIVEWAY_SURFACE_TYPES = ["Concrete", "Asphalt", "Pavers", "Stamped Concrete", "Stone / Brick", "Gravel"];
export const DRIVEWAY_CONDITIONS = ["Good", "Fair", "Poor"];
export const DRIVEWAY_STAIN_TYPES = ["Oil / Grease", "Rust", "Algae / Moss", "Mildew / Mold", "Tire Marks", "Paint", "Dirt / Mud"];
export const DRIVEWAY_ALGAE_LEVELS = ["None", "Light", "Moderate", "Heavy"];
export const DRIVEWAY_PRESSURE_LEVELS = ["Low (500–1500 PSI)", "Medium (1500–2500 PSI)", "High (2500–3500 PSI)", "Variable"];
export const DRIVEWAY_NOZZLES = ["0° (red)", "15° (yellow)", "25° (green)", "40° (white)", "Surface cleaner attachment", "Soft wash"];
export const DRIVEWAY_CHEMICALS = ["Degreaser", "Algaecide", "Bleach solution", "Brightener / Rust remover", "Pre-treatment spray"];
export const DRIVEWAY_WORK_PERFORMED = [
  "Driveway pressure washing",
  "Patio / walkway washing",
  "Deck / porch washing",
  "Concrete degreasing",
  "Rust treatment",
  "Algae / mold treatment",
  "Post-wash rinse",
];
export const DRIVEWAY_ADDITIONAL = ["Sealer applied", "Sand swept into pavers", "Spot treatment"];
export const DRIVEWAY_CONDITION_AFTERS = ["Excellent", "Good", "Fair — some stains remain", "Poor — follow-up needed"];
export const DRIVEWAY_RATINGS = ["5 — Like new", "4 — Very good", "3 — Good", "2 — Fair", "1 — Poor"];
export const DRIVEWAY_RECOMMENDATIONS = [
  "Annual pressure washing",
  "Concrete sealing",
  "Paver re-sanding",
  "Crack repair",
  "Oil stain treatment",
  "Full driveway replacement",
];

export function getMissingDrivewayFields(record: {
  overallCondition: string | null | undefined;
  beforePhotos: string[];
  afterPhotos: string[];
  areasWashed: string[];
  conditionAfter: string | null | undefined;
}): string[] {
  const missing: string[] = [];
  if (!record.overallCondition) missing.push("Pre-wash condition");
  if (!record.beforePhotos.length) missing.push("At least 1 before photo");
  if (!record.areasWashed.length) missing.push("Areas washed");
  if (!record.afterPhotos.length) missing.push("At least 1 after photo");
  if (!record.conditionAfter) missing.push("Post-wash condition");
  return missing;
}
