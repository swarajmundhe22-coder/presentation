import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";
import {
  MapPin, Globe, Radar, Thermometer, Droplets, Wind,
  Shield, ArrowUp, ArrowDown, Search
} from "lucide-react";
import { LayoutShell } from "../components/LayoutShell";
import { CITIES } from "../data/modelData";
import {
  computeCorrosionRateUmYr,
  computeSeasonalRange,
  getCategoryFromRate,
  getCategoryBadgeColor,
} from "../utils/corrosionRate";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.03, delayChildren: 0.1 } }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20, filter: "blur(4px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } }
};

/* ─── Severity color mapping ─── */
function getSeverityColor(sev: number): string {
  if (sev >= 1.30) return "bg-red-500";
  if (sev >= 1.10) return "bg-orange-500";
  if (sev >= 1.00) return "bg-yellow-500";
  if (sev >= 0.90) return "bg-lime-500";
  return "bg-green-500";
}

/* ─── Region grouping ─── */
const REGIONS: Record<string, string[]> = {
  "International": ["Singapore", "Dubai", "Shanghai", "London", "New York"],
  "Maharashtra (Core)": ["Mumbai", "Pune", "Nagpur", "Nashik", "Aurangabad", "Kolhapur", "Solapur", "Amravati", "Sangvi", "Malkapur"],
  "Maharashtra (Expanded)": ["Thane", "Navi Mumbai", "Ratnagiri", "Jalgaon", "Dhule", "Chandrapur", "Latur"],
  "South India": ["Bengaluru", "Chennai", "Hyderabad", "Kochi", "Visakhapatnam", "Thiruvananthapuram", "Coimbatore", "Mysore", "Mangalore", "Hubli", "Vijayawada", "Salem", "Kozhikode", "Tiruchirappalli", "Belagavi", "Tirupati", "Warangal", "Nellore", "Kanyakumari", "Ooty / Udhagamandalam", "Pondicherry / Puducherry"],
  "North & Central India": ["Delhi", "Jaipur", "Lucknow", "Chandigarh", "Bhopal", "Indore", "Varanasi", "Agra", "Dehradun", "Jammu", "Amritsar", "Patna", "Srinagar", "Shimla", "Udaipur", "Jodhpur", "Kota", "Haridwar", "Mathura", "Bikaner", "Ajmer"],
  "West India": ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Bhavnagar", "Jamnagar", "Gandhinagar", "Porbandar", "Panaji / Goa"],
  "East India": ["Kolkata", "Guwahati", "Bhubaneswar", "Madurai", "Ranchi", "Jamshedpur", "Cuttack", "Siliguri", "Dhanbad", "Puri", "Rourkela", "Sambalpur", "Bokaro", "Bilaspur"],
  "Northeast India": ["Shillong", "Gangtok", "Imphal", "Aizawl", "Agartala", "Itanagar"],
};

