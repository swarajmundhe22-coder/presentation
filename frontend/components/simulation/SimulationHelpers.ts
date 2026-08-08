import { CITIES, MATERIAL_CATEGORIES, MaterialEntry, DataSourceLevel } from "../../data/modelData";

export function getRiskBadgeColor(risk: string): string {
  if (!risk) return "bg-white/5 border-white/10 text-white/40";
  const key = risk.toLowerCase();
  if (key === "critical") return "bg-magenta/15 border-magenta/30 text-magenta";
  if (key === "high") return "bg-signal/15 border-signal/30 text-signal";
  if (key === "moderate") return "bg-blue/15 border-blue/30 text-blue";
  if (key === "low") return "bg-emerald-500/15 border-emerald-500/30 text-emerald-400";
  if (key === "negligible") return "bg-white/5 border-white/10 text-white/40";
  return "bg-white/5 border-white/10 text-white/40";
}

export function getRiskDotColor(risk: string): string {
  if (!risk) return "bg-white/30";
  const key = risk.toLowerCase();
  if (key === "critical") return "bg-magenta";
  if (key === "high") return "bg-signal";
  if (key === "moderate") return "bg-blue";
  if (key === "low") return "bg-emerald-400";
  return "bg-white/30";
}

export function getConfidenceColor(score: number): string {
  if (score === undefined || score === null) return "text-secondary";
  if (score >= 80) return "text-emerald-400";
  if (score >= 60) return "text-blue";
  if (score >= 40) return "text-yellow-400";
  return "text-signal";
}

export function getDataSourceBadge(source: DataSourceLevel): { label: string; color: string; tooltip: string } {
  switch (source) {
    case "PUBLISHED_STUDY":
      return { label: "Published Study", color: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30", tooltip: "From CSIR-CECRI or equivalent published field research" };
    case "ISO_STANDARD":
      return { label: "ISO Standard", color: "bg-blue-500/15 text-blue-300 border-blue-500/30", tooltip: "From ISO 9223 categories + official climatological data" };
    case "USER_CALIBRATED":
      return { label: "User Calibrated", color: "bg-purple-500/15 text-purple-300 border-purple-500/30", tooltip: "Engineer-provided site-specific field data" };
    case "INFERRED":
      return { label: "Estimated", color: "bg-amber-500/15 text-amber-300 border-amber-500/30", tooltip: "Estimated from analogous climate zones" };
    default:
      return { label: "Unknown", color: "bg-white/10 text-white/40 border-white/20", tooltip: "Data source not specified" };
  }
}

export function buildMaterialLookup(): Map<string, MaterialEntry> {
  const map = new Map<string, MaterialEntry>();
  for (const cat of MATERIAL_CATEGORIES) {
    for (const mat of cat.materials) {
      map.set(mat.name, mat);
    }
  }
  return map;
}

export const materialLookup = buildMaterialLookup();

export function susceptibilityToFactor(susceptibility: string): number {
  const s = susceptibility.toLowerCase();
  if (s.includes("very high")) return 1.0;
  if (s.includes("high")) return 0.85;
  if (s.includes("moderate")) return 0.55;
  if (s.includes("low-moderate") || s.includes("low moderate")) return 0.25;
  if (s.includes("low")) return 0.15;
  if (s.includes("very low")) return 0.05;
  return 0.5;
}

export function getSusceptibilityLevel(susceptibility: string): string {
  const s = susceptibility.toLowerCase();
  if (s.startsWith("very high")) return "Very High";
  if (s.startsWith("high")) return "High";
  if (s.startsWith("moderate")) return "Moderate";
  if (s.startsWith("low")) return "Low";
  if (s.startsWith("very low")) return "Very Low";
  return "Moderate";
}

export function estimateEnvParams(city: typeof CITIES[0]): { rainfall: number; uvIndex: number; nox: number; windSpeed: number } {
  const desc = city.description.toLowerCase();
  const rainfall =
    (desc.includes("extreme rainfall") || desc.includes("heavy monsoon") || city.humidity >= 80) ? 3000
    : (desc.includes("heavy rainfall") || city.humidity >= 75) ? 2200
    : (desc.includes("monsoon") || city.humidity >= 65) ? 1200
    : (desc.includes("semi-arid") || desc.includes("arid") || city.humidity <= 50) ? 600
    : (desc.includes("desert") || city.humidity <= 40) ? 300
    : 800;
  const uvIndex =
    (desc.includes("hill station") || desc.includes("himalayan") || desc.includes("valley") || desc.includes("plateau")) ? 7
    : (desc.includes("semi-arid") || desc.includes("desert") || desc.includes("dry") || city.temperature >= 32) ? 8
    : (desc.includes("tropical") || desc.includes("coastal") || city.temperature >= 28) ? 6
    : 5;
  const nox =
    (desc.includes("industrial") || desc.includes("petrochemical") || desc.includes("steel") || desc.includes("coal") || desc.includes("mining") || desc.includes("refinery")) ? 25
    : (desc.includes("urban") || desc.includes("traffic") || city.so2 >= 15) ? 18
    : (desc.includes("clean") || desc.includes("green") || city.chloride <= 5) ? 10
    : 14;
  const windSpeed =
    (desc.includes("cyclone") || desc.includes("strong wind")) ? 6.0
    : (desc.includes("coastal") || desc.includes("marine") || desc.includes("sea") || desc.includes("port") || desc.includes("gulf")) ? 5.0
    : (desc.includes("plateau") || desc.includes("desert") || desc.includes("semi-arid")) ? 4.0
    : 3.5;
  return { rainfall, uvIndex, nox, windSpeed };
}

export function inferMaterialSusceptibility(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("stainless") || lower.includes("duplex")) return "Low";
  if (lower.includes("galvanized")) return "Low-Moderate";
  if (lower.includes("copper") || lower.includes("brass") || lower.includes("bronze")) return "Low";
  if (lower.includes("epoxy") || lower.includes("coating") || lower.includes("lining")) return "Very Low";
  if (lower.includes("aluminum")) return "Moderate";
  if (lower.includes("steel") || lower.includes("fe415") || lower.includes("fe500") || lower.includes("fe550")) return "High";
  if (lower.includes("iron") || lower.includes("wrought")) return "High";
  if (lower.includes("concrete") || lower.includes("mortar") || lower.includes("plaster")) return "Moderate";
  if (lower.includes("brick") || lower.includes("block") || lower.includes("stone") || lower.includes("granite") || lower.includes("basalt") || lower.includes("sandstone")) return "Very Low";
  if (lower.includes("wood") || lower.includes("teak") || lower.includes("bamboo")) return "Low";
  if (lower.includes("glass") || lower.includes("gfrp") || lower.includes("cfrp") || lower.includes("carbon")) return "Very Low";
  if (lower.includes("hppe") || lower.includes("pvc") || lower.includes("rubber") || lower.includes("silicone")) return "Very Low";
  return "Moderate";
}

