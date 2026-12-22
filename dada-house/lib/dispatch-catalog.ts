/** Job types and categories (pure — safe for client components). */

export const JOB_TYPES = {
  MAINTENANCE: {
    label: "Maintenance", color: "#0891b2", minutes: 60, skill: "maintenance",
    categories: ["First Maintenance Visit", "Second Maintenance Visit", "Seasonal AC Tune-Up", "Seasonal Heating Tune-Up", "Preventive Maintenance", "Commercial Maintenance"],
  },
  SERVICE: {
    label: "Service / Diagnostic", color: "#1B3FA8", minutes: 90, skill: "diagnostic",
    categories: ["AC Not Cooling", "Heating Not Working", "No Airflow", "Water Leak", "Drain Line Clogged", "Electrical Issue", "Thermostat Problem", "System Not Starting", "Strange Noise / Smell", "Emergency Diagnostic", "Other Service Request"],
  },
  REPAIR: {
    label: "Repair", color: "#7c3aed", minutes: 120, skill: "repair",
    categories: ["Capacitor Replacement", "Contactor Replacement", "Blower Motor Replacement", "Condenser Fan Motor Replacement", "Compressor Replacement", "Evaporator Coil Replacement", "Refrigerant Leak Repair", "Drain Line Repair", "Control Board Replacement", "Other Repair"],
  },
  INSTALLATION: {
    label: "Installation", color: "#ea580c", minutes: 480, skill: "installation",
    categories: ["Complete HVAC System Installation", "Condenser Replacement", "Air Handler Replacement", "Furnace Installation", "Heat Pump Installation", "Mini-Split Installation", "Thermostat Installation", "Ductwork Installation"],
  },
  DUCT_CLEANING: {
    label: "Air Duct Cleaning", color: "#059669", minutes: 180, skill: "duct cleaning",
    categories: ["Air Duct Cleaning", "Dryer Vent Cleaning", "Duct Sanitizing", "Duct Inspection"],
  },
  REMODELING: {
    label: "Remodeling", color: "#be185d", minutes: 480, skill: "remodeling",
    categories: ["Kitchen", "Bathroom", "Flooring", "Painting", "Drywall", "Storm Damage Repair", "General Remodeling"],
  },
  HANDYMAN: {
    label: "Handyman", color: "#d97706", minutes: 90, skill: "handyman",
    categories: ["TV Mounting", "Furniture Assembly", "Door & Lock Repair", "Ceiling Fan Installation", "Drywall Patching", "Minor Repairs", "Other Handyman"],
  },
  GUTTER_CLEANING: {
    label: "Gutter Cleaning", color: "#0d9488", minutes: 120, skill: "gutter cleaning",
    categories: ["Full Gutter Flush", "Downspout Clearing", "Gutter Inspection", "Minor Gutter Repairs"],
  },
  DRIVEWAY_CLEANING: {
    label: "Driveway Cleaning", color: "#7c3aed", minutes: 90, skill: "pressure washing",
    categories: ["High-Pressure Washing", "Oil & Grease Treatment", "Mold & Mildew Removal", "Full Driveway Clean"],
  },
  HOME_MAINTENANCE: {
    label: "Home Maintenance Plan", color: "#059669", minutes: 180, skill: "maintenance",
    categories: [
      "Annual Plan Visit 1 — Standard",
      "Annual Plan Visit 2 — Standard",
      "Annual Plan Visit 1 — Medium",
      "Annual Plan Visit 2 — Medium",
      "Annual Plan Visit 1 — Large",
      "Annual Plan Visit 2 — Large",
      "One-Time Exterior Clean — Standard",
      "One-Time Exterior Clean — Medium",
      "One-Time Exterior Clean — Large",
    ],
  },
  OTHER: {
    label: "Other", color: "#475569", minutes: 60, skill: "",
    categories: ["Plumbing", "Electrical", "Pressure Washing", "Estimate Visit", "Other"],
  },
} as const;

export type JobType = keyof typeof JOB_TYPES;
export const JOB_TYPE_KEYS = Object.keys(JOB_TYPES) as JobType[];

export const TECH_ROLES = ["PRIMARY", "LEAD_INSTALLER", "HELPER", "SUPERVISOR"] as const;

/** Roles that may see and change technician pay (hourly rate, commission) and dispatch settings. */
export const PAY_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER"];

/** Suggested skill tags (free text is allowed too). */
export const SKILL_SUGGESTIONS = ["maintenance", "diagnostic", "repair", "installation", "duct cleaning", "remodeling", "refrigerant", "electrical", "heat pump", "mini-split", "furnace", "commercial", "plumbing", "cleaning", "pressure washing"];

/** Best-effort job type for older jobs that only have a free-text service name. */
export function inferJobType(service: string | null | undefined): JobType {
  const s = (service ?? "").toLowerCase();
  if (/mainten|tune/.test(s)) return "MAINTENANCE";
  if (/install|replace(ment)? system|new system/.test(s)) return "INSTALLATION";
  if (/duct|vent clean|dryer/.test(s)) return "DUCT_CLEANING";
  if (/remodel|kitchen|bath|floor|paint|drywall/.test(s)) return "REMODELING";
  if (/handyman|tv mount|furniture|ceiling fan/.test(s)) return "HANDYMAN";
  if (/gutter/.test(s)) return "GUTTER_CLEANING";
  if (/driveway|pressure wash/.test(s)) return "DRIVEWAY_CLEANING";
  if (/home maintenance|exterior clean/.test(s)) return "HOME_MAINTENANCE";
  if (/repair/.test(s)) return "REPAIR";
  if (/hvac|ac|air|heat|cool|furnace|diagnos|thermostat/.test(s)) return "SERVICE";
  return "OTHER";
}

