import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, ArrowRight, BarChart3, CheckCircle2, ChevronLeft, ChevronRight,
  Clock, Cpu, FlaskConical, Globe, Shield, TrendingUp, AlertTriangle, Zap,
  Info, Layers, Thermometer, Wind, Droplets, Sun, Gauge,
  FileText, MapPin, Building2, Database, RotateCcw
} from "lucide-react";
import { CorrosionToast } from "../../components/ui";
import { LayoutShell } from "../../components/LayoutShell";
import { EmptyState } from "../../components/ui-states";
import { CITIES, ASSET_PROFILES, MATERIAL_CATEGORIES, MaterialEntry, DataSourceLevel, fetchBackendMaterials } from "../../data/modelData";
import { getCategoryFromRate, getCategoryBadgeColor, computeSeasonalRange, ISO_REFERENCE_TABLE, runMonteCarlo, computePittingAssessment, computeCreviceAssessment } from "../../utils/corrosionRate";
import { useMouseLighting } from "../../hooks/useCinematicAnimations";
import { publicPredict, PublicPredictResponse, PerMaterialResult } from "../../utils/api";
import SCCResultDisplay from "../../components/results/SCCResultDisplay";
import SoilCorrosivityDisplay from "../../components/results/SoilCorrosivityDisplay";
import ConcreteChlorideDisplay from "../../components/results/ConcreteChlorideDisplay";
import CPDesignDisplay from "../../components/results/CPDesignDisplay";
import ErosionCorrosionDisplay from "../../components/results/ErosionCorrosionDisplay";
import ReliabilityDisplay from "../../components/results/ReliabilityDisplay";
import CO2H2SDisplay from "../../components/results/CO2H2SDisplay";
import PittingAssessmentDisplay from "../../components/results/PittingAssessmentDisplay";
import CreviceSusceptibilityDisplay from "../../components/results/CreviceSusceptibilityDisplay";
import ClimateAdaptiveDisplay from "../../components/results/ClimateAdaptiveDisplay";
import MonteCarloPanel from "../../components/MonteCarloPanel";
import PittingCrevicePanel from "../../components/PittingCrevicePanel";
import MaterialLibraryPanel from "../../components/MaterialLibraryPanel";
import { downloadPdfReport } from "../../utils/clientPdfGenerator";


/* ─── Types ─── */

type WorkflowStep = "select-asset" | "verify-materials" | "verify-environment" | "final-review" | "results";

interface AssetSelection {
  asset: typeof ASSET_PROFILES[0] | null;
  city: typeof CITIES[0] | null;
}

interface SimulationResult {
  id: string;
  timestamp: string;
  assetName: string;
  cityName: string;
  dataSource: DataSourceLevel;
  materials: Array<{ name: string; role: string; susceptibility: string; rateMmYr: number; contributionPct: number; remainingLife: number }>;
  environmentalParams: { temperature: number; humidity: number; chloride: number; so2: number; rainfall: number; uvIndex: number; nox: number; windSpeed: number };
  corrosionRateMmYr: number;
  category: string;
  categoryDescription: string;
  estimatedLifespanYears: number;
  riskScore: number;
  riskClassification: string;
  confidenceScore: number;
  structuralHealthIndex: number;
  materialDegradationIndex: number;
  environmentalSeverity: number;
  recommendationSummary: string;
  recommendations: string[];
  degradationMechanisms: string[];
  primaryFactors: string[];
  mostVulnerableMaterials: string[];
  methodologyNotes: string[];
  limitations: string[];
  dryRateMmYr: number;
  monsoonRateMmYr: number;
  coatingAssessment?: import("../../utils/api").CoatingAssessmentData | null;
  galvanicAssessment?: import("../../utils/api").GalvanicAssessmentData | null;
  corrosionFatigueAssessment?: import("../../utils/api").CorrosionFatigueAssessmentData | null;
  sccHicScreening?: import("../../utils/api").SCCScreeningReportData | null;
  soilCorrosivity?: import("../../utils/api").SoilCorrosivityData | null;
  concreteChloride?: import("../../utils/api").ConcreteChlorideData | null;
  cathodicProtection?: import("../../utils/api").CPDesignData | null;
  erosionCorrosion?: import("../../utils/api").ErosionCorrosionData | null;
  reliabilityAssessment?: import("../../utils/api").ReliabilityData | null;
  co2H2sCorrosion?: import("../../utils/api").CO2H2SCorrosionData | null;
  microclimateZone?: string | null;
  pittingAssessment?: Record<string, unknown> | null;
  creviceSusceptibility?: Record<string, unknown> | null;
  climateAdaptiveDegradation?: Record<string, unknown> | null;
  monteCarloUncertainty?: {
    mean: number;
    stdDev: number;
    ci50: { lower: number; upper: number };
    ci90: { lower: number; upper: number };
    ci95: { lower: number; upper: number };
    ci99: { lower: number; upper: number };
    samples: number;
    sensitivityAnalysis: { parameter: string; correlation: number; impact: string }[];
  } | null;
  pittingResult?: {
    uniformRateMmYr: number;
    pittingFactor: number;
    maxPitDepthMm: number;
    pittingRateMmYr: number;
    riskLevel: string;
    description: string;
  } | null;
  creviceResult?: {
    uniformRateMmYr: number;
    creviceFactor: number;
    creviceDepthMm: number;
    creviceRateMmYr: number;
    riskLevel: string;
    description: string;
  } | null;
}

/* ─── Helper Functions ─── */

function getRiskBadgeColor(risk: string): string {
  if (!risk) return "bg-white/5 border-white/10 text-white/40";
  const key = risk.toLowerCase();
  if (key === "critical") return "bg-magenta/15 border-magenta/30 text-magenta";
  if (key === "high") return "bg-signal/15 border-signal/30 text-signal";
  if (key === "moderate") return "bg-blue/15 border-blue/30 text-blue";
  if (key === "low") return "bg-emerald-500/15 border-emerald-500/30 text-emerald-400";
  if (key === "negligible") return "bg-white/5 border-white/10 text-white/40";
  return "bg-white/5 border-white/10 text-white/40";
}

function getRiskDotColor(risk: string): string {
  if (!risk) return "bg-white/30";
  const key = risk.toLowerCase();
  if (key === "critical") return "bg-magenta";
  if (key === "high") return "bg-signal";
  if (key === "moderate") return "bg-blue";
  if (key === "low") return "bg-emerald-400";
  return "bg-white/30";
}

function getConfidenceColor(score: number): string {
  if (score === undefined || score === null) return "text-secondary";
  if (score >= 80) return "text-emerald-400";
  if (score >= 60) return "text-blue";
  if (score >= 40) return "text-yellow-400";
  return "text-signal";
}