export function inferMaterialRole(name: string, _assetName: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("concrete")) return "Structural — compressive load bearing";
  if (lower.includes("steel") || lower.includes("fe415") || lower.includes("fe500") || lower.includes("fe550")) return "Reinforcement — tensile load bearing";
  if (lower.includes("brick") || lower.includes("block") || lower.includes("aac")) return "Infill masonry — non-structural enclosure";
  if (lower.includes("mortar")) return "Binding — masonry jointing";
  if (lower.includes("plaster")) return "Protective — surface finish";
  if (lower.includes("epoxy") || lower.includes("coating")) return "Protective — corrosion barrier";
  if (lower.includes("lining")) return "Protective — internal water barrier";
  if (lower.includes("stone") || lower.includes("granite") || lower.includes("basalt") || lower.includes("sandstone")) return "Cladding / architectural finish";
  if (lower.includes("glass")) return "Architectural — fenestration";
  if (lower.includes("wood") || lower.includes("teak")) return "Architectural — joinery / finish";
  if (lower.includes("cathodic")) return "Protection — CP system anode";
  if (lower.includes("cable")) return "Structural — tension element";
  if (lower.includes("gfrp") || lower.includes("cfrp") || lower.includes("carbon")) return "Reinforcement — non-metallic composite";
  if (lower.includes("aluminum")) return "Architectural — lightweight cladding";
  if (lower.includes("sulphate") || lower.includes("resisting")) return "Binding — sulfate-resistant binder";
  if (lower.includes("stainless")) return "Architectural / structural — corrosion-resistant";
  if (lower.includes("galvanized")) return "Secondary structural — corrosion-protected";
  if (lower.includes("wrought") || lower.includes("iron")) return "Historical — heritage structural element";
  if (lower.includes("lime")) return "Binding — heritage mortar conservation";
  return "Construction material";
}

export function inferDegradationMechanisms(name: string): string[] {
  const lower = name.toLowerCase();
  const mechs: string[] = [];
  if (lower.includes("steel") || lower.includes("iron")) {
    mechs.push("Uniform corrosion", "Pitting corrosion");
    if (!lower.includes("stainless")) mechs.push("Galvanic corrosion at connections");
  }
  if (lower.includes("concrete") || lower.includes("mortar") || lower.includes("plaster")) {
    mechs.push("Carbonation-induced rebar corrosion", "Chloride ingress");
    mechs.push("Freeze-thaw cycling", "Sulfate attack");
  }
  if (lower.includes("wood") || lower.includes("teak")) {
    mechs.push("Biological decay (fungi/termites)", "Moisture-induced swelling");
  }
  if (lower.includes("coating") || lower.includes("epoxy") || lower.includes("lining")) {
    mechs.push("UV degradation", "Moisture permeation");
  }
  if (lower.includes("rubber") || lower.includes("silicone")) {
    mechs.push("Thermal aging", "Ozone cracking");
  }
  if (lower.includes("aluminum")) {
    mechs.push("Pitting corrosion in chloride environments", "Galvanic corrosion with steel");
  }
  if (mechs.length === 0) mechs.push("Environmental surface degradation");
  return mechs;
}
