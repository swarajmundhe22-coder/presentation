import type {
  AnalyticsSummary,
  RiskDistributionDatum,
  SimulationsOverTimeDatum,
  UsageDatum,
  Project,
  EnvironmentProfile,
} from "../types/domain";

/* ─── Dashboard Mock Data ─── */

export const MOCK_SUMMARY: AnalyticsSummary = {
  total_simulations: 842,
  total_reports: 128,
  high_risk_count: 37,
};

export const MOCK_SIMULATIONS_OVER_TIME: SimulationsOverTimeDatum[] = [
  { bucket: "Jan", count: 42 },
  { bucket: "Feb", count: 58 },
  { bucket: "Mar", count: 73 },
  { bucket: "Apr", count: 91 },
  { bucket: "May", count: 65 },
  { bucket: "Jun", count: 88 },
  { bucket: "Jul", count: 112 },
  { bucket: "Aug", count: 97 },
  { bucket: "Sep", count: 124 },
  { bucket: "Oct", count: 92 },
];

export const MOCK_RISK_DISTRIBUTION: RiskDistributionDatum[] = [
  { risk_level: "Critical", count: 12 },
  { risk_level: "High", count: 37 },
  { risk_level: "Moderate", count: 89 },
  { risk_level: "Low", count: 204 },
  { risk_level: "Negligible", count: 500 },
];

export const MOCK_MATERIAL_USAGE: UsageDatum[] = [
  { name: "Carbon Steel (Mild)", count: 156 },
  { name: "Stainless Steel 316", count: 132 },
  { name: "Reinforced Concrete", count: 118 },
  { name: "Cast Iron", count: 94 },
  { name: "Aluminum 6061", count: 78 },
  { name: "Weathering Steel", count: 65 },
];

export const MOCK_ENVIRONMENT_USAGE: UsageDatum[] = [
  { name: "Coastal Marine", count: 198 },
  { name: "Urban Industrial", count: 165 },
  { name: "High Humidity Tropical", count: 142 },
  { name: "Arid Desert", count: 98 },
  { name: "Subarctic Cold", count: 76 },
  { name: "River Estuary", count: 54 },
];

export const MOCK_RECENT_PROJECTS: Project[] = [
  { id: "p1", user_id: "demo", name: "Mumbai Coastal Bridge Assessment", created_at: "2026-06-28", updated_at: "2026-06-28" },
  { id: "p2", user_id: "demo", name: "Pune Metro Line 3 Corrosion Study", created_at: "2026-06-25", updated_at: "2026-06-25" },
  { id: "p3", user_id: "demo", name: "Chennai Port Infrastructure Audit", created_at: "2026-06-20", updated_at: "2026-06-20" },
  { id: "p4", user_id: "demo", name: "Delhi-Jaipur Highway Overpass Review", created_at: "2026-06-15", updated_at: "2026-06-15" },
];

/* ─── Environments Mock Data ─── */

export const MOCK_ENVIRONMENTS: EnvironmentProfile[] = [
  { id: "env-1", profile_name: "Coastal Marine — Mumbai", temperature_c: 28, relative_humidity_pct: 85, chloride_ppm: 500, ph: 7.2, dissolved_oxygen_mg_l: 6.5, created_at: "2026-06-01", updated_at: "2026-06-01" },
  { id: "env-2", profile_name: "Urban Industrial — Pune MIDC", temperature_c: 25, relative_humidity_pct: 65, chloride_ppm: 150, ph: 6.8, dissolved_oxygen_mg_l: 7.0, created_at: "2026-06-02", updated_at: "2026-06-02" },
  { id: "env-3", profile_name: "Arid Semi-Arid — Solapur", temperature_c: 32, relative_humidity_pct: 35, chloride_ppm: 50, ph: 7.5, dissolved_oxygen_mg_l: 8.0, created_at: "2026-06-03", updated_at: "2026-06-03" },
  { id: "env-4", profile_name: "River Estuary — Chennai Port", temperature_c: 30, relative_humidity_pct: 78, chloride_ppm: 350, ph: 7.0, dissolved_oxygen_mg_l: 5.8, created_at: "2026-06-04", updated_at: "2026-06-04" },
  { id: "env-5", profile_name: "High Altitude — Mahabaleshwar", temperature_c: 18, relative_humidity_pct: 90, chloride_ppm: 30, ph: 6.5, dissolved_oxygen_mg_l: 8.5, created_at: "2026-06-05", updated_at: "2026-06-05" },
  { id: "env-6", profile_name: "Desert Climate — Rajasthan", temperature_c: 40, relative_humidity_pct: 20, chloride_ppm: 80, ph: 7.8, dissolved_oxygen_mg_l: 7.5, created_at: "2026-06-06", updated_at: "2026-06-06" },
  { id: "env-7", profile_name: "Coastal Humid — Goa", temperature_c: 27, relative_humidity_pct: 82, chloride_ppm: 420, ph: 7.1, dissolved_oxygen_mg_l: 6.2, created_at: "2026-06-07", updated_at: "2026-06-07" },
  { id: "env-8", profile_name: "Tropical Monsoon — Kerala", temperature_c: 26, relative_humidity_pct: 88, chloride_ppm: 280, ph: 6.7, dissolved_oxygen_mg_l: 6.0, created_at: "2026-06-08", updated_at: "2026-06-08" },
  { id: "env-9", profile_name: "Industrial Corridor — Delhi NCR", temperature_c: 35, relative_humidity_pct: 45, chloride_ppm: 120, ph: 7.3, dissolved_oxygen_mg_l: 7.2, created_at: "2026-06-09", updated_at: "2026-06-09" },
  { id: "env-10", profile_name: "Subarctic — Himachal Pradesh", temperature_c: 8, relative_humidity_pct: 60, chloride_ppm: 15, ph: 6.2, dissolved_oxygen_mg_l: 9.0, created_at: "2026-06-10", updated_at: "2026-06-10" },
  { id: "env-11", profile_name: "Marine Splash Zone — Vizag", temperature_c: 29, relative_humidity_pct: 80, chloride_ppm: 600, ph: 7.4, dissolved_oxygen_mg_l: 5.5, created_at: "2026-06-11", updated_at: "2026-06-11" },
  { id: "env-12", profile_name: "Urban Humid — Kolkata", temperature_c: 31, relative_humidity_pct: 84, chloride_ppm: 200, ph: 6.9, dissolved_oxygen_mg_l: 6.8, created_at: "2026-06-12", updated_at: "2026-06-12" },
];