/* ─── Data Source Badge ─── */
function getDataSourceBadge(source: DataSourceLevel): { label: string; color: string; tooltip: string } {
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

/* ─── Material Lookup from 93-material database ─── */

/** Build a flat name-to-MaterialEntry lookup from MATERIAL_CATEGORIES */
function buildMaterialLookup(): Map<string, MaterialEntry> {
  const map = new Map<string, MaterialEntry>();
  for (const cat of MATERIAL_CATEGORIES) {
    for (const mat of cat.materials) {
      map.set(mat.name, mat);
    }
  }
  return map;
}

const materialLookup = buildMaterialLookup();

/**
 * Parse corrosionSusceptibility string to a numeric factor (0-1 scale).
 * "Very Low" → 0.05, "Low" → 0.15, "Moderate" → 0.55, "High" → 0.85, "Very High" → 1.0
 */
function susceptibilityToFactor(susceptibility: string): number {
  const s = susceptibility.toLowerCase();
  if (s.includes("very high")) return 1.0;
  if (s.includes("high")) return 0.85;
  if (s.includes("moderate")) return 0.55;
  if (s.includes("low-moderate") || s.includes("low moderate")) return 0.25;
  if (s.includes("low")) return 0.15;
  if (s.includes("very low")) return 0.05;
  return 0.5; // default
}

/** Extract the base corrosion susceptibility level from a field string like "Moderate (rebar corrosion)" */
function getSusceptibilityLevel(susceptibility: string): string {
  const s = susceptibility.toLowerCase();
  if (s.startsWith("very high")) return "Very High";
  if (s.startsWith("high")) return "High";
  if (s.startsWith("moderate")) return "Moderate";
  if (s.startsWith("low")) return "Low";
  if (s.startsWith("very low")) return "Very Low";
  return "Moderate";
}

/* ─── Environmental parameter estimation from city data ─── */

/**
 * Estimate additional environmental parameters (rainfall, UV, NOx, wind speed)
 * from existing CityData fields. These values are not stored directly in the
 * city database, so we infer them from the city description, ISO category,
 * and environmental parameters that ARE available (humidity, temperature,
 * chloride, SO2).
 */
function estimateEnvParams(city: typeof CITIES[0]): { rainfall: number; uvIndex: number; nox: number; windSpeed: number } {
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

/* ─── Material susceptibility mapping (fallback when not in DB) ─── */

function inferMaterialSusceptibility(name: string): string {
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

function inferMaterialRole(name: string, assetName: string): string {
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

function inferDegradationMechanisms(name: string): string[] {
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

/* ─── Default component ─── */

/* --- Safe number formatting helper (handles null/undefined gracefully) --- */
function safeToFixed(value: any, decimals: number): string {
  if (value === null || value === undefined || isNaN(Number(value))) return "\u2014";
  return Number(value).toFixed(decimals);
}

export default function SimulationsPage() {
  const contentRef = useRef<HTMLDivElement | null>(null);
  useMouseLighting(contentRef, { color: "rgba(107, 158, 255, 0.035)", size: 350 });

  /* ─── Workflow State ─── */
  const [step, setStep] = useState<WorkflowStep>("select-asset");
  const [assetSelection, setAssetSelection] = useState<AssetSelection>({ asset: null, city: null });
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [removedMaterials, setRemovedMaterials] = useState<string[]>([]);
  const [envParams, setEnvParams] = useState({ temperature: 25, humidity: 65, chloride: 20, so2: 15, rainfall: 800, uvIndex: 6, nox: 12, windSpeed: 3.5 });
  const [useCustomEnv, setUseCustomEnv] = useState(false);
  /* ─── Coating & Loading Parameters ─── */
  const [coatingType, setCoatingType] = useState<string>("");
  const [coatingAgeYears, setCoatingAgeYears] = useState<number>(0);
  const [coatingDftUm, setCoatingDftUm] = useState<number>(250);
  const [loadingStressMpa, setLoadingStressMpa] = useState<number>(0);
  const [fatigueCyclesPerYear, setFatigueCyclesPerYear] = useState<number>(100000);
  const [enableGalvanic, setEnableGalvanic] = useState<boolean>(false);
  const [co2PartialPressure, setCo2PartialPressure] = useState<number>(0);
  const [h2sPartialPressure, setH2sPartialPressure] = useState<number>(0);
  const [flowVelocity, setFlowVelocity] = useState<number | null>(null);
  const [pipeId, setPipeId] = useState<number | null>(null);
  const [dissolvedOxygen, setDissolvedOxygen] = useState<number | null>(null);
  const [initialWallThickness, setInitialWallThickness] = useState<number | null>(null);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  

  // Fetch backend engineering alloys on mount
  const [backendCategories, setBackendCategories] = useState<typeof MATERIAL_CATEGORIES>([]);
  useEffect(() => {
    fetchBackendMaterials().then(setBackendCategories);
  }, []);
const [showResultsList, setShowResultsList] = useState(false);
  const [savedResults, setSavedResults] = useState<SimulationResult[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showMaterialPicker, setShowMaterialPicker] = useState(false);
  const [materialSearch, setMaterialSearch] = useState("");
  const [toasts, setToasts] = useState<Array<{ id: string; type: "passivation" | "depassivation" | "failure" | "info"; title: string; message?: string }>>([]);


  const addToast = useCallback((type: "passivation" | "depassivation" | "failure" | "info", title: string, message?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts(prev => [...prev, { id, type, title, message }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Load saved prediction from sessionStorage (from homepage Full Engineering Report button)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = sessionStorage.getItem('pcm_last_prediction');
        if (stored) {
          const parsed = JSON.parse(stored);
          sessionStorage.removeItem('pcm_last_prediction');
          // Transform homepage result format to SimulationResult format
          if (parsed.corrosionRate && !parsed.corrosionRateMmYr) {
            parsed.corrosionRateMmYr = parseFloat(parsed.corrosionRate) || 0;
            parsed.estimatedLifespanYears = parseFloat(parsed.lifespan) || 0;
            parsed.riskClassification = parsed.riskLevel || 'Unknown';
            parsed.assetName = parsed.asset || 'Unknown Asset';
            parsed.cityName = parsed.city || 'Unknown City';
            parsed.category = getCategoryFromRate((parsed.corrosionRateMmYr || 0) * 1000).category;
            parsed.categoryDescription = getCategoryFromRate((parsed.corrosionRateMmYr || 0) * 1000).description;
            parsed.dataSource = 'INFERRED';
            parsed.confidenceScore = 72;
            parsed.structuralHealthIndex = Math.max(10, Math.min(100, Math.round(100 - (parsed.riskScore || 0) * 0.6)));
            parsed.materialDegradationIndex = Math.round((parsed.corrosionRateMmYr || 0) * 200);
            parsed.environmentalSeverity = Math.round((parsed.riskScore || 0) * 0.8);
            parsed.recommendations = ['Review engineering report for detailed recommendations.'];
            parsed.degradationMechanisms = ['Uniform corrosion'];
            parsed.primaryFactors = ['Environmental exposure conditions'];
            parsed.mostVulnerableMaterials = [];
            parsed.methodologyNotes = ['Homepage prediction - see full simulation for detailed methodology.'];
            parsed.limitations = ['Quick prediction from homepage. Run a full simulation for complete analysis.'];
            parsed.dryRateMmYr = (parsed.corrosionRateMmYr || 0) * 0.7;
            parsed.monsoonRateMmYr = (parsed.corrosionRateMmYr || 0) * 1.5;
            parsed.materials = (parsed.perMaterialRates || []).map((pm: any) => ({
              name: pm.material,
              role: 'Construction material',
              susceptibility: 'Moderate',
              rateMmYr: parseFloat(pm.rate) || 0,
              contributionPct: 0,
              remainingLife: parseFloat(parsed.lifespan) || 0,
            }));
            parsed.environmentalParams = parsed.envParams || {
              temperature: 25, humidity: 65, chloride: 20, so2: 0, rainfall: 800, uvIndex: 6, nox: 12, windSpeed: 3.5,
            };
            parsed.id = `homepage-${Date.now()}`;
            parsed.timestamp = new Date().toISOString();
            parsed.recommendationSummary = `For ${parsed.assetName} in ${parsed.cityName}: estimated corrosion rate ${safeToFixed(parsed.corrosionRateMmYr, 4)} mm/yr, projected lifespan ${safeToFixed(parsed.estimatedLifespanYears, 1)} years, risk classification: ${parsed.riskClassification}.`;
          }
          setSavedResults([parsed as SimulationResult]);
        }
      } catch (e) {}
    }
  }, []);

  /* ─── Derived ─── */
  const filteredAssets = useMemo(() => {
    if (!searchQuery) return ASSET_PROFILES;
    const q = searchQuery.toLowerCase();
    return ASSET_PROFILES.filter(a =>
      a.name.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q) ||
      (a.city && a.city.toLowerCase().includes(q)) ||
      a.materials.some(m => m.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  const selectedAssetMaterials = useMemo(() => {
    if (!assetSelection.asset) return [];
    if (selectedMaterials.length > 0) return selectedMaterials;
    return assetSelection.asset.materials;
  }, [assetSelection.asset, selectedMaterials]);

  /* ─── City from asset ─── */
  useEffect(() => {
    const currentAsset = assetSelection.asset;
    const cityName = currentAsset?.city;
    if (currentAsset && cityName) {
      const city = CITIES.find(c => c.name.toLowerCase() === cityName.toLowerCase());
      if (city) {
        setAssetSelection(prev => ({ ...prev, city }));
        const estimated = estimateEnvParams(city);
        setEnvParams({
            temperature: city.temperature,
            humidity: city.humidity,
            chloride: city.chloride,
            so2: city.so2,
            rainfall: estimated.rainfall,
            uvIndex: estimated.uvIndex,
            nox: estimated.nox,
            windSpeed: estimated.windSpeed,
          });
      }
    }
  }, [assetSelection.asset?.id]);

  /* ─── Step Management ─── */
  function goToStep(s: WorkflowStep) { setStep(s); window.scrollTo({ top: 0, behavior: "smooth" }); }

  function selectAsset(asset: typeof ASSET_PROFILES[0]) {
    setAssetSelection({ asset, city: null });
    setSelectedMaterials([]);
    setRemovedMaterials([]);
    setResult(null);
    goToStep("verify-materials");
  }

  function toggleMaterial(name: string) {
    const asset = assetSelection.asset;
    if (!asset) return;
    /* If selectedMaterials is empty, we're using asset defaults — initialize by removing this one */
    if (selectedMaterials.length === 0) {
      const others = asset.materials.filter(m => m !== name);
      setSelectedMaterials(others);
      setRemovedMaterials([name]);
      return;
    }
    /* Normal toggle: if already selected, remove it; otherwise add it back */
    if (selectedMaterials.includes(name)) {
      setSelectedMaterials(prev => prev.filter(m => m !== name));
      setRemovedMaterials(prev => [...prev, name]);
    } else {
      setSelectedMaterials(prev => [...prev, name]);
      setRemovedMaterials(prev => prev.filter(m => m !== name));
    }
  }

  function restoreDefaults() {
    if (assetSelection.city) {
      const estimated = estimateEnvParams(assetSelection.city);
      setEnvParams({
        temperature: assetSelection.city.temperature,
        humidity: assetSelection.city.humidity,
        chloride: assetSelection.city.chloride,
        so2: assetSelection.city.so2,
        rainfall: estimated.rainfall,
        uvIndex: estimated.uvIndex,
        nox: estimated.nox,
        windSpeed: estimated.windSpeed,
      });
    }
    setUseCustomEnv(false);
  }

  /* ─── Run Simulation ─── */
  async function runSimulation() {
    if (!assetSelection.asset) return;
    setLoading(true);

    const materials = selectedAssetMaterials.length > 0 ? selectedAssetMaterials : assetSelection.asset!.materials;
    const city = assetSelection.city || CITIES[0];

    try {
      // Call the backend physics engine for real calculations
      const response = await publicPredict({
        city_name: city.name,
        asset_name: assetSelection.asset.name,
        material_names: materials,
        exposed_area_m2: 1.0,
        exposure_time_hours: 87600,
        coating_type: coatingType || null,
        coating_age_years: coatingAgeYears || null,
        coating_dft_um: coatingDftUm || null,
        loading_stress_mpa: loadingStressMpa || null,
        fatigue_cycles_per_year: fatigueCyclesPerYear || null,
        enable_galvanic_assessment: enableGalvanic,
        co2_partial_pressure_bar: co2PartialPressure || null,
        h2s_partial_pressure_bar: h2sPartialPressure || null,
        flow_velocity_ms: flowVelocity,
        pipe_id_mm: pipeId,
        dissolved_oxygen_ppb: dissolvedOxygen,
        initial_wall_thickness_mm: initialWallThickness,
      });

      const rate = response.composite_corrosion_rate_mm_per_year;
      const { category, description } = getCategoryFromRate(rate * 1000);
      const seasonal = computeSeasonalRange({
        temperature: envParams.temperature,
        humidity: envParams.humidity,
        chloride: envParams.chloride,
        so2: envParams.so2,
      });

      const riskScore = Math.min(100, Math.round((rate / 0.2) * 100));
      const risk = riskScore > 75 ? "Critical" : riskScore > 55 ? "High" : riskScore > 35 ? "Moderate" : "Low";
      /* ─── Deterministic confidence from city data source ─── */
      const confidence = city.dataSource === "PUBLISHED_STUDY" ? 85
        : city.dataSource === "ISO_STANDARD" ? 72
        : city.dataSource === "USER_CALIBRATED" ? 90
        : 55; // INFERRED
      /* ─── Deterministic lifespan: critical section loss (1.5mm) / corrosion rate, clamped to material design life ─── */
      const rawLifespan = 1.5 / rate;
      const designLifespan = Math.max(...materials.map(m => {
        const entry = materialLookup.get(m);
        return entry ? entry.engineeringProperties.expectedServiceLifeYears : 50;
      }).filter(y => y > 0));
      const lifespan = Math.max(1, Math.min(designLifespan, Math.round(rawLifespan * 10) / 10));

      /* ─── Deterministic per-material details from 93-material engineeringProperties database ─── */
      const materialDetails = materials.map((matName) => {
        const entry = materialLookup.get(matName);
        const dbSusceptibility = entry
          ? getSusceptibilityLevel(entry.engineeringProperties.corrosionSusceptibility)
          : inferMaterialSusceptibility(matName);
        const factor = entry
          ? susceptibilityToFactor(entry.engineeringProperties.corrosionSusceptibility)
          : susceptibilityToFactor(dbSusceptibility);
        const matRate = rate * factor;
        const serviceLife = entry ? entry.engineeringProperties.expectedServiceLifeYears : 50;
        const remainingLife = serviceLife > 0
          ? Math.max(1, Math.round(Math.min(serviceLife * 0.8, serviceLife / (1 + rate * 10)) * 10) / 10)
          : Math.max(1, Math.round(lifespan * 0.5 * 10) / 10);
        return {
          name: matName,
          role: inferMaterialRole(matName, assetSelection.asset!.name),
          susceptibility: dbSusceptibility,
          rateMmYr: Math.round(matRate * 10000) / 10000,
          contributionPct: 0,
          remainingLife,
        };
      });
      /* Deterministic contribution: normalized by susceptibility factor */
      const totalFactor = materialDetails.reduce((s, m) => s + susceptibilityToFactor(m.susceptibility), 0);
      materialDetails.forEach(m => {
        m.contributionPct = Math.round((susceptibilityToFactor(m.susceptibility) / totalFactor) * 1000) / 10;
      });

      const mostVuln = materialDetails
        .filter(m => m.susceptibility === "High" || m.susceptibility === "Very High")
        .slice(0, 3)
        .map(m => m.name);

      /* ─── Deterministic degradation mechanisms from material database ─── */
      const allMechs = materials.flatMap(matName => {
        const entry = materialLookup.get(matName);
        if (entry && entry.engineeringProperties.degradationMechanisms) {
          return entry.engineeringProperties.degradationMechanisms.split(", ").map(s => s.trim());
        }
        return inferDegradationMechanisms(matName);
      });
      const uniqueMechs = [...new Set(allMechs)].slice(0, 5);

      const recommendations = [
        riskScore > 50 ? `Apply protective coating system (ISO 12944 C${category[1] === "X" ? "5" : category[1]} compatible) to all exposed steel elements.` : `Standard protective coating per ISO 12944 sufficient for current corrosivity.`,
        `Schedule annual visual inspection for ${mostVuln.slice(0, 2).join(" and ") || "critical elements"}.`,
        `Install corrosion monitoring coupons at representative locations for long-term trend analysis.`,
        riskScore > 40 ? `Consider cathodic protection (CP) for buried/submerged components.` : `No CP required at current corrosivity levels.`,
        `Maintain drainage systems to prevent moisture accumulation on structural elements.`,
        // Dynamic recommendations from new assessments
        ...response.scc_hic_screening && response.scc_hic_screening?.results?.length > 0 && response.scc_hic_screening?.results.some((r) => r.severity === "HIGH" || r.severity === "CRITICAL") ? [
          `SCC/HIC screening identified ${response.scc_hic_screening?.results.filter((r) => r.severity === "HIGH" || r.severity === "CRITICAL").length} high-severity mechanism(s) — verify material selection per NACE MR0175/ISO 15156.`,
        ] : [],
        ...response.soil_corrosivity && response.soil_corrosivity?.category != null && response.soil_corrosivity.category !== "LOW" ? [
          `Soil corrosivity: ${response.soil_corrosivity?.category} — consider enhanced coating or CP for buried sections per NACE SP0169.`,
        ] : [],
        ...response.concrete_chloride && response.concrete_chloride?.time_to_initiation_years < 25 ? [
          `Chloride-induced corrosion initiation predicted in ${safeToFixed(response.concrete_chloride?.time_to_initiation_years, 1)} years — consider migrating to low-permeability concrete or surface treatment.`,
        ] : [],
        ...response.cathodic_protection ? [
          `CP system required: ${safeToFixed(response.cathodic_protection?.protection_current_a, 2)} μA/cm², anode mass ${safeToFixed(response.cathodic_protection?.total_anode_mass_kg, 0)} kg for ${response.cathodic_protection?.anode_life_years ?? "N/A"}-year design life.`,
        ] : [],
        ...response.erosion_corrosion && response.erosion_corrosion?.flow_regime !== "none" ? [
          `Erosion-corrosion regime: ${response.erosion_corrosion?.flow_regime} — combined rate ${safeToFixed(response.erosion_corrosion?.combined_rate_mm_per_year, 4)} mm/yr — monitor wall thinning at bends and restrictions.`,
        ] : [],
        ...response.co2_h2s_corrosion && response.co2_h2s_corrosion?.regime !== "none" ? [
          `CO2/H2S corrosion active (${response.co2_h2s_corrosion?.regime} regime) — verify material grade per NACE MR0175 for sour service.`,
        ] : [],
        ...response.reliability_assessment && response.reliability_assessment?.reliability_index_beta < 3.7 ? [
          `Reliability index ${safeToFixed(response.reliability_assessment?.reliability_index_beta, 2)} below target (β ≥ 3.7) — structural strengthening or load reduction recommended per ISO 2394.`,
        ] : [],
      ];

      const primaryFactors = [
        envParams.humidity > 70 ? `High relative humidity (${envParams.humidity}%) accelerates electrochemical corrosion rates.` : `Moderate humidity (${envParams.humidity}%) — moderate corrosion acceleration.`,
        envParams.chloride > 50 ? `Elevated chloride deposition (${envParams.chloride} mg/m²/day) from marine influence significantly increases pitting risk.` : `Low chloride levels — minimal pitting corrosion risk.`,
        envParams.so2 > 20 ? `Industrial SO₂ pollution (${envParams.so2} mg/m²/day) drives acidic corrosion mechanisms.` : `Low SO₂ levels — minimal acid corrosion.`,
        envParams.temperature > 28 ? `High temperature (${envParams.temperature}°C) increases reaction kinetics per Arrhenius equation.` : `Moderate temperature — standard reaction kinetics.`,
      ];

      const methodNotes = [
        `ISO 9223:2012 dose-response function for carbon steel first-year corrosion rate.`,
        `ISO 9224:2012 applied for long-term corrosion progression (bi-linear or power-law).`,
        `Regional calibration applied using ${city.name} environmental dataset.`,
        `Material weighting derived from relative surface area and corrosion susceptibility.`,
        `Lifespan estimation based on critical material reaching 10% section loss threshold.`,
      ];

      const limitations = [
        `Prediction based on annual average environmental parameters — seasonal extremes may accelerate rates.`,
        `First-year corrosion rate extrapolated to service life using ISO 9224 power-law coefficient n=0.5.`,
        `Material performance based on published data — site-specific validation recommended.`,
        `Does not account for localized effects (splash zones, crevices, stagnant water).`,
        `Maintenance and protective coating performance assumed per standard industry practice.`,
      ];

      const simResult: SimulationResult = {
        id: `sim-${Date.now()}`,
        timestamp: new Date().toISOString(),
        assetName: assetSelection.asset!.name,
        cityName: city.name,
        dataSource: city.dataSource,
        materials: materialDetails,
        environmentalParams: { ...envParams },
        corrosionRateMmYr: rate,
        category: category,
        categoryDescription: description,
        estimatedLifespanYears: lifespan,
        riskScore,
        riskClassification: risk,
        confidenceScore: confidence,
        structuralHealthIndex: Math.max(10, Math.min(100, Math.round(100 - riskScore * 0.6))),
        materialDegradationIndex: Math.round(rate * 200),
        environmentalSeverity: Math.round((envParams.humidity / 100 + envParams.chloride / 200 + envParams.so2 / 50) / 3 * 100),
        recommendationSummary: `For ${assetSelection.asset!.name} in ${city.name}: estimated corrosion rate ${safeToFixed(rate, 4)} mm/yr (ISO ${category}), projected lifespan ${safeToFixed(lifespan, 1)} years, risk classification: ${risk}.`,
        recommendations,
        degradationMechanisms: uniqueMechs,
        primaryFactors,
        mostVulnerableMaterials: mostVuln,
        methodologyNotes: methodNotes,
        limitations,
        dryRateMmYr: seasonal.dryRateMmYr,
        monsoonRateMmYr: seasonal.monsoonRateMmYr,
        coatingAssessment: response.coating_assessment,
        galvanicAssessment: response.galvanic_assessment,
        corrosionFatigueAssessment: response.corrosion_fatigue_assessment,
        sccHicScreening: response.scc_hic_screening ?? null,
        soilCorrosivity: response.soil_corrosivity ?? null,
        concreteChloride: response.concrete_chloride ?? null,
        cathodicProtection: response.cathodic_protection ?? null,
        erosionCorrosion: response.erosion_corrosion ?? null,
        reliabilityAssessment: response.reliability_assessment ?? null,
        co2H2sCorrosion: response.co2_h2s_corrosion ?? null,
        microclimateZone: response.microclimate_zone ?? null,
        pittingAssessment: response.pitting_assessment ?? null,
        creviceSusceptibility: response.crevice_susceptibility ?? null,
        climateAdaptiveDegradation: response.climate_adaptive_degradation ?? null,
        monteCarloUncertainty: runMonteCarlo({ temperature: envParams.temperature, humidity: envParams.humidity, chloride: envParams.chloride, so2: envParams.so2 }, 1000),
        pittingResult: computePittingAssessment(rate, envParams.chloride, envParams.temperature, materials[0]?.toLowerCase().includes('steel') ? 'carbon_steel' : 'stainless'),
        creviceResult: computeCreviceAssessment(rate, envParams.temperature),
      };

      setResult(simResult);
      setSavedResults(prev => [simResult, ...prev].slice(0, 25));
      // Clear sessionStorage flag if coming from homepage
      try { sessionStorage.removeItem('pcm_last_prediction'); } catch (e) {}
      setLoading(false);
      goToStep("results");

      // Show toast notification
      if (riskScore > 70) {
        addToast("failure", `Critical Risk: ${assetSelection.asset!.name}`, `Corrosion rate ${safeToFixed(rate, 4)} mm/yr — risk classification: ${risk}. Immediate inspection recommended.`);
      } else if (riskScore > 40) {
        addToast("depassivation", `Simulation Complete: ${assetSelection.asset!.name}`, `Moderate-to-high risk (${risk}) — corrosion rate ${safeToFixed(rate, 4)} mm/yr, lifespan ${safeToFixed(lifespan, 1)} years.`);
      } else {
        addToast("passivation", `Simulation Complete: ${assetSelection.asset!.name}`, `Low risk (${risk}) — corrosion rate ${safeToFixed(rate, 4)} mm/yr, estimated lifespan ${safeToFixed(lifespan, 1)} years.`);
      }
    } catch (error) {
      if (process.env.NODE_ENV === "development") console.error("Simulation prediction failed:", error);
      setLoading(false);
      addToast("failure", "Simulation Failed", "The backend prediction engine returned an error. Please verify your inputs and try again.");
    }
  }

  /* ─── Step Indicator ─── */
  const steps = [
    { key: "select-asset", label: "Select Asset", icon: Building2 },
    { key: "verify-materials", label: "Materials", icon: Layers },
    { key: "verify-environment", label: "Environment", icon: Thermometer },
    { key: "final-review", label: "Review", icon: CheckCircle2 },
    { key: "results", label: "Report", icon: FileText },
  ];
  const currentStepIndex = steps.findIndex(s => s.key === step);

  return (
    <LayoutShell
      title="Corrosion Prediction Engine"
      subtitle="Multi-step engineering assessment workflow. Select an infrastructure asset, verify materials and environmental parameters, then generate a professional-grade corrosion prediction report."
    >
      {/* ─── Toast Notifications ─── */}
      <div className="fixed bottom-6 right-6 z-[90] flex flex-col gap-3 max-w-sm">
        <AnimatePresence>
          {toasts.map((toast) => (
            <CorrosionToast
              key={toast.id}
              id={toast.id}
              type={toast.type}
              title={toast.title}
              message={toast.message}
              duration={6000}
              onClose={removeToast}
            />
          ))}
        </AnimatePresence>
      </div>

      <div ref={contentRef} className="space-y-6 text-base" style={{ position: "relative", zIndex: 0 }}>
        {/* ─── Step Progress Bar ─── */}
        <div className="glass-telemetry p-4 relative overflow-hidden">
          <div className="absolute -top-16 -right-16 w-36 h-36 rounded-full opacity-[0.07] blur-3xl pointer-events-none" style={{background: "radial-gradient(circle, var(--route-support, #5fd3ff), transparent)"}} />
          <div className="absolute -bottom-8 -left-8 w-24 h-24 rounded-full opacity-[0.05] blur-3xl pointer-events-none" style={{background: "radial-gradient(circle, var(--route-highlight, #ffd071), transparent)"}} />
          <div className="relative flex items-center justify-center gap-1">
            {steps.map((s, i) => (
              <div key={s.key} className="flex items-center gap-0">
                <button
                  onClick={() => { if (i <= currentStepIndex) goToStep(s.key as WorkflowStep); }}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all text-sm font-bold uppercase tracking-wider ${
                    i === currentStepIndex
                      ? "bg-gradient-to-b from-white/[0.06] to-transparent border border-white/[0.12] text-white shadow-[0_0_0_1px_rgba(95,211,255,0.25),0_0_16px_rgba(95,211,255,0.10)]"
                      : i < currentStepIndex
                        ? "bg-emerald-500/8 border border-emerald-500/18 text-emerald-400/90 hover:bg-emerald-500/12 hover:border-emerald-500/25"
                        : "bg-white/[0.015] border border-white/[0.04] text-white/25 hover:bg-white/[0.03] hover:border-white/[0.07] hover:text-white/40"
                  }`}
                >
                  <s.icon className="w-3 h-3" />
                  <span className="hidden sm:inline">{s.label}</span>
                  {i < currentStepIndex && (
                    <svg className="w-2.5 h-2.5 text-emerald-400/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6L9 17l-5-5" /></svg>
                  )}
                </button>
                {i < steps.length - 1 && (
                  <div className={`w-4 sm:w-8 h-px mx-1 ${i < currentStepIndex ? "bg-gradient-to-r from-emerald-500/40 to-emerald-500/10" : "bg-white/[0.05]"}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ================================================================== */}
        {/* STEP 1: SELECT ASSET                                              */}
        {/* ================================================================== */}
        {step === "select-asset" && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
            className="glass-illuminated p-6"
          >
            <div className="flex items-center gap-2.5 mb-6">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 border border-accent/20">
                <Building2 className="w-4 h-4 text-accent" />
              </div>
              <div>
                <h3 className="text-xl md:text-2xl font-black !mb-0 tracking-tight">Select Infrastructure Asset</h3>
                <p className="text-base text-tertiary font-mono mt-0.5">Choose an asset to begin corrosion assessment</p>
              </div>
            </div>

            {/* Search */}
            <div className="mb-5">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search assets by name, city, or material..."
                className="w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.08] text-sm text-white/85 focus:outline-none focus:border-accent/50 transition-all placeholder-white/20"
              />
            </div>

            {/* Asset Grid */}              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 max-h-[480px] overflow-y-auto pr-2">
              {filteredAssets.slice(0, 30).map((asset) => {
                const assetCityName = asset.city;
                const cityData = assetCityName ? CITIES.find(c => c.name.toLowerCase() === assetCityName.toLowerCase()) : null;
                return (
                  <button
                    key={asset.id}
                    onClick={() => selectAsset(asset)}
                    className="group text-left p-4 rounded-xl bg-white/[0.02] border border-white/[0.04] hover:border-accent/20 hover:bg-accent/[0.03] transition-all text-left"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-sm font-semibold text-primary/85 group-hover:text-accent transition-colors">{asset.name}</span>
                      <span className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        asset.category === "Global" ? "bg-blue/10 text-blue border border-blue/20" : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      }`}>
                        {asset.category === "Global" ? "Global" : asset.city}
                      </span>
                    </div>
                    <p className="text-sm text-tertiary line-clamp-2 mb-2">{asset.description}</p>
                    <div className="flex flex-wrap gap-1">
                      {asset.materials.slice(0, 4).map(m => (
                        <span key={m} className="text-xs bg-white/[0.04] px-2 py-0.5 rounded-full text-white/40">{m.split(" ")[0]}</span>
                      ))}
                      {asset.materials.length > 4 && (
                        <span className="text-xs text-white/20 px-1">+{asset.materials.length - 4}</span>
                      )}
                    </div>
                    {cityData && (
                      <div className="mt-2 flex items-center gap-2 text-xs text-white/30">
                        <MapPin className="w-2.5 h-2.5" />
                        <span>{cityData.name} · ISO {cityData.riskClassification.split("—")[0].trim()}</span>
                      </div>
                    )}
                  </button>
                );
              })}{filteredAssets.length === 0 && (
  <EmptyState
    illustration="simulations"
    title="No Assets Match"
    description="No infrastructure assets match your search. Try adjusting your search query."
  />
)}
            </div>
            <p className="mt-4 text-xs text-white/20 font-mono">Showing {Math.min(filteredAssets.length, 30)} of {ASSET_PROFILES.length} asset profiles</p>
          </motion.div>
        )}

        {/* ================================================================== */}
        {/* STEP 2: VERIFY MATERIALS — REDESIGNED                              */}
        {/* ================================================================== */}
        {step === "verify-materials" && assetSelection.asset && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
            className="glass-illuminated p-6 relative overflow-hidden"
          >
            {/* Decorative gradient accent */}
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-blue/5 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-center gap-3 mb-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue/15 border border-blue/30">
                <Layers className="w-5 h-5 text-blue" />
              </div>
              <div>
                <h3 className="text-xl md:text-2xl font-black !mb-0 tracking-tight">Material Composition</h3>
                <p className="text-base text-tertiary font-mono mt-0.5">{assetSelection.asset.name} · {assetSelection.asset.materials.length} default materials</p>
              </div>
            </div>

            {/* Material count summary bar */}
            <div className="flex items-center justify-between mb-5 p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-1.5">
                  {selectedAssetMaterials.slice(0, 5).map((m, i) => (
                    <div
                      key={m}
                      className="w-7 h-7 rounded-full bg-gradient-to-br from-blue/30 to-blue/10 border border-blue/30 flex items-center justify-center text-xs font-bold text-blue"
                      style={{ zIndex: 5 - i }}
                      title={m}
                    >
                      {m[0]}
                    </div>
                  ))}
                  {selectedAssetMaterials.length > 5 && (
                    <div className="w-7 h-7 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-xs text-white/50">
                      +{selectedAssetMaterials.length - 5}
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-base font-bold text-primary">{selectedAssetMaterials.length} Material{selectedAssetMaterials.length !== 1 ? "s" : ""} Selected</p>
                  <p className="text-sm text-tertiary">
                    {selectedMaterials.length === 0
                      ? "Using asset defaults — click to customize"
                      : `${removedMaterials.length} removed, ${selectedMaterials.length - assetSelection.asset.materials.length + removedMaterials.length} added`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowMaterialPicker(true)}
                className="px-3 py-1.5 rounded-lg bg-accent/10 border border-accent/20 text-accent hover:bg-accent/20 transition-all text-sm font-bold flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                Add Material
              </button>
            </div>

            {/* Material cards grid */}
            <div className="grid gap-3 md:grid-cols-2 mb-5">
              {(() => {
                /* Determine active materials for display (merged list without removed) */
                const displayMats = selectedMaterials.length > 0
                  ? assetSelection.asset.materials.filter(m => selectedMaterials.includes(m))
                  : assetSelection.asset.materials;
                /* Show removed ones dimmed at the bottom */
                const removedMats = removedMaterials.filter(m => assetSelection.asset!.materials.includes(m) && (selectedMaterials.length === 0 || !selectedMaterials.includes(m)));
                /* Show all asset materials for toggling */
                const allAssetMats = assetSelection.asset.materials;
                return (
                  <>
                    {allAssetMats.map((matName) => {
                      const isActive = selectedMaterials.length === 0 || selectedMaterials.includes(matName);
                      const isRemoved = removedMaterials.includes(matName);
                      const entry = materialLookup.get(matName);
                      const susceptibility = entry
                        ? getSusceptibilityLevel(entry.engineeringProperties.corrosionSusceptibility)
                        : inferMaterialSusceptibility(matName);
                      const role = entry
                        ? inferMaterialRole(matName, assetSelection.asset!.name)
                        : inferMaterialRole(matName, assetSelection.asset!.name);
                      const serviceLife = entry ? entry.engineeringProperties.expectedServiceLifeYears : null;

                      /* Color coding by susceptibility */
                      const borderColor = isRemoved ? "border-white/[0.04]"
                        : susceptibility === "Very High" || susceptibility === "High" ? "border-signal/30"
                        : susceptibility === "Moderate" ? "border-yellow-500/30"
                        : "border-emerald-500/25";
                      const leftAccent = isRemoved ? "bg-white/[0.04]"
                        : susceptibility === "Very High" || susceptibility === "High" ? "bg-signal"
                        : susceptibility === "Moderate" ? "bg-yellow-500"
                        : "bg-emerald-400";
                      const bgGlow = isRemoved ? ""
                        : susceptibility === "Very High" || susceptibility === "High" ? "bg-signal/[0.02]"
                        : susceptibility === "Moderate" ? "bg-yellow-500/[0.02]"
                        : "bg-emerald-500/[0.02]";

                      return (
                        <motion.div
                          key={matName}
                          layout
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{
                            opacity: isRemoved ? 0.35 : 1,
                            scale: 1,
                          }}
                          transition={{ duration: 0.2 }}
                        >
                          <button
                            onClick={() => toggleMaterial(matName)}
                            className={`w-full text-left relative flex items-start gap-3 p-4 rounded-xl border transition-all overflow-hidden group ${
                              isRemoved
                                ? `${borderColor} ${bgGlow}`
                                : `${borderColor} ${bgGlow} hover:bg-white/[0.04]`
                            }`}
                          >
                            {/* Left accent bar */}
                            <div className={`absolute left-0 top-0 bottom-0 w-0.5 ${leftAccent} transition-opacity ${isRemoved ? "opacity-20" : "opacity-70"}`} />

                            {/* Checkbox */}
                            <div className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${
                              isRemoved
                                ? "border-white/15 bg-transparent"
                                : "border-accent border-2 bg-accent/20 group-hover:bg-accent/30"
                            }`}>
                              {!isRemoved && <CheckCircle2 className="w-3.5 h-3.5 text-accent" strokeWidth={3} />}
                            </div>

                            {/* Material info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`text-base font-bold ${isRemoved ? "text-white/30 line-through" : "text-primary/90"}`}>
                                  {matName}
                                </span>
                                <span className={`text-xs px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider ${
                                  susceptibility === "Very High" || susceptibility === "High" ? "bg-signal/15 text-signal border border-signal/20" :
                                  susceptibility === "Moderate" ? "bg-yellow-500/15 text-yellow-400 border border-yellow-500/20" :
                                  susceptibility === "Low" || susceptibility === "Low-Moderate" ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20" :
                                  "bg-white/[0.05] text-white/40 border border-white/10"
                                }`}>
                                  {susceptibility}
                                </span>
                                {serviceLife && (
                                  <span className="text-xs text-white/30 font-mono">{serviceLife}yr design</span>
                                )}
                              </div>
                              <p className={`text-sm mt-0.5 ${isRemoved ? "text-white/20" : "text-tertiary"}`}>{role}</p>
                              {entry && (
                                <div className="flex flex-wrap gap-1.5 mt-1.5">
                                  {entry.engineeringProperties.degradationMechanisms?.split(", ").slice(0, 2).map(m => (
                                    <span key={m} className={`text-xs px-1.5 py-0.5 rounded-full ${isRemoved ? "bg-white/[0.02] text-white/15" : "bg-white/[0.04] text-white/35"}`}>{m}</span>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Remove/restore hint */}
                            <div className={`shrink-0 self-center ${isRemoved ? "opacity-40" : "opacity-0 group-hover:opacity-60"} transition-opacity`}>
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                {isRemoved
                                  ? <><circle cx="12" cy="12" r="10" /><path d="M12 8v8M8 12h8" /></>
                                  : <path d="M18 6L6 18M6 6l12 12" />
                                }
                              </svg>
                            </div>
                          </button>
                        </motion.div>
                      );
                    })}
                  </>
                );
              })()}
            </div>

            {/* ─── Material Database Modal ─── */}
            {showMaterialPicker && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
                onClick={() => { setShowMaterialPicker(false); setMaterialSearch(""); }}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  onClick={e => e.stopPropagation()}
                  className="w-full max-w-2xl max-h-[80vh] bg-[#0c0f1a] border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
                >
                  {/* Modal header */}
                  <div className="p-5 border-b border-white/[0.06]">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-lg font-black tracking-tight">Material Database</h4>
                      <button
                        onClick={() => { setShowMaterialPicker(false); setMaterialSearch(""); }}
                        className="w-7 h-7 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-center transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 text-white/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={materialSearch}
                      onChange={e => setMaterialSearch(e.target.value)}
                      placeholder="Search across 93 materials by name..."
                      autoFocus
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-base text-white/85 focus:outline-none focus:border-accent/50 transition-all placeholder-white/20"
                    />
                    <p className="text-xs text-white/25 mt-2 font-mono">
                      {[...MATERIAL_CATEGORIES, ...backendCategories].length} categories · {[...MATERIAL_CATEGORIES, ...backendCategories].reduce((s, c) => s + c.materials.length, 0)} total materials
                    </p>
                  </div>

                  {/* Modal body - categorized material list */}
                  <div className="p-5 overflow-y-auto" style={{ maxHeight: "calc(80vh - 140px)" }}>
                    {MATERIAL_CATEGORIES.map(cat => {
                      const filtered = cat.materials.filter(m =>
                        !selectedMaterials.includes(m.name) &&
                        !removedMaterials.includes(m.name) &&
                        (materialSearch === "" || m.name.toLowerCase().includes(materialSearch.toLowerCase()))
                      );
                      if (filtered.length === 0 && materialSearch !== "") return null;
                      if (materialSearch !== "" && filtered.length === 0) return null;
                      return (
                        <div key={cat.category} className="mb-4 last:mb-0">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-white/30">{cat.category}</span>
                            <div className="flex-1 h-px bg-white/[0.04]" />
                            <span className="text-xs text-white/20 font-mono">{filtered.length}</span>
                          </div>
                          <div className="grid gap-1.5">
                            {filtered.slice(0, materialSearch ? 50 : 15).map(m => (
                              <button
                                key={m.name}
                                onClick={() => {
                                  setSelectedMaterials(prev => [...prev, m.name]);
                                }}
                                className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-accent/[0.06] border border-transparent hover:border-accent/20 text-left transition-all group"
                              >
                                <div className="w-5 h-5 rounded border border-dashed border-white/15 flex items-center justify-center group-hover:border-accent/50 group-hover:bg-accent/10 transition-all shrink-0">
                                  <svg className="w-3 h-3 text-white/20 group-hover:text-accent transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <span className="text-sm font-semibold text-white/70 group-hover:text-white transition-colors">{m.name}</span>
                                  <p className="text-xs text-white/30 mt-0.5 line-clamp-1">
                                    {inferMaterialRole(m.name, "")} · {m.engineeringProperties.expectedServiceLifeYears}yr · {m.engineeringProperties.corrosionSusceptibility}
                                  </p>
                                </div>
                                {m.engineeringProperties.density && (
                                  <span className="text-xs text-white/20 font-mono shrink-0">{m.engineeringProperties.density}</span>
                                )}
                              </button>
                            ))}
                            {filtered.length > 15 && materialSearch === "" && (
                              <p className="text-xs text-white/20 text-center py-1">+{filtered.length - 15} more in this category</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {materialSearch !== "" && MATERIAL_CATEGORIES.flatMap(c => c.materials).filter(m =>
                      !selectedMaterials.includes(m.name) && !removedMaterials.includes(m.name) && m.name.toLowerCase().includes(materialSearch.toLowerCase())
                    ).length === 0 && (<EmptyState
      illustration="materials"
      title="No Materials Match"
      description={`No materials match "${materialSearch}". Try a different search term.`}
    />
                    )}
                  </div>

                  {/* Modal footer */}
                  <div className="p-4 border-t border-white/[0.06] flex items-center justify-between">
                    <span className="text-sm text-tertiary">{selectedMaterials.length} materials currently selected</span>
                    <button
                      onClick={() => { setShowMaterialPicker(false); setMaterialSearch(""); }}
                      className="px-4 py-2 rounded-lg bg-accent/15 border border-accent/30 text-accent text-sm font-bold hover:bg-accent/25 transition-all"
                    >
                      Done
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}

            <div className="flex items-center gap-3">
              <button onClick={() => goToStep("select-asset")} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
                <ChevronLeft className="w-4 h-4" /> Change Asset
              </button>
              <div className="flex items-center gap-2 ml-auto">
                <span className="text-sm text-tertiary font-mono">
                  {selectedAssetMaterials.length} material{selectedAssetMaterials.length !== 1 ? "s" : ""}
                </span>
                <button onClick={() => goToStep("verify-environment")} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-accent/20 border border-accent/30 text-xs font-mono font-bold text-accent hover:bg-accent/30 transition-all">
                  Continue <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ================================================================== */}
        {/* STEP 3: VERIFY ENVIRONMENT                                        */}
        {/* ================================================================== */}
        {step === "verify-environment" && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
            className="glass-illuminated p-6"
          >
            <div className="flex items-center gap-2.5 mb-2">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <Globe className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-xl md:text-2xl font-black !mb-0 tracking-tight">Environmental Parameter Verification</h3>
                <p className="text-base text-tertiary font-mono mt-0.5">
                  {assetSelection.city ? `${assetSelection.city.name} · ${assetSelection.city.riskClassification.split("—")[0].trim()}` : "No city data available"}
                </p>
              </div>
            </div>

            {assetSelection.city && (
              <div className="relative mb-6 p-3.5 rounded-xl flex items-start gap-3" style={{background: "linear-gradient(135deg, rgba(95, 211, 255, 0.06), rgba(107, 158, 255, 0.03))", border: "1px solid rgba(95, 211, 255, 0.12)"}}>
                <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <p className="text-sm text-tertiary">
                  Parameters auto-populated from <span style={{fontWeight: 600, color: "#8dd4ff"}}>{assetSelection.city.name}</span> dataset.
                  {useCustomEnv ? " <span class='text-amber-400'>Custom values active</span>" : " Modify values below for site-specific conditions."}
                </p>
              </div>
            )}

            <div className="relative grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-6">
              {[
                { key: "temperature", label: "Temperature", unit: "°C", icon: Thermometer, value: envParams.temperature, desc: "Ambient mean annual", range: "-10 to 55", step: 0.1 },
                { key: "humidity", label: "Relative Humidity", unit: "%", icon: Droplets, value: envParams.humidity, desc: "Mean annual RH", range: "10 to 100", step: 1 },
                { key: "chloride", label: "Chloride Deposition", unit: "mg/m²/day", icon: Wind, value: envParams.chloride, desc: "ISO 9223 S class", range: "0 to 500", step: 1 },
                { key: "so2", label: "SO₂ Deposition", unit: "mg/m²/day", icon: Gauge, value: envParams.so2, desc: "ISO 9223 P class", range: "0 to 200", step: 1 },
                { key: "rainfall", label: "Annual Rainfall", unit: "mm", icon: Droplets, value: envParams.rainfall, desc: "Total yearly precip", range: "0 to 5000", step: 10 },
                { key: "nox", label: "NOₓ Deposition", unit: "mg/m²/day", icon: Wind, value: envParams.nox, desc: "Nitrogen oxide pollution", range: "0 to 100", step: 1 },
                { key: "uvIndex", label: "UV Index", unit: "", icon: Sun, value: envParams.uvIndex, desc: "Solar UV exposure", range: "0 to 11+", step: 1 },
                { key: "windSpeed", label: "Wind Speed", unit: "m/s", icon: Wind, value: envParams.windSpeed, desc: "Mean annual surface", range: "0 to 20", step: 0.1 },
              ].map((field) => (
                <div key={field.key} className="group relative">
                  <div className="env-param-card relative p-3.5 rounded-xl transition-all duration-200" style={{background: "rgba(10, 14, 22, 0.6)", border: "1px solid rgba(255, 255, 255, 0.06)"}}>
                    <div className="absolute inset-0 rounded-xl pointer-events-none opacity-0 group-focus-within:opacity-100 transition-opacity duration-300" style={{boxShadow: "0 0 0 1px rgba(95, 211, 255, 0.25), 0 0 18px rgba(95, 211, 255, 0.08)"}} />
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <field.icon className="w-3 h-3" style={{color: "var(--text-tertiary)"}} />
                        <span className="type-label font-bold uppercase tracking-wider" style={{color: "var(--text-tertiary)", fontFamily: "var(--font-mono)"}}>{field.label}</span>
                      </div>
                      <span className="type-small font-mono" style={{color: "rgba(255,255,255,0.2)"}}>{field.range}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input type="number" value={field.value} onChange={(e) => { setUseCustomEnv(true); setEnvParams(prev => ({ ...prev, [field.key]: Number(e.target.value) })); }} step={field.step} className="w-full bg-transparent text-base font-semibold tabular-nums outline-none" style={{color: "var(--text-primary)", fontFamily: "var(--font-display)", fontWeight: 700}} />
                      {field.unit && <span className="type-caption font-mono font-semibold shrink-0" style={{color: "var(--text-tertiary)"}}>{field.unit}</span>}
                    </div>
                    <p className="type-small mt-1.5" style={{color: "rgba(255,255,255,0.25)", fontFamily: "var(--font-mono)"}}>{field.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {useCustomEnv && (
              <button onClick={restoreDefaults} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200" style={{background: "rgba(255, 208, 113, 0.08)", border: "1px solid rgba(255, 208, 113, 0.2)", color: "#ffd071", fontFamily: "var(--font-mono)"}}>
                <RotateCcw className="w-3.5 h-3.5" /> Restore Regional Defaults
              </button>
            )}

            {/* ── Coating, Loading & Fatigue Parameters ── */}
            <div className="mb-5">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg" style={{background: "rgba(68, 255, 225, 0.10)", border: "1px solid rgba(68, 255, 225, 0.2)"}}>
                  <Shield className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <h4 className="text-base font-black tracking-tight !mb-0">Coating, Loading &amp; Fatigue</h4>
                <p className="text-xs text-tertiary font-mono">Optional — leave blank for baseline simulation</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="p-3 rounded-xl" style={{background: "rgba(10, 14, 22, 0.5)", border: "1px solid rgba(255, 255, 255, 0.05)"}}>
                  <span className="flex items-center gap-1.5 type-label font-mono font-bold uppercase tracking-wider mb-2" style={{color: "var(--text-tertiary)"}}>
                    <Shield className="w-2.5 h-2.5" /> Coating Type
                  </span>
                  <select
                    value={coatingType}
                    onChange={e => setCoatingType(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold tabular-nums outline-none"
                  >
                    <option value="">None (bare substrate)</option>
                    <option value="epoxy">Epoxy (Bisphenol-A)</option>
                    <option value="polyurethane">Polyurethane</option>
                    <option value="zinc_rich">Zinc-Rich Primer</option>
                    <option value="acrylic">Acrylic</option>
                    <option value="bitumen">Bitumen</option>
                  </select>
                </div>
                <div className="p-3 rounded-xl" style={{background: "rgba(10, 14, 22, 0.5)", border: "1px solid rgba(255, 255, 255, 0.05)"}}>
                  <span className="flex items-center gap-1.5 type-label font-mono font-bold uppercase tracking-wider mb-2" style={{color: "var(--text-tertiary)"}}>
                    <span className="w-2.5 h-2.5 rounded-full border border-tertiary" /> Coating DFT (µm)
                  </span>
                  <input
                    type="number"
                    value={coatingDftUm}
                    onChange={e => setCoatingDftUm(Number(e.target.value))}
                    min={0} max={1000}
                    className="w-full bg-transparent text-sm font-semibold tabular-nums outline-none"
                  />
                </div>
                <div className="p-3 rounded-xl" style={{background: "rgba(10, 14, 22, 0.5)", border: "1px solid rgba(255, 255, 255, 0.05)"}}>
                  <span className="flex items-center gap-1.5 type-label font-mono font-bold uppercase tracking-wider mb-2" style={{color: "var(--text-tertiary)"}}>
                    <Clock className="w-2.5 h-2.5" /> Coating Age (years)
                  </span>
                  <input
                    type="number"
                    value={coatingAgeYears}
                    onChange={e => setCoatingAgeYears(Number(e.target.value))}
                    min={0} max={100}
                    className="w-full bg-transparent text-sm font-semibold tabular-nums outline-none"
                  />
                </div>
                <div className="p-3 rounded-xl" style={{background: "rgba(10, 14, 22, 0.5)", border: "1px solid rgba(255, 255, 255, 0.05)"}}>
                  <span className="flex items-center gap-1.5 type-label font-mono font-bold uppercase tracking-wider mb-2" style={{color: "var(--text-tertiary)"}}>
                    <Zap className="w-2.5 h-2.5" /> Loading Stress (MPa)
                  </span>
                  <input
                    type="number"
                    value={loadingStressMpa}
                    onChange={e => setLoadingStressMpa(Number(e.target.value))}
                    min={0} max={2000}
                    className="w-full bg-transparent text-sm font-semibold tabular-nums outline-none"
                  />
                </div>
                <div className="p-3 rounded-xl" style={{background: "rgba(10, 14, 22, 0.5)", border: "1px solid rgba(255, 255, 255, 0.05)"}}>
                  <span className="flex items-center gap-1.5 type-label font-mono font-bold uppercase tracking-wider mb-2" style={{color: "var(--text-tertiary)"}}>
                    <Activity className="w-2.5 h-2.5" /> Fatigue Cycles/yr
                  </span>
                  <input
                    type="number"
                    value={fatigueCyclesPerYear}
                    onChange={e => setFatigueCyclesPerYear(Number(e.target.value))}
                    min={0} max={10000000} step={1000}
                    className="w-full bg-transparent text-sm font-semibold tabular-nums outline-none"
                  />
                </div>
                <div className="p-3 rounded-xl" style={{background: "rgba(10, 14, 22, 0.5)", border: "1px solid rgba(255, 255, 255, 0.05)"}}>
                  <span className="flex items-center gap-1.5 type-label font-mono font-bold uppercase tracking-wider mb-2" style={{color: "var(--text-tertiary)"}}>
                    <Zap className="w-2.5 h-2.5" /> Galvanic Assessment
                  </span>
                  <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] cursor-pointer hover:bg-white/[0.06] transition-all">
                    <input
                      type="checkbox"
                      checked={enableGalvanic}
                      onChange={e => setEnableGalvanic(e.target.checked)}
                      className="w-4 h-4 rounded accent-accent"
                    />
                    <span className="text-sm text-white/70">Enable galvanic pair analysis</span>
                  </label>
                </div>
              </div>
            </div>


                        <div className="flex items-center gap-3">
              <button onClick={() => goToStep("verify-materials")} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all duration-200 text-xs font-bold uppercase tracking-wider" style={{background: "rgba(255, 255, 255, 0.03)", border: "1px solid rgba(255, 255, 255, 0.07)", color: "var(--text-secondary)", fontFamily: "var(--font-display)"}}>
                <ChevronLeft className="w-3.5 h-3.5" /> Materials
              </button>
              <button onClick={() => goToStep("final-review")} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all duration-200 ml-auto text-xs font-bold uppercase tracking-wider" style={{background: "linear-gradient(135deg, rgba(95, 211, 255, 0.15), rgba(107, 158, 255, 0.08))", border: "1px solid rgba(95, 211, 255, 0.25)", color: "#b8e6ff", fontFamily: "var(--font-display)", boxShadow: "0 0 0 1px rgba(95, 211, 255, 0.1), 0 0 20px rgba(95, 211, 255, 0.06)"}} onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(95, 211, 255, 0.45)"; e.currentTarget.style.boxShadow = "0 0 0 1px rgba(95, 211, 255, 0.2), 0 0 24px rgba(95, 211, 255, 0.12)"; }} onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(95, 211, 255, 0.25)"; e.currentTarget.style.boxShadow = "0 0 0 1px rgba(95, 211, 255, 0.1), 0 0 20px rgba(95, 211, 255, 0.06)"; }}>
                Review Summary <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            </motion.div>
        )}

        {/* ================================================================== */}
        {/* STEP 4: FINAL REVIEW                                              */}
        {/* ================================================================== */}
        {step === "final-review" && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
            className="glass-illuminated p-6"
          >
            <div className="flex items-center gap-2.5 mb-5">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-xl md:text-2xl font-black !mb-0 tracking-tight">Final Verification Summary</h3>
                <p className="text-base text-tertiary font-mono mt-0.5">Review all inputs before running prediction</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3 mb-4">
              {/* Asset Summary */}
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                <div className="flex items-center gap-2 mb-3">
                  <Building2 className="w-3.5 h-3.5 text-accent" />
                  <span className="text-sm text-tertiary font-bold uppercase tracking-wider">Asset</span>
                </div>
                <p className="text-base font-bold text-primary">{assetSelection.asset?.name}</p>
                <p className="text-base text-tertiary mt-1">
                  {assetSelection.city ? `${assetSelection.city.name}` : "No city"}
                  {assetSelection.asset?.category === "Global" ? " · Global Profile" : " · City-Specific"}
                </p>
                <p className="text-base text-tertiary mt-2 font-mono">{selectedAssetMaterials.length} construction materials</p>
              </div>

              {/* Environmental Summary */}
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                <div className="flex items-center gap-2 mb-3">
                  <Globe className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-sm text-tertiary font-bold uppercase tracking-wider">Environment</span>
                </div>
                <div className="space-y-1">
                  {[
                    { label: "Temperature", value: `${envParams.temperature}°C` },
                    { label: "Humidity", value: `${envParams.humidity}%` },
                    { label: "Chloride", value: `${envParams.chloride} mg/m²/day` },
                    { label: "SO₂", value: `${envParams.so2} mg/m²/day` },
                    { label: "NOx", value: `${envParams.nox} mg/m²/day` },
                    { label: "UV Index", value: `${envParams.uvIndex}` },
                    { label: "Rainfall", value: `${envParams.rainfall} mm/yr` },
                    { label: "Wind", value: `${envParams.windSpeed} m/s` },
                  ].map(f => (
                    <div key={f.label} className="flex justify-between text-sm">
                      <span className="text-tertiary">{f.label}</span>
                      <span className="text-primary/80 font-mono">{f.value}</span>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-tertiary mt-2">
                  {useCustomEnv ? "⚠️ Custom parameters" : "✅ Regional defaults"}
                </p>
              </div>

              {/* Coating & Loading Summary */}
              {coatingType && (
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                  <div className="flex items-center gap-2 mb-3">
                    <Shield className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-sm text-tertiary font-bold uppercase tracking-wider">Coating &amp; Loading</span>
                  </div>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between"><span className="text-tertiary">Coating</span><span className="text-primary/80">{coatingType} ({coatingDftUm}µm, {coatingAgeYears}yr)</span></div>
                    <div className="flex justify-between"><span className="text-tertiary">Stress</span><span className="text-primary/80">{loadingStressMpa > 0 ? loadingStressMpa + ' MPa' : 'Not applied'}</span></div>
                    <div className="flex justify-between"><span className="text-tertiary">Fatigue</span><span className="text-primary/80">{fatigueCyclesPerYear > 0 ? fatigueCyclesPerYear.toLocaleString() + ' cycles/yr' : 'None'}</span></div>
                    <div className="flex justify-between"><span className="text-tertiary">Galvanic</span><span className="text-primary/80">{enableGalvanic ? 'Enabled' : 'Disabled'}</span></div>
                  </div>
                </div>
              )}

              {/* Simulation Configuration */}
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                <div className="flex items-center gap-2 mb-3">
                  <Cpu className="w-3.5 h-3.5 text-purple-400" />
                  <span className="text-sm text-tertiary font-bold uppercase tracking-wider">Configuration</span>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-tertiary">Engine</span>
                    <span className="text-primary/80">ISO 9223 Deterministic</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-tertiary">Standards</span>
                    <span className="text-primary/80">ISO 9223/9224</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-tertiary">Calibration</span>
                    <span className="text-primary/80">{assetSelection.city?.name || "Default"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-tertiary">Confidence</span>
                    <span className="text-primary/80">~75% (standard)</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-tertiary">Assumptions</span>
                    <span className="text-primary/80">1-yr exposure, uniform</span>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Material Selection in Review ── */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-blue" />
                  <span className="text-base text-primary font-bold">Materials in Assessment ({selectedAssetMaterials.length})</span>
                </div>
                <button
                  onClick={() => goToStep("verify-materials")}
                  className="text-sm text-accent hover:text-accent/80 font-semibold transition-colors"
                >
                  Edit Materials →
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedAssetMaterials.map((matName) => {
                  const entry = materialLookup.get(matName);
                  const sus = entry
                    ? getSusceptibilityLevel(entry.engineeringProperties.corrosionSusceptibility)
                    : inferMaterialSusceptibility(matName);
                  return (
                    <div
                      key={matName}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.06]"
                    >
                      <span className="text-base font-medium text-primary/90">{matName}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded font-bold uppercase ${
                        sus === "High" ? "bg-signal/15 text-signal" :
                        sus === "Moderate" ? "bg-yellow-500/15 text-yellow-400" :
                        "bg-emerald-500/15 text-emerald-400"
                      }`}>
                        {sus}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button onClick={() => goToStep("verify-environment")} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] text-xs font-mono font-bold text-white/80 hover:bg-white/[0.1] hover:border-white/[0.15] transition-all">
                <ChevronLeft className="w-3.5 h-3.5" /> Environment
              </button>
              <button
                onClick={runSimulation}
                disabled={loading}
                className="inline-flex items-center gap-2 px-6 py-3 ml-auto rounded-xl bg-accent/20 border border-accent/30 text-sm font-mono font-bold text-accent hover:bg-accent/30 transition-all"
              >
                {loading ? (
                  <><Clock className="w-4 h-4 animate-spin" /> Computing...</>
                ) : (
                  <><Zap className="w-4 h-4" /> Run Prediction</>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {/* ================================================================== */}
        {/* STEP 5: ENGINEERING ASSESSMENT REPORT                             */}
        {/* ================================================================== */}
        {step === "results" && result && (
          <div className="space-y-5">
            {/* ── 5a. Executive Summary ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              className="glass-illuminated p-6 border-t-4 border-t-accent/60"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-accent/15 border border-accent/30">
                    <FileText className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <h3 className="text-2xl md:text-3xl font-black !mb-0 tracking-tight">Engineering Assessment Report</h3>
                    <p className="text-base text-tertiary font-mono mt-0.5">{result.id} · {new Date(result.timestamp).toLocaleString()}</p>
                  </div>
                </div>
                <span className={`px-4 py-1.5 rounded-full border text-xs font-bold uppercase tracking-wider ${getRiskBadgeColor(result.riskClassification)}`}>
                  {result.riskClassification}
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto]">
                <div className="space-y-1.5">
                  <p className="text-base text-secondary flex items-center gap-1.5 font-semibold"><Building2 className="w-3 h-3" /> Asset</p>
                  <p className="text-lg md:text-xl font-bold !mb-0">{result.assetName}</p>
                  <p className="text-base text-secondary">{result.cityName}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-base text-secondary flex items-center gap-1.5 font-semibold"><Cpu className="w-3 h-3" /> Standards Applied</p>
                  <p className="text-base font-semibold text-primary">ISO 9223:2012 · ISO 9224:2012 · ISO 12944</p>
                  <p className="text-base text-tertiary">Dose-response function + bi-linear progression</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="text-2xl font-display font-black tabular-nums text-primary">{result.confidenceScore}<span className="text-base text-secondary font-mono font-medium">%</span></p>
                    <p className="text-base text-tertiary">Confidence</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-display font-black tabular-nums text-primary">{result.structuralHealthIndex}</p>
                    <p className="text-base text-tertiary">Health Index</p>
                  </div>
                  {/* P1: Data Source Badge */}
                  {(() => {
                    const badge = getDataSourceBadge(result.dataSource);
                    return (
                      <div className="flex items-center gap-2" title={badge.tooltip}>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full type-label font-bold uppercase tracking-wider border ${badge.color}`}>
                          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                          </svg>
                          {badge.label}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </motion.div>

            {/* ── 5b. Key Engineering Metrics ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.05 }}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              {[
                { label: "Corrosion Rate", value: `${safeToFixed(result.corrosionRateMmYr, 4)}`, unit: "mm/yr", icon: TrendingUp, color: "text-signal", desc: "ISO 9223 first-year carbon steel rate", benchmark: `ISO ${result.category} (${result.categoryDescription})` },
                { label: "Remaining Useful Life", value: `${safeToFixed(result.estimatedLifespanYears, 1)}`, unit: "years", icon: Clock, color: "text-emerald-400", desc: "Until critical material reaches 10% section loss", benchmark: "Design life: 50-100 yrs" },
                { label: "Risk Score", value: `${result.riskScore}`, unit: "/100", icon: Shield, color: result.riskScore > 55 ? "text-magenta" : result.riskScore > 30 ? "text-signal" : "text-emerald-400", desc: "Composite of rate, environment, materials", benchmark: `Classification: ${result.riskClassification}` },                  { label: "Environmental Severity", value: `${result.environmentalSeverity}`, unit: "/100", icon: Globe, color: "text-accent", desc: "Weighted from humidity, chloride, SO₂", benchmark: "Higher = more aggressive" },
                ].map((metric) => (
                <div key={metric.label} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                  <div className="flex items-center gap-2 mb-1.5">
                    <metric.icon className={`w-3.5 h-3.5 ${metric.color}`} />
                    <span className="text-base text-secondary">{metric.label}</span>
                  </div>
                  <p className="text-xl md:text-2xl font-display font-black text-white tracking-tight tabular-nums">
                    {metric.value}
                    <span className="text-base text-secondary font-mono font-medium ml-1">{metric.unit}</span>
                  </p>
                  <p className="text-base text-tertiary mt-1">{metric.desc}</p>
                  <p className="text-sm text-white/30 font-mono mt-0.5">{metric.benchmark}</p>
                </div>
              ))}
            </motion.div>

            {/* ── 5c. Additional Metrics Row ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.08 }}
              className="grid gap-3 sm:grid-cols-3"
            >
              {[
                { label: "Structural Health Index", value: result.structuralHealthIndex, unit: "/100", color: getConfidenceColor(result.structuralHealthIndex), desc: "Overall condition rating based on predicted degradation" },
                { label: "Material Degradation Index", value: result.materialDegradationIndex, unit: "", color: result.materialDegradationIndex > 30 ? "text-signal" : "text-emerald-400", desc: "Aggregate degradation across all construction materials" },
                { label: "ISO Category", value: result.category, unit: result.categoryDescription, color: "text-accent", desc: "First-year corrosion rate classification per ISO 9223" },
              ].map((m) => (
                <div key={m.label} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] flex items-center justify-between">
                  <div>
                    <p className="text-base text-tertiary">{m.label}</p>
                    <p className={`text-lg font-display font-black tabular-nums ${m.color}`}>{m.value} <span className="text-sm text-secondary font-mono font-medium">{m.unit}</span></p>
                  </div>
                  <p className="text-sm text-white/30 max-w-[120px] text-right">{m.desc}</p>
                </div>
              ))}
            </motion.div>

            {/* ── 5d. Complete Material Composition ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.1 }}
              className="glass-telemetry p-5"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <Layers className="w-4 h-4 text-blue" />
                <h4 className="text-lg md:text-xl font-black !mb-0 tracking-tight">Complete Material Composition</h4>
                <span className="text-sm text-tertiary font-mono">{result.materials.length} materials</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.06]">
                      <th className="py-2 px-3 text-sm text-tertiary font-bold uppercase tracking-wider">Material</th>
                      <th className="py-2 px-3 text-sm text-tertiary font-bold uppercase tracking-wider">Engineering Role</th>
                      <th className="py-2 px-3 text-sm text-tertiary font-bold uppercase tracking-wider">Susceptibility</th>
                      <th className="py-2 px-3 text-sm text-tertiary font-bold uppercase tracking-wider">Rate (mm/yr)</th>
                      <th className="py-2 px-3 text-sm text-tertiary font-bold uppercase tracking-wider">Contribution</th>
                      <th className="py-2 px-3 text-sm text-tertiary font-bold uppercase tracking-wider">Remaining Life</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.materials.map((mat, idx) => (
                      <tr key={mat.name} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3 font-semibold text-primary/85">{mat.name}</td>
                        <td className="py-2.5 px-3 text-tertiary text-sm">{mat.role}</td>
                        <td className="py-2.5 px-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase ${
                            mat.susceptibility === "High" ? "bg-signal/10 text-signal" :
                            mat.susceptibility === "Moderate" ? "bg-yellow-500/10 text-yellow-400" :
                            mat.susceptibility === "Low" || mat.susceptibility === "Low-Moderate" ? "bg-emerald-500/10 text-emerald-400" :
                            "bg-white/[0.04] text-white/40"
                          }`}>
                            {mat.susceptibility}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-primary/80">{safeToFixed(mat.rateMmYr, 4)}</td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full bg-accent/60"
                                style={{ width: `${Math.min(100, mat.contributionPct)}%` }}
                              />
                            </div>
                            <span className="text-xs font-mono text-tertiary">{safeToFixed(mat.contributionPct, 1)}%</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-primary/80">{safeToFixed(mat.remainingLife, 1)} yr</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>

            {/* ── 5e. Environmental Analysis ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.12 }}
              className="glass-telemetry p-5"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <Globe className="w-4 h-4 text-emerald-400" />
                <h4 className="text-lg md:text-xl font-black !mb-0 tracking-tight">Environmental Analysis</h4>
                <span className="text-sm text-tertiary font-mono">{result.cityName} dataset</span>
                {/* P1: Data Source Badge in Environmental section */}
                {(() => {
                  const badge = getDataSourceBadge(result.dataSource);
                  return (
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full type-label font-bold uppercase tracking-wider border ml-2 ${badge.color}`} title={badge.tooltip}>
                      {badge.label}
                    </span>
                  );
                })()}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-4">
                {[                    { label: "Temperature", value: `${result.environmentalParams.temperature}°C`, range: "Dry: -2°C · Monsoon: +2°C", icon: Thermometer },
                  { label: "Relative Humidity", value: `${result.environmentalParams.humidity}%`, range: result.environmentalParams.humidity > 70 ? "High — accelerates corrosion" : "Moderate", icon: Droplets },
                  { label: "Chloride Deposition", value: `${result.environmentalParams.chloride} mg/m²/day`, range: result.environmentalParams.chloride > 50 ? "Significant marine influence" : "Low — minimal pitting risk", icon: Wind },
                  { label: "SO₂ Deposition", value: `${result.environmentalParams.so2} mg/m²/day`, range: result.environmentalParams.so2 > 20 ? "Industrial pollution present" : "Low — no acid corrosion concern", icon: Gauge },
                  { label: "Annual Rainfall", value: `${result.environmentalParams.rainfall} mm`, range: result.environmentalParams.rainfall > 1500 ? "High — accelerates moisture exposure" : "Moderate — standard precipitation", icon: Droplets },
                  { label: "UV Index", value: `${result.environmentalParams.uvIndex}`, range: result.environmentalParams.uvIndex > 7 ? "High — accelerates UV degradation" : "Moderate — standard solar exposure", icon: Sun },
                  { label: "NOx Deposition", value: `${result.environmentalParams.nox} mg/m²/day`, range: result.environmentalParams.nox > 25 ? "Elevated — secondary acid formation risk" : "Low — minimal NOx impact", icon: Wind },
                  { label: "Wind Speed", value: `${result.environmentalParams.windSpeed} m/s`, range: result.environmentalParams.windSpeed > 4 ? "High — accelerates chloride transport" : "Moderate — standard advection", icon: Wind },
                ].map((f) => (
                  <div key={f.label} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                    <div className="flex items-center gap-1.5 mb-1">
                      <f.icon className="w-3 h-3 text-tertiary" />
                      <span className="text-sm text-tertiary">{f.label}</span>
                    </div>
                    <p className="text-sm font-semibold text-primary tabular-nums">{f.value}</p>
                    <p className="text-xs text-white/30 mt-0.5">{f.range}</p>
                  </div>
                ))}
              </div>
              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                <p className="text-base text-primary font-bold mb-2">Key Environmental Drivers</p>
                <ul className="space-y-1">
                  {result.primaryFactors.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-base text-secondary">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent/50 mt-1.5 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>

            {/* ── 5f. Seasonal Variation ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.14 }}
              className="glass-telemetry p-5"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <Activity className="w-4 h-4 text-cyan-400" />
                <h4 className="text-lg md:text-xl font-black !mb-0 tracking-tight">Seasonal Corrosion Variation</h4>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { label: "Dry Season", value: result.dryRateMmYr, color: "text-emerald-400" },
                  { label: "Annual Average", value: result.corrosionRateMmYr, color: "text-accent" },
                  { label: "Monsoon Season", value: result.monsoonRateMmYr, color: "text-signal" },
                ].map((s) => (
                  <div key={s.label} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.04] text-center">
                    <p className="text-base text-secondary font-bold mb-1">{s.label}</p>
                    <p className={`text-xl font-display font-black tabular-nums ${s.color}`}>{safeToFixed(s.value, 4)} <span className="text-sm text-secondary font-mono">mm/yr</span></p>
                    <p className="text-sm text-white/30 mt-1">ISO {getCategoryFromRate(s.value * 1000).category}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* ── 5g. Prediction Methodology ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.16 }}
              className="glass-telemetry p-5"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <Cpu className="w-4 h-4 text-purple-400" />
                <h4 className="text-lg md:text-xl font-black !mb-0 tracking-tight">Prediction Methodology</h4>
              </div>
              <div className="grid gap-2">
                {result.methodologyNotes.map((note, i) => (
                  <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-white/[0.02]">
                    <span className="text-xs text-purple-400 font-mono shrink-0 mt-0.5">{i + 1}.</span>
                    <p className="text-base text-secondary">{note}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* ── 5h1. Coating Assessment ── */}
            {result.coatingAssessment && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
                transition={{ delay: 0.17 }}
                className="glass-telemetry p-5 border-l-4 border-l-cyan-500/40"
              >
                <div className="flex items-center gap-2.5 mb-4">
                  <Shield className="w-4 h-4 text-cyan-400" />
                  <h4 className="text-lg md:text-xl font-black !mb-0 tracking-tight">Protective Coating Assessment</h4>
                </div>
                <div className="grid gap-4 md:grid-cols-[1fr_1fr] mb-4">
                  <div className="space-y-2">
                    <div className="grid sm:grid-cols-2 gap-3">
                      {[
                        { label: "Coating Type", value: result.coatingAssessment.coating_type },
                        { label: "Coating Name", value: result.coatingAssessment.coating_name },
                        { label: "Applied DFT", value: `${result.coatingAssessment.applied_dft_um} µm` },
                        { label: "Age", value: `${result.coatingAssessment.age_years} years` },
                        { label: "Condition", value: result.coatingAssessment.condition },
                        { label: "Remaining Life", value: `${safeToFixed(result.coatingAssessment?.remaining_life_years, 1)} years` },
                        { label: "Degradation", value: `${safeToFixed(result.coatingAssessment?.degradation_pct, 1)}%` },
                        { label: "Failure Mode", value: result.coatingAssessment.failure_mode },
                      ].map((f) => (
                        <div key={f.label} className="p-2 rounded-lg bg-white/[0.02]">
                          <p className="text-xs text-tertiary">{f.label}</p>
                          <p className="text-sm font-semibold text-primary/90">{f.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                      <p className="text-sm text-primary font-bold mb-2">Condition Assessment</p>
                      <div className="flex items-center gap-3 mb-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase ${
                          result.coatingAssessment.severity === "Critical" ? "bg-magenta/15 text-magenta" :
                          result.coatingAssessment.severity === "High" ? "bg-signal/15 text-signal" :
                          result.coatingAssessment.severity === "Moderate" ? "bg-yellow-500/15 text-yellow-400" :
                          "bg-emerald-500/15 text-emerald-400"
                        }`}>
                          {result.coatingAssessment.severity}
                        </span>
                        <span className="text-sm text-tertiary">
                          Estimated corrosion beneath: {safeToFixed(result.coatingAssessment?.estimated_corrosion_beneath_mm, 3)} mm
                        </span>
                      </div>
                      <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden mb-2">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, result.coatingAssessment.degradation_pct)}%`,
                            background: result.coatingAssessment.degradation_pct > 70
                              ? "linear-gradient(90deg, #ef4444, #dc2626)"
                              : result.coatingAssessment.degradation_pct > 40
                                ? "linear-gradient(90deg, #eab308, #f59e0b)"
                                : "linear-gradient(90deg, #22c55e, #16a34a)"
                          }}
                        />
                      </div>
                      <p className="text-sm text-tertiary">
                        Time to first maintenance: {safeToFixed(result.coatingAssessment?.time_to_first_maintenance_years, 1)} years
                      </p>
                    </div>
                    {result.coatingAssessment.recommendations.length > 0 && (
                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                        <p className="text-sm text-primary font-bold mb-2">Coating Recommendations</p>
                        <ul className="space-y-1">
                          {result.coatingAssessment.recommendations.map((rec, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-secondary">
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400/50 mt-1.5 shrink-0" />
                              {rec}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ── 5h2. Galvanic Assessment ── */}
            {result.galvanicAssessment && result.galvanicAssessment.pairs.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
                transition={{ delay: 0.18 }}
                className="glass-telemetry p-5 border-l-4 border-l-amber-500/40"
              >
                <div className="flex items-center gap-2.5 mb-4">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <h4 className="text-lg md:text-xl font-black !mb-0 tracking-tight">Galvanic Corrosion Assessment</h4>
                  <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold uppercase ${
                    result.galvanicAssessment.overall_severity === "Critical" ? "bg-magenta/15 border-magenta/30 text-magenta" :
                    result.galvanicAssessment.overall_severity === "High" ? "bg-signal/15 border-signal/30 text-signal" :
                    result.galvanicAssessment.overall_severity === "Moderate" ? "bg-yellow-500/15 border-yellow-500/30 text-yellow-400" :
                    "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                  }`}>
                    {result.galvanicAssessment.overall_severity}
                  </span>
                </div>

                {/* Galvanic Pairs Table */}
                <div className="overflow-x-auto mb-4">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.06]">
                        <th className="py-2 px-3 text-xs text-tertiary font-bold uppercase tracking-wider">Anode (Corrodes)</th>
                        <th className="py-2 px-3 text-xs text-tertiary font-bold uppercase tracking-wider">Cathode (Protected)</th>
                        <th className="py-2 px-3 text-xs text-tertiary font-bold uppercase tracking-wider">ΔV</th>
                        <th className="py-2 px-3 text-xs text-tertiary font-bold uppercase tracking-wider">Area Ratio</th>
                        <th className="py-2 px-3 text-xs text-tertiary font-bold uppercase tracking-wider">Acceleration</th>
                        <th className="py-2 px-3 text-xs text-tertiary font-bold uppercase tracking-wider">Severity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.galvanicAssessment.pairs.map((pair, idx) => (
                        <tr key={idx} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                          <td className="py-2.5 px-3 font-semibold text-primary/85">{pair.anode_material}</td>
                          <td className="py-2.5 px-3 text-tertiary">{pair.cathode_material}</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-primary/80">{safeToFixed(pair.potential_difference_v, 3)} V</td>
                          <td className="py-2.5 px-3 font-mono text-tertiary">{safeToFixed(pair.area_ratio_anode_to_cathode, 1)}:1</td>
                          <td className="py-2.5 px-3">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                              pair.acceleration_factor > 5 ? "bg-signal/15 text-signal" :
                              pair.acceleration_factor > 2 ? "bg-yellow-500/15 text-yellow-400" :
                              "bg-emerald-500/15 text-emerald-400"
                            }`}>
                              {safeToFixed(pair.acceleration_factor, 1)}×
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase ${
                              pair.severity === "Critical" ? "bg-magenta/15 text-magenta" :
                              pair.severity === "High" ? "bg-signal/15 text-signal" :
                              pair.severity === "Moderate" ? "bg-yellow-500/15 text-yellow-400" :
                              "bg-emerald-500/15 text-emerald-400"
                            }`}>
                              {pair.severity}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {result.galvanicAssessment.recommendations.length > 0 && (
                  <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                    <p className="text-sm text-primary font-bold mb-2">Galvanic Mitigation Recommendations</p>
                    <ul className="space-y-1">
                      {result.galvanicAssessment.recommendations.map((rec, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-secondary">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400/50 mt-1.5 shrink-0" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </motion.div>
            )}

            {/* ── 5h3. Corrosion-Fatigue Assessment ── */}
            {result.corrosionFatigueAssessment && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
                transition={{ delay: 0.19 }}
                className="glass-telemetry p-5 border-l-4 border-l-purple-500/40"
              >
                <div className="flex items-center gap-2.5 mb-4">
                  <Activity className="w-4 h-4 text-purple-400" />
                  <h4 className="text-lg md:text-xl font-black !mb-0 tracking-tight">Corrosion-Fatigue Interaction</h4>
                  <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold uppercase ${
                    result.corrosionFatigueAssessment.governing_mode === "corrosion_fatigue" || result.corrosionFatigueAssessment.governing_mode === "fatigue_only"
                      ? "bg-signal/15 border-signal/30 text-signal"
                      : "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                  }`}>
                    {result.corrosionFatigueAssessment.governing_mode === "corrosion_only" ? "Corrosion-Governed" :
                     result.corrosionFatigueAssessment.governing_mode === "fatigue_only" ? "Fatigue-Governed" :
                     "Corrosion-Fatigue Governed"}
                  </span>
                </div>

                <div className="grid gap-4 md:grid-cols-2 mb-4">
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      { label: "Material", value: result.corrosionFatigueAssessment.material },
                      { label: "Stress Range", value: `${result.corrosionFatigueAssessment.applied_stress_range_mpa} MPa` },
                      { label: "Cycles/Year", value: result.corrosionFatigueAssessment.cycles_per_year.toLocaleString() },
                      { label: "Corrosion Rate", value: `${safeToFixed(result.corrosionFatigueAssessment?.corrosion_rate_mm_per_year, 4)} mm/yr` },
                    ].map((f) => (
                      <div key={f.label} className="p-2 rounded-lg bg-white/[0.02]">
                        <p className="text-xs text-tertiary">{f.label}</p>
                        <p className="text-sm font-semibold text-primary/90">{f.value}</p>
                      </div>
                    ))}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      { label: "Fatigue Life (no corrosion)", value: `${safeToFixed(result.corrosionFatigueAssessment?.fatigue_life_no_corrosion_years, 1)} yr` },
                      { label: "Fatigue Life (with corrosion)", value: `${safeToFixed(result.corrosionFatigueAssessment?.fatigue_life_with_corrosion_years, 1)} yr` },
                      { label: "Damage Ratio", value: safeToFixed(result.corrosionFatigueAssessment?.damage_ratio, 3) },
                      { label: "Inspection Interval", value: `${result.corrosionFatigueAssessment.recommended_inspection_days} days` },
                    ].map((f) => (
                      <div key={f.label} className="p-2 rounded-lg bg-white/[0.02]">
                        <p className="text-xs text-tertiary">{f.label}</p>
                        <p className="text-sm font-semibold text-primary/90">{f.value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Fatigue Life Comparison Bar */}
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                  <p className="text-sm text-primary font-bold mb-2">Fatigue Life Comparison</p>
                  <div className="space-y-2">
                    {[
                      { label: "Without Corrosion", value: Math.min(100, result.corrosionFatigueAssessment.fatigue_life_no_corrosion_years / 50 * 100), color: "bg-emerald-500/60" },
                      { label: "With Corrosion", value: Math.min(100, result.corrosionFatigueAssessment.fatigue_life_with_corrosion_years / 50 * 100), color: "bg-signal/60" },
                    ].map((bar) => (
                      <div key={bar.label}>
                        <div className="flex justify-between text-xs mb-0.5">
                          <span className="text-tertiary">{bar.label}</span>
                          <span className="text-primary/80 font-mono">{safeToFixed(bar.value, 0)}%</span>
                        </div>
                        <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${bar.value}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-tertiary mt-2">
                    Crack growth life: {result.corrosionFatigueAssessment.remaining_crack_growth_life_cycles.toLocaleString()} remaining cycles
                  </p>
                </div>
              </motion.div>
            )}

            {/* ── 5h. Risk Interpretation ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.18 }}
              className="glass-telemetry p-5"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <Shield className="w-4 h-4 text-signal" />
                <h4 className="text-lg md:text-xl font-black !mb-0 tracking-tight">Risk Interpretation</h4>
                <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold uppercase ${getRiskBadgeColor(result.riskClassification)}`}>
                  {result.riskClassification}
                </span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-base text-primary font-bold mb-1">Why this risk level?</p>
                  <p className="text-base text-secondary leading-relaxed">
                    The {result.riskClassification.toLocaleLowerCase()} risk classification is driven by a corrosion rate of {safeToFixed(result.corrosionRateMmYr, 4)} mm/yr
                    (ISO {result.category} — {result.categoryDescription}) in {result.cityName}.{result.mostVulnerableMaterials.length > 0 ? ` The most vulnerable materials are ${result.mostVulnerableMaterials.join(", ")}.` : ""}
                  </p>
                  <div className="mt-3">
                    <p className="text-base text-primary font-bold mb-1">Primary Degradation Mechanisms</p>
                    <ul className="space-y-1">
                      {result.degradationMechanisms.map((m, i) => (
                        <li key={i} className="flex items-center gap-2 text-base text-secondary">
                          <span className="w-1.5 h-1.5 rounded-full bg-signal/50" />
                          {m}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-base text-primary font-bold mb-1">Expected Progression</p>
                  <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                    <div className="flex items-center justify-between mb-2 text-xs text-tertiary">
                      <span>Initial</span>
                      <span>~{Math.round(result.estimatedLifespanYears * 0.3)} yrs</span>
                      <span>~{Math.round(result.estimatedLifespanYears * 0.6)} yrs</span>
                      <span>~{Math.round(result.estimatedLifespanYears)} yrs</span>
                    </div>
                    <div className="h-2.5 bg-white/[0.06] rounded-full overflow-hidden flex">
                      <div className="h-full bg-emerald-500/60" style={{ width: "25%" }} />
                      <div className="h-full bg-yellow-500/60" style={{ width: "30%" }} />
                      <div className="h-full bg-signal/60" style={{ width: "25%" }} />
                      <div className="h-full bg-magenta/60" style={{ width: "20%" }} />
                    </div>
                    <div className="flex justify-between text-xs text-white/30 mt-1">
                      <span>Serviceable</span>
                      <span>Corrosion Initiation</span>
                      <span>Active Deterioration</span>
                      <span>End of Life</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* ── 5i. Engineering Recommendations ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.20 }}
              className="glass-telemetry p-5 border-l-4 border-l-emerald-500/40"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <Zap className="w-4 h-4 text-emerald-400" />
                <h4 className="text-lg md:text-xl font-black !mb-0 tracking-tight">Engineering Recommendations</h4>
              </div>
              <div className="grid gap-2">
                {result.recommendations.map((rec, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                      i === 0 ? "bg-emerald-500/20 text-emerald-400" : "bg-white/[0.04] text-white/40"
                    }`}>
                      {i + 1}
                    </span>
                    <p className="text-base text-secondary leading-relaxed">{rec}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* ── 5j. Confidence & Limitations ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.22 }}
              className="glass-telemetry p-5"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <Info className="w-4 h-4 text-amber-400" />
                <h4 className="text-lg md:text-xl font-black !mb-0 tracking-tight">Confidence &amp; Limitations</h4>
                {/* P1: Data Source Badge */}
                {(() => {
                  const badge = getDataSourceBadge(result.dataSource);
                  return (
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full type-label font-bold uppercase tracking-wider border ml-2 ${badge.color}`} title={badge.tooltip}>
                      {badge.label}
                    </span>
                  );
                })()}
              </div>
              <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex-1">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-tertiary">Model Confidence</span>
                        <span className={`font-bold font-mono ${getConfidenceColor(result.confidenceScore)}`}>{result.confidenceScore}%</span>
                      </div>
                      <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${result.confidenceScore}%`,
                            background: result.confidenceScore >= 80
                              ? "linear-gradient(90deg, #22c55e, #16a34a)"
                              : result.confidenceScore >= 60
                                ? "linear-gradient(90deg, #3b82f6, #2563eb)"
                                : "linear-gradient(90deg, #eab308, #f59e0b)"
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {[
                      { label: "Data Quality", value: result.dataSource === "PUBLISHED_STUDY" ? "High" : result.dataSource === "ISO_STANDARD" ? "Good" : "Moderate", color: result.dataSource === "PUBLISHED_STUDY" ? "text-emerald-400" : result.dataSource === "ISO_STANDARD" ? "text-blue" : "text-amber-400" },
                      { label: "Input Completeness", value: "Standard", color: "text-blue" },
                      { label: "Model Reliability", value: result.confidenceScore > 70 ? "Good" : "Moderate", color: getConfidenceColor(result.confidenceScore) },
                      { label: "ISO Compliance", value: "ISO 9223", color: "text-accent" },
                    ].map((q) => (
                      <div key={q.label} className="p-2 rounded-lg bg-white/[0.02]">
                        <p className="text-sm text-tertiary">{q.label}</p>
                        <p className={`text-base font-bold ${q.color}`}>{q.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-base text-primary font-bold mb-2">Prediction Limitations</p>
                  <ul className="space-y-1.5">
                    {result.limitations.map((lim, i) => (
                      <li key={i} className="flex items-start gap-2 text-base text-secondary">
                        <AlertTriangle className="w-3 h-3 text-amber-400/70 mt-0.5 shrink-0" />
                        {lim}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>

            {/* ── 5k. ISO Reference Table ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.24 }}
              className="glass-telemetry p-5"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <Database className="w-4 h-4 text-blue" />
                <h4 className="text-lg md:text-xl font-black !mb-0 tracking-tight">ISO 9223:2012 Reference — First-Year Corrosion Rates (Carbon Steel)</h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.06]">
                      <th className="py-2 px-3 text-sm text-tertiary">Category</th>
                      <th className="py-2 px-3 text-sm text-tertiary">Corrosivity</th>
                      <th className="py-2 px-3 text-sm text-tertiary">μm/yr</th>
                      <th className="py-2 px-3 text-sm text-tertiary">mm/yr</th>
                      <th className="py-2 px-3 text-sm text-tertiary">Zinc (μm/yr)</th>
                      <th className="py-2 px-3 text-sm text-tertiary">Copper (μm/yr)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ISO_REFERENCE_TABLE.map((row) => (
                      <tr
                        key={row.category}
                        className={`border-b border-white/[0.03] ${
                          row.category === result.category ? "bg-accent/[0.04] border-accent/30" : ""
                        }`}
                      >
                        <td className="py-2 px-3">
                          <span className={`px-2 py-0.5 rounded-full font-bold ${getCategoryBadgeColor(row.category)}`}>
                            {row.category}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-primary/80">{row.description}</td>
                        <td className="py-2 px-3 font-mono text-primary/80">{row.carbonSteelUmYr}</td>
                        <td className="py-2 px-3 font-mono text-tertiary">{row.carbonSteelMmYr}</td>
                        <td className="py-2 px-3 font-mono text-tertiary">{row.zincUmYr}</td>
                        <td className="py-2 px-3 font-mono text-tertiary">{row.copperUmYr}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {result.category && (
                <p className="text-xs text-accent font-semibold mt-2">
                  → This simulation result: ISO {result.category} ({result.categoryDescription}) — highlighted above.
                </p>
              )}
            </motion.div>

            {/* ── 5m. Monte Carlo Uncertainty Analysis ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.22 }}
            >
              <MonteCarloPanel
                params={{
                  temperature: result.environmentalParams.temperature,
                  humidity: result.environmentalParams.humidity,
                  chloride: result.environmentalParams.chloride,
                  so2: result.environmentalParams.so2,
                }}

              />
            </motion.div>

            {/* ── 5n. Pitting & Crevice Corrosion Assessment ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.24 }}
            >
              <PittingCrevicePanel
                uniformRateMmYr={result.corrosionRateMmYr}
                chlorideMgM2Day={result.environmentalParams.chloride}
                temperatureC={result.environmentalParams.temperature}
                materialType={result.materials[0]?.name?.toLowerCase().includes('steel') ? 'carbon_steel' : 'stainless'}

              />
            </motion.div>

            {/* ── 5o. Material Library Browser ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.25 }}
            >
              <MaterialLibraryPanel
                selectedMaterials={result.materials.map(m => m.name)}
              />
            </motion.div>

            {/* ── 5p. Actions ── */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
              transition={{ delay: 0.26 }}
              className="flex items-center gap-3 flex-wrap"
            >


            {/* CO2/H2S/Flow/Pipeline Parameters */}
            <div className="mt-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-white/50">Oil &amp; Gas / Pipeline Parameters</span>
                <span className="text-[10px] text-white/30 font-mono">(Optional)</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <label className="grid gap-1">
                  <span className="text-[10px] font-mono text-white/40">CO2 Partial Pressure (bar)</span>
                  <input type="number" step="0.1" min="0" max="100" value={co2PartialPressure}
                    onChange={e => setCo2PartialPressure(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/80 focus:outline-none focus:border-accent/50 transition-all font-mono" placeholder="0.0" />
                </label>
                <label className="grid gap-1">
                  <span className="text-[10px] font-mono text-white/40">H2S Partial Pressure (bar)</span>
                  <input type="number" step="0.01" min="0" max="10" value={h2sPartialPressure}
                    onChange={e => setH2sPartialPressure(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/80 focus:outline-none focus:border-accent/50 transition-all font-mono" placeholder="0.0" />
                </label>
                <label className="grid gap-1">
                  <span className="text-[10px] font-mono text-white/40">Flow Velocity (m/s)</span>
                  <input type="number" step="0.1" min="0" max="30" value={flowVelocity ?? ''}
                    onChange={e => setFlowVelocity(e.target.value ? Number(e.target.value) : null)}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/80 focus:outline-none focus:border-accent/50 transition-all font-mono" placeholder="—" />
                </label>
                <label className="grid gap-1">
                  <span className="text-[10px] font-mono text-white/40">Pipe ID (mm)</span>
                  <input type="number" step="1" min="10" max="3000" value={pipeId ?? ''}
                    onChange={e => setPipeId(e.target.value ? Number(e.target.value) : null)}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/80 focus:outline-none focus:border-accent/50 transition-all font-mono" placeholder="—" />
                </label>
                <label className="grid gap-1">
                  <span className="text-[10px] font-mono text-white/40">Dissolved O2 (ppb)</span>
                  <input type="number" step="1" min="0" max="50000" value={dissolvedOxygen ?? ''}
                    onChange={e => setDissolvedOxygen(e.target.value ? Number(e.target.value) : null)}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/80 focus:outline-none focus:border-accent/50 transition-all font-mono" placeholder="—" />
                </label>
                <label className="grid gap-1">
                  <span className="text-[10px] font-mono text-white/40">Initial Wall Thickness (mm)</span>
                  <input type="number" step="0.5" min="1" max="200" value={initialWallThickness ?? ''}
                    onChange={e => setInitialWallThickness(e.target.value ? Number(e.target.value) : null)}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/80 focus:outline-none focus:border-accent/50 transition-all font-mono" placeholder="—" />
                </label>
              </div>
            </div>
                                      <button onClick={() => { goToStep("final-review"); }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
                <ArrowRight className="w-4 h-4 rotate-180" /> Rerun
              </button>
              <button onClick={() => { goToStep("verify-materials"); }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-blue/30 text-sm font-mono font-bold text-blue hover:bg-blue/10 transition-all">
                <Layers className="w-4 h-4" /> Edit Materials
              </button>
              <button onClick={() => { goToStep("verify-environment"); }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-emerald-500/30 text-sm font-mono font-bold text-emerald-400 hover:bg-emerald-500/10 transition-all">
                <Globe className="w-4 h-4" /> Edit Environment
              </button>
              <button onClick={() => { goToStep("select-asset"); setResult(null); }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
                New Assessment
              </button>
              <button onClick={async () => {
                if (!result) return;
                try {
                  const reportData = {
                    simulation_id: result.id,
                    generated_at: result.timestamp,
                    asset_name: result.assetName,
                    location: result.cityName,
                    standards_applied: 'ISO 9223:2012 · ISO 9224:2012 · ISO 12944:2018',
                    material: Object.fromEntries(result.materials.map(m => [m.name, { role: m.role, susceptibility: m.susceptibility, rate_mm_yr: m.rateMmYr, contribution_pct: m.contributionPct, remaining_life_years: m.remainingLife }])),
                    environment: Object.entries(result.environmentalParams).map(([k, v]) => [k, v]).reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {} as Record<string, string | number>),
                    metrics: {
                      risk_classification: result.riskClassification,
                      corrosion_rate_mm_per_year: result.corrosionRateMmYr,
                      estimated_lifespan_years: result.estimatedLifespanYears,
                      risk_score: result.riskScore,
                      structural_health_index: result.structuralHealthIndex,
                      material_degradation_index: result.materialDegradationIndex,
                      environmental_severity: result.environmentalSeverity,
                      dry_rate_mm_yr: result.dryRateMmYr,
                      monsoon_rate_mm_yr: result.monsoonRateMmYr,
                      category: result.category,
                      category_description: result.categoryDescription,
                    },
                    recommendation_summary: result.recommendationSummary,
                    recommendations: result.recommendations,
                    degradation_mechanisms: result.degradationMechanisms,
                    primary_factors: result.primaryFactors,
                    methodology_notes: result.methodologyNotes,
                    limitations: result.limitations,
                    most_vulnerable_materials: result.mostVulnerableMaterials,
                    visual_summary: { intensity_map: [{ label: 'Corrosion Rate', value: result.corrosionRateMmYr }, { label: 'Risk Score', value: result.riskScore }, { label: 'Health Index', value: result.structuralHealthIndex }] },
                    confidence: result.confidenceScore,
                    health_index: result.structuralHealthIndex,
                    monteCarloUncertainty: result.monteCarloUncertainty,
                    pittingResult: result.pittingResult,
                    creviceResult: result.creviceResult,
                  };
                  await downloadPdfReport(reportData, result.id);
                } catch (err) {
                  if (process.env.NODE_ENV === "development") console.error('PDF generation failed:', err);
                }
              }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 text-xs font-mono font-bold text-cyan-400 hover:from-cyan-500/30 hover:to-blue-500/30 hover:border-cyan-500/50 transition-all">
                <FileText className="w-3.5 h-3.5" /> Download PDF Report
              </button>
            </motion.div>
          </div>
        )}

        {/* ─── Simulation History ─── */}
        {(savedResults.length > 0 || step !== "results") && (
          <div className="glass-telemetry p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue/10 border border-blue/20">
                  <BarChart3 className="w-3.5 h-3.5 text-blue" />
                </div>
                <div>
                  <h4 className="text-lg md:text-xl font-black !mb-0 tracking-tight">Recent Assessments</h4>
                  <p className="text-sm text-tertiary font-mono">{savedResults.length} total</p>
                </div>
              </div>
            </div>

            {savedResults.length === 0 ? (
              <div className="py-10 text-center">
                <FlaskConical className="w-8 h-8 text-white/10 mx-auto mb-3" />
                <p className="text-base text-secondary">No assessments yet</p>
                <p className="text-sm text-tertiary mt-1">Run a prediction above to generate an engineering report.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {savedResults.slice(0, 10).map((sim, idx) => (
                  <motion.div
                    key={sim.id}
                    initial={{ opacity: 0, y: 8 }}
                    whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
                    transition={{ delay: idx * 0.02 }}
                  >
                    <button

                                  onClick={() => { setResult(sim); goToStep("results"); }}
                      className="group w-full text-left rounded-xl border border-white/[0.04] bg-white/[0.02] p-3 hover:border-accent/20 hover:bg-accent/[0.03] transition-all"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className={`w-2.5 h-2.5 rounded-full ${getRiskDotColor(sim.riskClassification)} shrink-0`} />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-primary/85 group-hover:text-accent transition-colors truncate">
                              {sim.assetName}
                            </p>
                            <p className="text-sm text-tertiary mt-0.5">
                              {sim.cityName} · ISO {sim.category} · {safeToFixed(sim.estimatedLifespanYears, 1)} yr
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-tertiary font-mono">{new Date(sim.timestamp).toLocaleDateString()}</span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase ${getRiskBadgeColor(sim.riskClassification)}`}>
                            {sim.riskClassification}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-white/20 group-hover:text-accent transition-colors" />
                        </div>
                      </div>
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </LayoutShell>
  );
}
