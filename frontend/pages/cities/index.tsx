import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin, Search, X, ArrowLeft, ArrowRight,
  Globe, Thermometer, Droplets, Wind, Shield,
  ArrowUpDown, List, LayoutGrid
} from "lucide-react";
import Link from "next/link";
import { LayoutShell } from "../../components/LayoutShell";
import { CorrosionButton } from "../../components/ui";
import { CITIES } from "../../data/modelData";
import DataConfidenceBadge from "../../components/DataConfidenceBadge";
import { computeSeasonalRange, getCategoryBadgeColor } from "../../utils/corrosionRate";

const ITEMS_PER_PAGE = 12;

type SortKey = "rank" | "name" | "severity" | "temperature" | "humidity" | "chloride" | "so2";

export default function CitiesPage() {
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [sortAsc, setSortAsc] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const filteredCities = useMemo(() => {
    let list = [...CITIES];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((c) =>
        c.name.toLowerCase().includes(q) ||
        c.riskClassification.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.citation.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "rank": cmp = a.rank - b.rank; break;
        case "name": cmp = a.name.localeCompare(b.name); break;
        case "severity": cmp = a.severityFactor - b.severityFactor; break;
        case "temperature": cmp = a.temperature - b.temperature; break;
        case "humidity": cmp = a.humidity - b.humidity; break;
        case "chloride": cmp = a.chloride - b.chloride; break;
        case "so2": cmp = a.so2 - b.so2; break;
      }
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [searchQuery, sortKey, sortAsc]);

  const paginatedCities = filteredCities.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
    setPage(1);
  }

  return (
    <LayoutShell
      title="Calibrated Cities"
      subtitle={`${CITIES.length} ISO-9223-calibrated cities across India and strategic global locations — environmental parameters, ISO corrosivity classifications, and computed corrosion rates.`}
    >
      <div className="space-y-6">
        {/* Hero Stats */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-illuminated p-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-signal/10 border border-signal/20">
                  <Globe className="w-4 h-4 text-signal" />
                </div>
                <span className="type-meta text-signal/70">Regional Coverage</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-display font-black tracking-tight text-white leading-none">
                {CITIES.length}
                <span className="text-lg md:text-xl font-normal text-white/40 ml-3 align-middle">cities</span>
              </h1>
              <p className="type-small text-tertiary mt-2">
                {filteredCities.length} of {CITIES.length} cities visible
                <span className="ml-2 text-white/30">
                  · ISO C1–CX classification · ISO 9223 dose-response computed rates
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 bg-white/[0.03] rounded-xl p-1 border border-white/[0.06]">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-lg transition-all ${viewMode === "grid" ? "bg-accent/20 text-accent" : "text-white/40 hover:text-white/70"}`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-lg transition-all ${viewMode === "list" ? "bg-accent/20 text-accent" : "text-white/40 hover:text-white/70"}`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Search & Sort */}
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-telemetry p-5"
        >
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                placeholder="Search cities by name, classification, or description..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-accent/50 transition-all"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="type-label text-white/40">Sort:</span>
              {([
                { key: "rank", label: "Rank" },
                { key: "name", label: "Name" },
                { key: "severity", label: "Severity" },
                { key: "temperature", label: "Temp" },
                { key: "humidity", label: "Humidity" },
              ] as { key: SortKey; label: string }[]).map((s) => (
                <button
                  key={s.key}
                  onClick={() => toggleSort(s.key)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border type-label font-bold uppercase tracking-wider transition-all ${
                    sortKey === s.key
                      ? "border-accent/40 bg-accent/15 text-accent"
                      : "border-white/[0.08] bg-white/[0.02] text-white/50 hover:border-white/20"
                  }`}
                >
                  {s.label}
                  {sortKey === s.key && (
                    <ArrowUpDown className="w-2.5 h-2.5" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* ISO Category legend */}
          <div className="flex flex-wrap gap-2">
            {["C1", "C2", "C3", "C4", "C5", "CX"].map((cat) => {
              const color = getCategoryBadgeColor(cat);
              return (
                <span key={cat} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full type-small font-mono font-bold uppercase tracking-wider border ${color}`}>
                  ISO {cat}
                </span>
              );
            })}
          </div>
        </motion.div>

        {/* City Cards */}
        <AnimatePresence mode="wait">
          {paginatedCities.length === 0 ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="glass-illuminated p-16 text-center"
            >
              <MapPin className="mx-auto h-12 w-12 text-white/15" />
              <p className="mt-4 type-h5 text-white/40">No cities match your filters</p><CorrosionButton variant="neutral" glow={false} size="sm" onClick={() => { setSearchQuery(""); setPage(1); }}>Clear Filters</CorrosionButton>
            </motion.div>
          ) : viewMode === "grid" ? (
            <motion.div key="grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
            >
              {paginatedCities.map((city, idx) => {
                const seasonal = computeSeasonalRange({
                  temperature: city.temperature,
                  humidity: city.humidity,
                  chloride: city.chloride,
                  so2: city.so2,
                });
                const isoColor = getCategoryBadgeColor(seasonal.category);

                const severityColor =
                  city.severityFactor >= 1.30 ? "bg-magenta" :
                  city.severityFactor >= 1.05 ? "bg-accent" :
                  city.severityFactor >= 0.95 ? "bg-blue" :
                  "bg-emerald-500";

                return (
                  <motion.div
                    key={city.name}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.025, duration: 0.3 }}
                    className="glass-sm group relative rounded-xl border border-white/[0.06] p-5 hover:border-accent/20 card-lift"
                  >
                    {/* Top accent bar */}
                    <div className={`absolute top-0 left-0 right-0 h-0.5 rounded-t-xl ${severityColor}`} />

                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${severityColor} shrink-0`} />
                        <h3 className="text-lg font-display font-bold text-white/90">{city.name}</h3>
                      </div>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded type-small font-mono font-bold uppercase tracking-wider border ${isoColor}`}>
                        ISO {seasonal.category}
                      </span>
                    </div>

                    <p className="type-body-sm text-primary/60 leading-relaxed line-clamp-2 mb-3">
                      {city.riskClassification} · {city.description}
                    </p>

                    {/* Environmental data */}
                    <div className="grid sm:grid-cols-2 gap-2 mb-3">
                      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.04]">
                        <Thermometer className="w-3 h-3 text-orange-300" />
                        <span className="type-label font-mono text-white/60">{city.temperature}°C</span>
                      </div>
                      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.04]">
                        <Droplets className="w-3 h-3 text-cyan-400" />
                        <span className="type-label font-mono text-white/60">{city.humidity}%</span>
                      </div>
                      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.04]">
                        <Wind className="w-3 h-3 text-purple-300" />
                        <span className="type-label font-mono text-white/60">{city.chloride} mg/m²</span>
                      </div>
                      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.04]">
                        <Shield className="w-3 h-3 text-emerald-400" />
                        <span className="type-label font-mono text-white/60">SO₂ {city.so2}</span>
                      </div>
                    </div>

                    {/* Corrosion rate */}
                    <div className="flex items-center gap-2 mb-3 px-2.5 py-1.5 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                      <span className="type-label font-mono text-white/40">Annual:</span>
                      <span className="text-xs font-mono font-bold text-white/70">{seasonal.annualRateMmYr.toFixed(4)} mm/yr</span>
                      <span className="type-small font-mono text-white/30">dry {seasonal.dryRateMmYr.toFixed(4)} · monsoon {seasonal.monsoonRateMmYr.toFixed(4)}</span>
                    </div>

                    {/* Data confidence */}
                    <div className="flex items-center justify-between">
                      <DataConfidenceBadge dataSource={city.dataSource} citation={city.citation} compact />
                      <span className="type-small font-mono text-white/30">{city.assets.length} asset types</span>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          ) : (
            <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
              {paginatedCities.map((city, idx) => {
                const seasonal = computeSeasonalRange({ temperature: city.temperature, humidity: city.humidity, chloride: city.chloride, so2: city.so2 });
                const isoColor = getCategoryBadgeColor(seasonal.category);
                const severityColor = city.severityFactor >= 1.30 ? "bg-magenta" : city.severityFactor >= 1.05 ? "bg-accent" : city.severityFactor >= 0.95 ? "bg-blue" : "bg-emerald-500";

                return (
                  <motion.div
                    key={city.name}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.015, duration: 0.2 }}
                    className="group flex items-start gap-4 rounded-xl border border-white/[0.06] p-4 hover:border-accent/20 card-lift"
                  >
                    <span className={`w-2 h-2 rounded-full ${severityColor} shrink-0 mt-1.5`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2 mb-1">
                        <h3 className="type-body-sm font-bold text-primary/90">{city.name}</h3>
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded type-small font-mono font-bold uppercase tracking-wider border ${isoColor}`}>
                          ISO {seasonal.category}
                        </span>
                        <span className="type-label font-mono text-secondary">{seasonal.annualRateMmYr.toFixed(4)} mm/yr</span>
                      </div>
                      <p className="type-body-sm text-primary/55 line-clamp-1">{city.riskClassification} · {city.description}</p>
                      <div className="flex flex-wrap items-center gap-3 mt-1 type-small text-tertiary font-mono">
                        <span className="flex items-center gap-1"><Thermometer className="w-2.5 h-2.5" />{city.temperature}°C</span>
                        <span className="flex items-center gap-1"><Droplets className="w-2.5 h-2.5" />{city.humidity}%</span>
                        <span className="flex items-center gap-1"><Wind className="w-2.5 h-2.5" />Cl⁻ {city.chloride}</span>
                        <DataConfidenceBadge dataSource={city.dataSource} citation={city.citation} compact />
                      </div>
                    </div>
                    <div className="shrink-0">
                      <span className="type-label font-mono text-white/30">#{city.rank}</span>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pagination */}
        {filteredCities.length > ITEMS_PER_PAGE && (
          <div className="flex items-center justify-between pt-2">
            <span className="type-small text-tertiary font-mono">
              Page {page} of {Math.ceil(filteredCities.length / ITEMS_PER_PAGE)} · {filteredCities.length} results
            </span>
            <div className="flex gap-3">
              <CorrosionButton variant="neutral" glow={false} size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</CorrosionButton>
              <CorrosionButton variant="neutral" glow={false} size="sm" disabled={page >= Math.ceil(filteredCities.length / ITEMS_PER_PAGE)} onClick={() => setPage((p) => Math.min(Math.ceil(filteredCities.length / ITEMS_PER_PAGE), p + 1))}>Next</CorrosionButton>
            </div>
          </div>
        )}

        {/* ISO Category Breakdown */}
        <div className="pt-6">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue/10 border border-blue/20">
              <Globe className="w-3.5 h-3.5 text-blue" />
            </div>
            <h3 className="type-h5 !mb-0">ISO Corrosivity Distribution</h3>
          </div>
          <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
            {["CX", "C5", "C4", "C3", "C2", "C1"].map((cat) => {
              const count = CITIES.filter((c) => {
                const seasonal = computeSeasonalRange({ temperature: c.temperature, humidity: c.humidity, chloride: c.chloride, so2: c.so2 });
                return seasonal.category === cat;
              }).length;
              const color = getCategoryBadgeColor(cat);
              const pct = ((count / CITIES.length) * 100).toFixed(0);
              return (
                <div key={cat} className={`rounded-xl border ${color} p-4 text-center`}>
                  <div className="text-2xl font-display font-black">{count}</div>
                  <div className="type-small font-bold uppercase tracking-wider mt-1">ISO {cat}</div>
                  <div className="type-meta mt-0.5">{pct}% of cities</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Stats */}
        <div className="data-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="type-small text-tertiary font-mono">
              <span className="text-accent font-bold">{CITIES.length}</span> cities · 
              <span className="text-blue-300 font-bold"> {CITIES.filter(c => c.dataSource === "PUBLISHED_STUDY").length}</span> published studies ·
              <span className="text-amber-400 font-bold"> {CITIES.filter(c => c.dataSource === "INFERRED").length}</span> inferred
            </span>
            <Link href="/corrosion-atlas" className="type-small text-accent hover:text-accent/80 transition-colors font-medium flex items-center gap-1">
              <Globe className="w-3 h-3" />
              Open Corrosion Atlas
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </LayoutShell>
  );
}