/* ─── Category breakdown helpers ─── */
/* ─── Main Page ─── */
export default function CorrosionAtlasPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"severity" | "name" | "humidity" | "chloride">("severity");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");

  const cityDataWithRates = useMemo(() => {
    return CITIES.map(city => {
      const rateUmYr = computeCorrosionRateUmYr({
        temperature: city.temperature,
        humidity: city.humidity,
        chloride: city.chloride,
        so2: city.so2,
      });
      const { category, description, color } = getCategoryFromRate(rateUmYr);
      const seasonal = computeSeasonalRange({
        temperature: city.temperature,
        humidity: city.humidity,
        chloride: city.chloride,
        so2: city.so2,
      });
      return { ...city, rateUmYr, isoCategory: category, isoDescription: description, isoColor: color, seasonal };
    });
  }, []);

  const filteredCities = useMemo(() => {
    let list = [...cityDataWithRates];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(c => c.name.toLowerCase().includes(q) || c.riskClassification.toLowerCase().includes(q));
    }

    if (selectedRegion && REGIONS[selectedRegion]) {
      const regionCities = REGIONS[selectedRegion];
      list = list.filter(c => regionCities.includes(c.name));
    }

    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "severity") cmp = a.severityFactor - b.severityFactor;
      else if (sortBy === "name") cmp = a.name.localeCompare(b.name);
      else if (sortBy === "humidity") cmp = a.humidity - b.humidity;
      else if (sortBy === "chloride") cmp = a.chloride - b.chloride;
      return sortDir === "desc" ? -cmp : cmp;
    });

    return list;
  }, [cityDataWithRates, searchQuery, selectedRegion, sortBy, sortDir]);

  const toggleSort = (field: typeof sortBy) => {
    if (sortBy === field) setSortDir(d => d === "desc" ? "asc" : "desc");
    else { setSortBy(field); setSortDir("desc"); }
  };

  // Summary stats
  const avgSeverity = cityDataWithRates.reduce((s, c) => s + c.severityFactor, 0) / cityDataWithRates.length;
  const maxSeverity = Math.max(...cityDataWithRates.map(c => c.severityFactor));
  const minSeverity = Math.min(...cityDataWithRates.map(c => c.severityFactor));
  const avgHumidity = Math.round(cityDataWithRates.reduce((s, c) => s + c.humidity, 0) / cityDataWithRates.length);
  const avgChloride = Math.round(cityDataWithRates.reduce((s, c) => s + c.chloride, 0) / cityDataWithRates.length);

  const criticalCount = cityDataWithRates.filter(c => c.severityFactor >= 1.30).length;
  const highCount = cityDataWithRates.filter(c => c.severityFactor >= 1.10 && c.severityFactor < 1.30).length;
  const moderateCount = cityDataWithRates.filter(c => c.severityFactor >= 0.95 && c.severityFactor < 1.10).length;
  const lowCount = cityDataWithRates.filter(c => c.severityFactor < 0.95).length;

  const regionKeys = Object.keys(REGIONS);

  return (
    <LayoutShell
      title="Corrosion Atlas"
      subtitle="Interactive dashboard — 123 ISO 9223-calibrated cities across India and global strategic locations."
    >
      <motion.div variants={containerVariants} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.05 }} className="space-y-6">

        {/* ─── KPI Summary Row ─── */}
        <motion.div variants={itemVariants} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="glass-md rounded-xl p-4 border border-white/[0.06]">
            <div className="flex items-center gap-2 mb-1">
              <Globe className="w-4 h-4 text-accent" />
              <span className="type-label text-white/50">Cities</span>
            </div>
            <span className="text-2xl font-black font-display text-white">{CITIES.length}</span>
            <div className="flex gap-1 mt-1">
              <span className="type-small font-mono text-red-400/70">{criticalCount} critical</span>
              <span className="type-small font-mono text-white/20">·</span>
              <span className="type-small font-mono text-orange-400/70">{highCount} high</span>
              <span className="type-small font-mono text-white/20">·</span>
              <span className="type-small font-mono text-yellow-400/70">{moderateCount} moderate</span>
              <span className="type-small font-mono text-white/20">·</span>
              <span className="type-small font-mono text-green-400/70">{lowCount} low</span>
            </div>
          </div>

          <div className="glass-md rounded-xl p-4 border border-white/[0.06]">
            <div className="flex items-center gap-2 mb-1">
              <Thermometer className="w-4 h-4 text-orange-400" />
              <span className="type-label text-white/50">Avg Severity</span>
            </div>
            <span className="text-2xl font-black font-display text-white">{avgSeverity.toFixed(2)}x</span>
            <div className="flex gap-3 mt-1">
              <span className="type-small font-mono text-green-400/70">↓ {minSeverity.toFixed(2)}</span>
              <span className="type-small font-mono text-red-400/70">↑ {maxSeverity.toFixed(2)}</span>
            </div>
          </div>

          <div className="glass-md rounded-xl p-4 border border-white/[0.06]">
            <div className="flex items-center gap-2 mb-1">
              <Droplets className="w-4 h-4 text-blue-400" />
              <span className="type-label text-white/50">Avg Humidity</span>
            </div>
            <span className="text-2xl font-black font-display text-white">{avgHumidity}%</span>
            <span className="type-small font-mono text-white/30 mt-1 block">Annual mean RH</span>
          </div>

          <div className="glass-md rounded-xl p-4 border border-white/[0.06]">
            <div className="flex items-center gap-2 mb-1">
              <Wind className="w-4 h-4 text-cyan-400" />
              <span className="type-label text-white/50">Avg Chloride</span>
            </div>
            <span className="text-2xl font-black font-display text-white">{avgChloride}</span>
            <span className="type-small font-mono text-white/30 mt-1 block">mg/m²/day deposition</span>
          </div>
        </motion.div>

        {/* ─── Risk Distribution Bar ─── */}
        <motion.div variants={itemVariants} className="glass-md rounded-xl p-4 border border-white/[0.06]">
          <div className="flex items-center gap-2 mb-3">
            <Radar className="w-4 h-4 text-accent" />
            <h3 className="type-h5 !mb-0">Corrosivity Distribution</h3>
          </div>
          <div className="flex h-6 rounded-full overflow-hidden">
            {[
              { count: criticalCount, color: "bg-red-500", label: "Critical (≥1.30)" },
              { count: highCount, color: "bg-orange-500", label: "High (1.10-1.29)" },
              { count: moderateCount, color: "bg-yellow-500", label: "Moderate (0.95-1.09)" },
              { count: lowCount, color: "bg-green-500", label: "Low (<0.95)" },
            ].map(seg => (
              <div
                key={seg.label}
                className={`${seg.color} transition-all duration-500`}
                style={{ width: `${(seg.count / Math.max(criticalCount + highCount + moderateCount + lowCount, 1)) * 100}%`, minWidth: seg.count > 0 ? 4 : 0 }}
                title={`${seg.label}: ${seg.count} cities`}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-3 mt-2">
            {[
              { count: criticalCount, color: "bg-red-500", label: "Critical" },
              { count: highCount, color: "bg-orange-500", label: "High" },
              { count: moderateCount, color: "bg-yellow-500", label: "Moderate" },
              { count: lowCount, color: "bg-green-500", label: "Low" },
            ].map(seg => (
              <span key={seg.label} className="flex items-center gap-1.5 type-small font-mono text-white/50">
                <span className={`w-2 h-2 rounded-full ${seg.color}`} />
                {seg.label}: <span className="text-white/70 font-bold">{seg.count}</span>
              </span>
            ))}
          </div>
        </motion.div>

        {/* ─── Filters ─── */}
        <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-3">
          {/* Region selector */}
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setSelectedRegion(null)}
              className={`px-3 py-1.5 rounded-full type-label font-bold uppercase tracking-wider border transition-all ${
                !selectedRegion
                  ? "border-accent/40 bg-accent/15 text-accent"
                  : "border-white/[0.08] text-white/40 hover:text-white/70"
              }`}
            >
              All Regions
            </button>
            {regionKeys.map(region => (
              <button
                key={region}
                onClick={() => setSelectedRegion(selectedRegion === region ? null : region)}
                className={`px-3 py-1.5 rounded-full type-label font-bold uppercase tracking-wider border transition-all ${
                  selectedRegion === region
                    ? "border-accent/40 bg-accent/15 text-accent"
                    : "border-white/[0.08] text-white/40 hover:text-white/70"
                }`}
              >
                {region}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative ml-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/30" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search cities..."
              className="data-surface w-48 pl-9 pr-3 py-2 rounded-lg text-xs"
            />
          </div>
        </motion.div>

        {/* ─── Sort controls ─── */}
        <motion.div variants={itemVariants} className="flex items-center gap-3 type-label font-mono text-white/40">
          <span className="uppercase tracking-wider">Sort by:</span>
          {(["severity", "name", "humidity", "chloride"] as const).map(field => (
            <button
              key={field}
              onClick={() => toggleSort(field)}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg transition-all ${
                sortBy === field ? "bg-accent/10 text-accent" : "hover:text-white/70"
              }`}
            >
              {field.charAt(0).toUpperCase() + field.slice(1)}
              {sortBy === field && (sortDir === "desc" ? <ArrowDown className="w-2.5 h-2.5" /> : <ArrowUp className="w-2.5 h-2.5" />)}
            </button>
          ))}
        </motion.div>

        {/* ─── City Grid ─── */}
        <motion.div variants={itemVariants}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredCities.map((city, i) => {
              const sevColor = getSeverityColor(city.severityFactor);
              const badgeColor = getCategoryBadgeColor(city.isoCategory);
              return (
                <motion.div
                  key={`${city.rank}-${city.name}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.012, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="glass-sm group relative rounded-xl border border-white/[0.06] p-4 hover:border-accent/20 transition-all duration-300 card-lift"
                >
                  {/* Top accent bar */}
                  <div className={`absolute top-0 left-0 right-0 h-0.5 rounded-t-xl ${sevColor}`} style={{ opacity: 0.5 }} />

                  {/* Header */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${sevColor} shrink-0`} />
                      <h4 className="text-sm font-bold font-display text-white/90">{city.name}</h4>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded type-small font-mono font-bold uppercase tracking-wider border ${badgeColor}`}>
                      {city.isoCategory}
                    </span>
                  </div>

                  {/* Metrics */}
                  <div className="grid sm:grid-cols-3 gap-2 mt-3 type-small font-mono">
                    <div>
                      <span className="text-white/30 block">Severity</span>
                      <span className="text-white/80 font-bold">{city.severityFactor.toFixed(2)}x</span>
                    </div>
                    <div>
                      <span className="text-white/30 block">Rate</span>
                      <span className="text-white/80 font-bold">{city.seasonal.annualRateMmYr.toFixed(4)} mm/yr</span>
                    </div>
                    <div>
                      <span className="text-white/30 block">ISO</span>
                      <span className="text-white/80 font-bold">{city.isoDescription}</span>
                    </div>
                  </div>

                  {/* Environmental parameters bar */}
                  <div className="flex items-center gap-2 mt-2">
                    <span className="flex items-center gap-1 type-small font-mono text-white/30">
                      <Thermometer className="w-2.5 h-2.5" /> {city.temperature}°C
                    </span>
                    <span className="flex items-center gap-1 type-small font-mono text-white/30">
                      <Droplets className="w-2.5 h-2.5" /> {city.humidity}%
                    </span>
                    <span className="flex items-center gap-1 type-small font-mono text-white/30">
                      <Wind className="w-2.5 h-2.5" /> Cl⁻ {city.chloride}
                    </span>
                  </div>

                  {/* Seasonal range */}
                  <div className="mt-2 h-1 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-green-500/50 via-yellow-500/50 to-red-500/50"
                      style={{ width: `${Math.min((city.severityFactor / 1.6) * 100, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between type-small font-mono text-white/20 mt-0.5">
                    <span>dry {city.seasonal.dryRateMmYr.toFixed(4)}</span>
                    <span>monsoon {city.seasonal.monsoonRateMmYr.toFixed(4)} mm/yr</span>
                  </div>

                  {/* Data source badge */}
                  <div className="mt-2 flex items-center gap-1">
                    <span className={`inline-block w-1.5 h-1.5 rounded-full ${
                      city.dataSource === "PUBLISHED_STUDY" ? "bg-emerald-500" :
                      city.dataSource === "ISO_STANDARD" ? "bg-blue-500" : "bg-yellow-500"
                    }`} />
                    <span className="type-small font-mono text-white/25">{city.citation?.slice(0, 50)}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {filteredCities.length === 0 && (
            <div className="text-center py-16">
              <MapPin className="mx-auto h-12 w-12 text-white/15" />
              <p className="mt-4 type-body font-semibold text-white/35">No cities match your filters</p>
            </div>
          )}
        </motion.div>

        {/* ─── Footer stats ─── */}
        <motion.div variants={itemVariants} className="data-surface p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 type-small font-mono text-white/30">
            <span>
              Showing <span className="text-white/60 font-bold">{filteredCities.length}</span> of{" "}
              <span className="text-white/60 font-bold">{CITIES.length}</span> cities
            </span>
            <span>
              Data sources: <span className="text-emerald-400">Published Study</span> ·{" "}
              <span className="text-blue-400">ISO Standard</span> ·{" "}
              <span className="text-yellow-400">Inferred</span>
            </span>
          </div>
        </motion.div>
      </motion.div>
    </LayoutShell>
  );
}
