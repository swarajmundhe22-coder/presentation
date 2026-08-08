import { FormEvent, useState, useMemo, useRef, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";
import { Search, Building2, X, Check, ChevronDown, MapPin, Globe, MapPinned } from "lucide-react";

import { LayoutShell } from "../components/LayoutShell";
import { CorrosionButton, CorrosionInput } from "../components/ui";
import { useApi } from "../hooks/useApi";
import { CITIES, ASSET_PROFILES } from "../data/modelData";

import type { InfrastructureValidationResponse, MaterialCheckResponse } from "../types/domain";
import { EmptyState } from "../components/ui-states";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.1 } }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20, filter: "blur(4px)" },
  visible: {
    opacity: 1, y: 0, filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] }
  }
};

const structureTypes = [
  { value: "bridge_beam", label: "Beam Bridge" },
  { value: "bridge_suspension", label: "Suspension Bridge" },
  { value: "flyover_elevated_roadway", label: "Flyover / Elevated Roadway" },
  { value: "high_rise_residential_it_tower", label: "High-Rise / IT Tower" },
  { value: "industrial_shed_warehouse", label: "Industrial Shed / Warehouse" },
  { value: "offshore_platform_fixed", label: "Fixed Offshore Platform" },
  { value: "storage_tank_ast", label: "Storage Tank (AST)" },
  { value: "wind_turbine_tower", label: "Wind Turbine Tower" },
  { value: "pune_rcc_building", label: "RCC Building (Pune)" },
  { value: "mumbai_rcc_building", label: "RCC Building (Mumbai)" },
  { value: "mumbai_coastal_bridge", label: "Coastal Bridge (Mumbai)" },
  { value: "mumbai_seawall", label: "Seawall (Mumbai)" },
];

const materialSystems = [
  { value: "steel", label: "Steel" },
  { value: "concrete", label: "Concrete / Reinforced Concrete" },
  { value: "composite", label: "Composite (Steel-Concrete)" },
  { value: "masonry", label: "Masonry" },
  { value: "timber", label: "Timber" }
];

const designCodes = [
  { value: "IS_456", label: "IS 456:2000 (Indian Concrete)" },
  { value: "IS_800", label: "IS 800:2007 (Indian Steel)" },
  { value: "IS_1893", label: "IS 1893 (Seismic)" },
  { value: "ASCE_7", label: "ASCE 7-22 (US Wind/Seismic)" },
  { value: "EN_1990", label: "EN 1990 (Eurocode)" },
  { value: "AISC_360", label: "AISC 360-22 (US Steel)" }
];

const exposureCategories = [
  { value: "B", label: "B (Urban/Suburban)" },
  { value: "C", label: "C (Open Terrain)" },
  { value: "D", label: "D (Coastal/Water)" }
];

