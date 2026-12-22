export type HomePlanTier = {
  price: number;
  label: string;
  description: string;
};

export type PropertyProfile = {
  floors: 1 | 2 | 3;       // 1 / 2 / 3+
  sqft: number;             // representative value (750, 2000, 3000, 4000)
  drivewayCars: 1 | 2 | 3;  // 1 / 2 / 3+
};

export function calcHomePlanTier(p: PropertyProfile): HomePlanTier | null {
  const { floors, sqft, drivewayCars } = p;

  // Tier 1 — $389
  if (floors === 1 && sqft <= 1500 && drivewayCars <= 1) {
    return { price: 389, label: "Standard", description: "1-story · up to 1,500 sq ft · 1-car driveway" };
  }

  // Tier 2 — $589
  if (floors <= 2 && sqft >= 1500 && sqft <= 2500 && drivewayCars <= 2) {
    return { price: 589, label: "Medium", description: "2-story · 1,500–2,500 sq ft · 2-car driveway" };
  }

  // Tier 3 — $789
  if (floors <= 2 && sqft >= 2500 && sqft <= 3500 && drivewayCars >= 2) {
    return { price: 789, label: "Large", description: "2-story · 2,500–3,500 sq ft · 2-car driveway or more" };
  }

  // Needs on-site visit
  return null;
}