export default function InfrastructurePage() {
  const { run, loading, error } = useApi();
  const [result, setResult] = useState<InfrastructureValidationResponse | null>(null);
  const [activeForm, setActiveForm] = useState<"validation" | "materials">("validation");
  const [materialResult, setMaterialResult] = useState<MaterialCheckResponse | null>(null);

  const [structureType, setStructureType] = useState("bridge_beam");
  const [structureHeight, setStructureHeight] = useState(30);
  const [materialSystem, setMaterialSystem] = useState("steel");
  const [designCode, setDesignCode] = useState("IS_456");
  const [exposureCategory, setExposureCategory] = useState("C");
  const [projectedArea, setProjectedArea] = useState(500);
  const [deadLoad, setDeadLoad] = useState(5000);
  const [liveLoad, setLiveLoad] = useState(2000);

  const [checkMaterial, setCheckMaterial] = useState("");
  const [checkTemp, setCheckTemp] = useState(25);
  const [checkRh, setCheckRh] = useState(65);
  const [checkChloride, setCheckChloride] = useState(15);
  const [checkPh, setCheckPh] = useState(7);

  async function handleValidate(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await run<InfrastructureValidationResponse>("/infrastructure/validate", {
        method: "POST",
        body: JSON.stringify({
          structure_type: structureType,
          structure_height_ft: structureHeight,
          material_system: materialSystem,
          design_code: designCode,
          exposure_category: exposureCategory,
          effective_projected_area_m2: projectedArea,
          loads: { dead_load_kN: deadLoad, live_load_kN: liveLoad }
        })
      });
      setResult(res);
    } catch { /* handled */ }
  }

  async function handleMaterialCheck(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await run<MaterialCheckResponse>(`/infrastructure/check-material?material=${encodeURIComponent(checkMaterial)}`, {
        method: "POST",
        body: JSON.stringify({
          temperature_c: checkTemp,
          relative_humidity_pct: checkRh,
          chloride_ppm: checkChloride,
          ph: checkPh
        })
      });
      setMaterialResult(res);
    } catch { /* handled */ }
  }

  return (
    <LayoutShell
      title="Infrastructure Assets"
      subtitle="Structural assessment, code compliance verification, and material integrity checks for critical infrastructure assets."
    >
      <motion.div variants={containerVariants} initial="hidden" animate="visible">
        {/* Section intro */}
        <motion.div variants={itemVariants} className="glass-illuminated mb-6 rounded-xl p-6">
          <p className="type-label mb-2">Structural Command</p>
          <h2 className="mission-header mb-2">
            {ASSET_PROFILES.length} infrastructure profiles across {CITIES.length} calibrated cities.
          </h2>
          <p className="type-body-sm text-white/40 max-w-2xl">
            Run code-compliant structural checks, verify material integrity, and assess remaining capacity against design standards.
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent/20 border border-accent/30 text-xs font-mono font-bold text-accent hover:bg-accent/30 transition-all">
              Multi-code compliance engine
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Limit state verification active
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Material degradation analysis
            </span>
          </div>
        </motion.div>

        {/* Asset Explorer */}
        <motion.div variants={itemVariants} className="mb-6">
          <AssetExplorer />
        </motion.div>

        {error && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="mb-4 rounded-xl border border-red-500/20 bg-red-500/[0.04] p-4 type-body-sm text-red-300/80">{error}</motion.div>
        )}

        {/* Tab buttons */}
        <motion.div variants={itemVariants} className="mb-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => setActiveForm("validation")}
            className={`px-5 py-2.5 rounded-xl text-xs font-mono font-bold transition-all ${activeForm === "validation" ? "bg-accent/20 border border-accent/30 text-accent hover:bg-accent/30" : "bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] text-white/80 hover:bg-white/[0.1] hover:border-white/[0.15]"}`}>
            Structural Validation
          </button>
          <button type="button" onClick={() => setActiveForm("materials")}
            className={`px-5 py-2.5 rounded-xl text-xs font-mono font-bold transition-all ${activeForm === "materials" ? "bg-accent/20 border border-accent/30 text-accent hover:bg-accent/30" : "bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] text-white/80 hover:bg-white/[0.1] hover:border-white/[0.15]"}`}>
            Material Integrity Check
          </button>
        </motion.div>

        {activeForm === "validation" && (
          <motion.div key="val" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }} className="grid gap-4 lg:grid-cols-2">
            <form onSubmit={handleValidate} className="glass-md rounded-xl border border-white/[0.06] p-6 space-y-4">
              <h2 className="type-label">Code Compliance Check</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="grid gap-1 type-small text-white/70">
                  Structure Type
                  <select className="glass-input w-full px-3 py-2 rounded-lg text-xs"
                    value={structureType} onChange={(e) => setStructureType(e.target.value)}>
                    {structureTypes.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </label>
                <label className="grid gap-1 type-small text-white/70">
                  Material System
                  <select className="glass-input w-full px-3 py-2 rounded-lg text-xs"
                    value={materialSystem} onChange={(e) => setMaterialSystem(e.target.value)}>
                    {materialSystems.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </label>
                <label className="grid gap-1 type-small text-white/70">
                  Design Code
                  <select className="glass-input w-full px-3 py-2 rounded-lg text-xs"
                    value={designCode} onChange={(e) => setDesignCode(e.target.value)}>
                    {designCodes.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </label>
                <label className="grid gap-1 type-small text-white/70">
                  Exposure Category
                  <select className="glass-input w-full px-3 py-2 rounded-lg text-xs"
                    value={exposureCategory} onChange={(e) => setExposureCategory(e.target.value)}>
                    {exposureCategories.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
                  </select>
                </label>
                <CorrosionInput
                  label="Height"
                  type="number"
                  unit="ft"
                  min={5}
                  max={500}
                  value={String(structureHeight)}
                  onChange={(val) => setStructureHeight(Number(val))}
                />
                <CorrosionInput
                  label="Projected Area"
                  type="number"
                  unit="m²"
                  min={1}
                  value={String(projectedArea)}
                  onChange={(val) => setProjectedArea(Number(val))}
                />
                <CorrosionInput
                  label="Dead Load"
                  type="number"
                  unit="kN"
                  min={0}
                  value={String(deadLoad)}
                  onChange={(val) => setDeadLoad(Number(val))}
                />
                <CorrosionInput
                  label="Live Load"
                  type="number"
                  unit="kN"
                  min={0}
                  value={String(liveLoad)}
                  onChange={(val) => setLiveLoad(Number(val))}
                />
              </div>
              <CorrosionButton variant="cathode" size="lg" glow type="submit" disabled={loading}>
                {loading ? "Validating..." : "Run Structural Validation"}
              </CorrosionButton>
              <p className="type-small text-tertiary/50 font-mono">
                Height: 5-500 ft · Area: ≥1 m² · Loads: ≥0 kN
              </p>
            </form>

            <div className="space-y-3">
              {result && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="glass-md rounded-xl border border-emerald-500/20 p-5">
                  <h3 className="type-body-sm font-semibold text-emerald-400">Validation Result</h3>
                  <pre className="mt-3 overflow-x-auto rounded bg-black/30 p-3 font-mono text-xs text-accent/80">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                </motion.div>
              )}
              <div className="glass-sm rounded-xl border border-white/[0.04] p-5">
                <p className="type-label text-white/55">Supported Checks</p>
                <div className="mt-2 grid sm:grid-cols-2 gap-2 type-body-sm text-white/65">
                  <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-blue" /> Wind load (ASCE 7)</span>
                  <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-accent" /> Seismic shear</span>
                  <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-magenta" /> ULS capacity</span>
                  <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> SLS deflection</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeForm === "materials" && (
          <motion.div key="mat" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }} className="grid gap-4 lg:grid-cols-2">
            <form onSubmit={handleMaterialCheck} className="glass-md rounded-xl border border-white/[0.06] p-6 space-y-4">
              <h2 className="type-label">Material Integrity Check</h2>
              <CorrosionInput
                label="Material Key"
                type="text"
                value={checkMaterial}
                onChange={(val) => setCheckMaterial(val)}
                placeholder="e.g. carbon_steel, m25_concrete, stainless_316"
                required
              />
              <div className="grid sm:grid-cols-2 gap-3">
                <CorrosionInput
                  label="Temperature"
                  type="number"
                  unit="°C"
                  step={0.1}
                  value={String(checkTemp)}
                  onChange={(val) => setCheckTemp(Number(val))}
                />
                <CorrosionInput
                  label="Relative Humidity"
                  type="number"
                  unit="%"
                  min={0}
                  max={100}
                  value={String(checkRh)}
                  onChange={(val) => setCheckRh(Number(val))}
                />
                <CorrosionInput
                  label="Chloride"
                  type="number"
                  unit="ppm"
                  min={0}
                  value={String(checkChloride)}
                  onChange={(val) => setCheckChloride(Number(val))}
                />
                <CorrosionInput
                  label="pH"
                  type="number"
                  min={0}
                  max={14}
                  step={0.1}
                  value={String(checkPh)}
                  onChange={(val) => setCheckPh(Number(val))}
                />
              </div>
              <CorrosionButton variant="cathode" size="lg" glow type="submit" disabled={loading}>
                {loading ? "Checking..." : "Check Material Integrity"}
              </CorrosionButton>
              <p className="type-small text-white/35">Material keys: carbon_steel, stainless_316, m25_concrete, reinforced_steel, timber_teak, basalt_stone, etc.</p>
            </form>

            <div className="space-y-3">
              {materialResult && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="glass-md rounded-xl border border-emerald-500/20 p-5">
                  <h3 className="type-body-sm font-semibold text-emerald-400">Material Assessment</h3>
                  <pre className="mt-3 overflow-x-auto rounded bg-black/30 p-3 font-mono text-xs text-accent/80">
                    {JSON.stringify(materialResult, null, 2)}
                  </pre>
                </motion.div>
              )}
              <div className="glass-sm rounded-xl border border-white/[0.04] p-5">
                <p className="type-label text-white/55">Available Materials (—)</p>
                <p className="type-body-sm mt-1 text-white/50">Loaded from calibrated material database · Search or filter to refine</p>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>
    </LayoutShell>
  );
}

/* ─── City Dropdown Component ─── */
function CityDropdown({ cities, selectedCities, onToggleCity, assetProfiles }: {
  cities: typeof CITIES;
  selectedCities: string[];
  onToggleCity: (city: string) => void;
  assetProfiles: typeof ASSET_PROFILES;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredCities = useMemo(() => {
    if (!searchQuery.trim()) return cities;
    const q = searchQuery.toLowerCase();
    return cities.filter(c => c.name.toLowerCase().includes(q));
  }, [cities, searchQuery]);

  return (
    <div ref={dropdownRef} className="relative" style={{ minWidth: 220 }}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all w-full"
      >
        <MapPin className="w-3.5 h-3.5 text-amber-400" />
        <span className="flex-1 text-left">
          {selectedCities.length === 0
            ? "Filter by city..."
            : `${selectedCities.length} city${selectedCities.length > 1 ? "ies" : ""} selected`}
        </span>
        <ChevronDown className={`w-3 h-3 text-white/40 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 z-50 mt-1 rounded-xl border border-white/[0.08] bg-bg-3 shadow-xl overflow-hidden">
          {/* Search input */}
          <div className="p-2 border-b border-white/[0.04]">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-white/30" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cities..."
                className="w-full pl-8 pr-3 py-2 rounded-lg text-xs bg-black/30 border border-white/[0.06] text-white/80 placeholder-white/30 focus:outline-none focus:border-accent/40"
                autoFocus
              />
            </div>
          </div>

          {/* City list */}
          <div className="max-h-48 overflow-y-auto">
            {filteredCities.length === 0 ? (
              <EmptyState title="No Cities Found" description="Try adjusting your search to find infrastructure assets." illustration="search" />
            ) : (
              filteredCities.map((city) => {
                const isSelected = selectedCities.includes(city.name);
                const assetCount = assetProfiles.filter(a => a.city === city.name).length;
                return (
                  <button
                    key={city.name}
                    type="button"
                    onClick={() => {
                      onToggleCity(city.name);
                      setSearchQuery("");
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-colors hover:bg-white/[0.04] ${
                      isSelected ? "bg-amber-500/10 text-amber-300" : "text-white/70"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full shrink-0 ${
                      city.severityFactor >= 1.30 ? "bg-red-500" :
                      city.severityFactor >= 1.05 ? "bg-orange-500" :
                      city.severityFactor >= 0.95 ? "bg-yellow-500" :
                      "bg-green-500"
                    }`} />
                    <span className="flex-1">{city.name}</span>
                    <span className="type-small font-mono opacity-50">{assetCount} assets</span>
                    {isSelected && <Check className="w-3 h-3 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-2 border-t border-white/[0.04] flex gap-2">
            <button
              type="button"
              onClick={() => {
                const allCityNames = cities.map(c => c.name);
                allCityNames.forEach(name => {
                  if (!selectedCities.includes(name)) onToggleCity(name);
                });
                setSearchQuery("");
              }}
              className="flex-1 py-1.5 rounded-lg type-label font-mono bg-accent/10 text-accent hover:bg-accent/20 transition-colors"
            >
              Select All ({cities.length})
            </button>
            <button
              type="button"
              onClick={() => {
                selectedCities.forEach(name => onToggleCity(name));
                setSearchQuery("");
              }}
              className="flex-1 py-1.5 rounded-lg type-label font-mono bg-white/[0.04] text-white/50 hover:bg-white/[0.08] transition-colors"
            >
              Clear All ({selectedCities.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


/* ─── Multi-Gradient Presets ─── */
const ASSET_GRADIENTS = [
  "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-500/12 via-blue-500/4 to-transparent",
  "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-500/12 via-orange-500/4 to-transparent",
  "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-500/12 via-teal-500/4 to-transparent",
  "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-500/12 via-pink-500/4 to-transparent",
];

/* ─── Asset Color Palette ─── */
const ASSET_COLORS: Record<string, {
  border: string; gradient: string; text: string; badge: string;
}> = {
  "Global":        { border: "border-cyan-500/30", gradient: ASSET_GRADIENTS[0], text: "text-cyan-300",  badge: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30" },
  "City-Specific": { border: "border-amber-500/30", gradient: ASSET_GRADIENTS[1], text: "text-amber-300",  badge: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
};

const MATERIAL_COLORS = [
  "bg-blue-500/10 text-blue-300 border-blue-500/20",
  "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  "bg-purple-500/10 text-purple-300 border-purple-500/20",
  "bg-rose-500/10 text-rose-300 border-rose-500/20",
  "bg-amber-500/10 text-amber-300 border-amber-500/20",
  "bg-cyan-500/10 text-cyan-300 border-cyan-500/20",
  "bg-pink-500/10 text-pink-300 border-pink-500/20",
  "bg-orange-500/10 text-orange-300 border-orange-500/20",
];

/* ─── Asset Explorer Component ─── */
function AssetExplorer() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [includeGlobal, setIncludeGlobal] = useState(true);

  const filteredAssets = useMemo(() => {
    let list = ASSET_PROFILES;
    if (selectedCities.length > 0 || !includeGlobal) {
      if (!includeGlobal) {
        list = list.filter((a) => a.category !== "Global");
      }
      if (selectedCities.length > 0) {
        list = list.filter((a) => a.city && selectedCities.includes(a.city));
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.materials.some((m) => m.toLowerCase().includes(q))
      );
    }
    return list;
  }, [selectedCities, includeGlobal, searchQuery]);

  const globalCount = ASSET_PROFILES.filter((a) => a.category === "Global").length;
  const citySpecificCount = ASSET_PROFILES.filter((a) => a.category === "City-Specific").length;

  function toggleCity(city: string) {
    setSelectedCities((prev) =>
      prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]
    );
  }

  function clearAssetFilters() {
    setSelectedCities([]);
    setIncludeGlobal(true);
    setSearchQuery("");
  }

  const hasFilters = selectedCities.length > 0 || !includeGlobal || searchQuery;

  return (
    <div className="glass-lg rounded-xl border border-white/[0.06] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-5 md:px-6 md:py-5 border-b border-white/[0.04]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Building2 className="w-5 h-5 text-accent" />
              <span className="type-label">Asset Portfolio</span>
            </div>
            <h1 className="mission-header text-2xl md:text-3xl">
              {ASSET_PROFILES.length}
              <span className="text-base md:text-lg font-normal text-white/40 ml-2 align-middle">infrastructure profiles</span>
            </h1>
            <p className="type-small font-mono text-white/45 mt-1">
              <span className="text-cyan-400 font-bold">{globalCount}</span> global ·
              <span className="text-amber-400 font-bold"> {citySpecificCount}</span> city-specific ·
              <span className="text-blue-300 font-bold"> {CITIES.length}</span> cities
              {hasFilters && (
                <span className="ml-2 text-white/25">· {filteredAssets.length} results</span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/30" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search assets..."
                className="glass-input w-48 pl-9 pr-3 py-2.5 rounded-lg text-sm"
              />
            </div>
            {hasFilters && (
              <button onClick={clearAssetFilters} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
                <X className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* City Selector — Dropdown + Preset Chips */}
        <div className="flex flex-wrap items-center gap-2 mt-4">
          {/* Global toggle chip */}
          <button
            onClick={() => setIncludeGlobal(!includeGlobal)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border transition-all duration-200 ${
              includeGlobal
                ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                : "border-white/[0.08] bg-white/[0.02] text-white/50 hover:border-white/20 hover:text-white/75"
            }`}
          >
            <Globe className={`w-3 h-3 ${includeGlobal ? "text-cyan-300" : "text-white/50"}`} />
            <span className="type-small font-bold uppercase">Global</span>
            <span className="opacity-50">({globalCount})</span>
            {includeGlobal && <Check className="w-2.5 h-2.5 ml-0.5" />}
          </button>

          {/* City Dropdown */}
          <CityDropdown
            cities={CITIES}
            selectedCities={selectedCities}
            onToggleCity={toggleCity}
            assetProfiles={ASSET_PROFILES}
          />

          {/* Selected city chips (compact — only for selected cities) */}
          {selectedCities.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedCities.map((cityName) => {
                const city = CITIES.find(c => c.name === cityName);
                const assetCount = ASSET_PROFILES.filter(a => a.city === cityName).length;
                return (
                  <button
                    key={cityName}
                    onClick={() => toggleCity(cityName)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 text-amber-300 type-label font-mono font-bold uppercase hover:bg-amber-500/25 transition-all"
                  >
                    <MapPinned className="w-2.5 h-2.5" />
                    {cityName}
                    <span className="opacity-60">({assetCount})</span>
                    <X className="w-2.5 h-2.5 ml-0.5 opacity-60" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Asset Grid */}
      <div className="p-5 md:p-6">
        {filteredAssets.length === 0 ? (
          <div className="text-center py-16">
            <Building2 className="mx-auto h-12 w-12 text-white/15" />
            <p className="mt-4 type-body font-semibold text-white/35">No assets match your filters</p>
            <button onClick={clearAssetFilters} className="mt-4 inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Clear All Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredAssets.slice(0, 30).map((asset, idx) => {
                const ac = ASSET_COLORS[asset.category] ?? ASSET_COLORS["Global"];
                const materialHash = asset.materials.reduce((s, m) => s + m.length, 0);
                return (
                  <motion.div
                    key={asset.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.015, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className={`glass-sm group relative rounded-xl border ${ac.border} ${ac.gradient} p-5 hover:brightness-110 card-lift`}
                  >
                    <div className={`absolute top-0 left-0 right-0 h-0.5 rounded-t-xl ${asset.category === "Global" ? "bg-cyan-500/30" : "bg-amber-500/30"}`} />

                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-base font-display font-bold text-white/90 leading-snug">{asset.name}</h3>
                      <span className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full type-label font-mono font-bold uppercase tracking-wider border ${ac.badge}`}>
                        {asset.category === "Global" ? <><Globe className="w-2.5 h-2.5" /> Global</> : <><MapPinned className="w-2.5 h-2.5" /> {asset.city}</>}
                      </span>
                    </div>

                    <p className="type-body-sm text-white/55 leading-relaxed line-clamp-2 mb-4">{asset.description}</p>

                    <div className="flex flex-wrap gap-1.5">
                      {asset.materials.slice(0, 4).map((m, mi) => (
                        <span key={m} className={`px-2.5 py-1 rounded-md border type-label font-mono font-medium ${MATERIAL_COLORS[(materialHash + mi) % MATERIAL_COLORS.length]}`}>
                          {m}
                        </span>
                      ))}
                      {asset.materials.length > 4 && (
                        <span className="px-2 py-0.5 type-label font-mono text-white/30 font-bold">+{asset.materials.length - 4}</span>
                      )}
                    </div>

                    <div className={`absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none ${
                      asset.category === "Global" ? "bg-cyan-500/5" : "bg-amber-500/5"
                    }`} style={{ filter: "blur(28px)", transform: "scale(0.85)" }} />
                  </motion.div>
                );
              })}
            </div>
            {filteredAssets.length > 30 && (
              <div className="text-center py-4 mt-4">
                <p className="type-small font-mono text-white/35">Showing 30 of {filteredAssets.length} results. Refine your search to narrow down.</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Stats Footer */}
      <div className="px-5 md:px-6 py-3 border-t border-white/[0.04] bg-white/[0.01]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="type-small font-mono text-white/35">
            <span className="text-cyan-400 font-bold">{filteredAssets.length}</span> of {ASSET_PROFILES.length} assets shown
          </span>
          <span className="type-small font-mono text-white/35">
            <span className="text-blue-300 font-bold">{CITIES.length}</span> cities ·
            <span className="text-amber-400 font-bold"> {citySpecificCount}</span> local profiles
          </span>
        </div>
      </div>
    </div>
  );
}
