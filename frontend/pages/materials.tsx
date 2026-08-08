import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Hexagon, Diamond, Layers, Wind, TreePine,
  BrickWall, CircuitBoard, Sun,
  Search, Check, X,
  List, LayoutGrid, Cpu, Zap
} from "lucide-react";
import { LayoutShell } from "../components/LayoutShell";
import { SkeletonCard, EmptyState } from "../components/ui-states";
import { CorrosionButton } from "../components/ui";
import { MATERIAL_CATEGORIES, getTotalMaterialCount } from "../data/modelData";

const ITEMS_PER_PAGE = 12;

const RADIAL_GRADIENT = "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))]";

const CATEGORY_STYLES: Record<string, { color: string; text: string; gradient: string; chipBg: string; icon: typeof Hexagon | typeof Diamond | typeof Layers | typeof Wind | typeof TreePine | typeof BrickWall | typeof CircuitBoard | typeof Sun; }> = {
  "Cementitious": { color: "border-blue-500/30", text: "text-blue-300", gradient: `${RADIAL_GRADIENT} from-blue-500/12 via-purple-500/4 to-transparent`, chipBg: "bg-blue-500/15", icon: Hexagon },
  "Metallic":     { color: "border-amber-500/30", text: "text-amber-300", gradient: `${RADIAL_GRADIENT} from-amber-500/12 via-orange-500/4 to-transparent`, chipBg: "bg-amber-500/15", icon: Wind },
  "Stone":        { color: "border-emerald-500/30", text: "text-emerald-300", gradient: `${RADIAL_GRADIENT} from-emerald-500/12 via-teal-500/4 to-transparent`, chipBg: "bg-emerald-500/15", icon: Diamond },
  "Polymer":      { color: "border-purple-500/30", text: "text-purple-300", gradient: `${RADIAL_GRADIENT} from-purple-500/12 via-pink-500/4 to-transparent`, chipBg: "bg-purple-500/15", icon: Layers },
  "Timber":       { color: "border-orange-500/30", text: "text-orange-300", gradient: `${RADIAL_GRADIENT} from-orange-500/12 via-amber-500/4 to-transparent`, chipBg: "bg-orange-500/15", icon: TreePine },
  "Masonry":      { color: "border-rose-500/30", text: "text-rose-300", gradient: `${RADIAL_GRADIENT} from-rose-500/12 via-red-500/4 to-transparent`, chipBg: "bg-rose-500/15", icon: BrickWall },
  "Composite":    { color: "border-cyan-500/30", text: "text-cyan-300", gradient: `${RADIAL_GRADIENT} from-cyan-500/12 via-blue-500/4 to-transparent`, chipBg: "bg-cyan-500/15", icon: CircuitBoard },
  "Ceramic":      { color: "border-pink-500/30", text: "text-pink-300", gradient: `${RADIAL_GRADIENT} from-pink-500/12 via-rose-500/4 to-transparent`, chipBg: "bg-pink-500/15", icon: Sun },
};

function getCategoryStyle(category: string) {
  return CATEGORY_STYLES[category] ?? CATEGORY_STYLES["Cementitious"];
}


export default function MaterialsPage() {
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const totalMaterials = getTotalMaterialCount();
  const allMaterials = useMemo(() =>
    MATERIAL_CATEGORIES.flatMap((cat) =>
      cat.materials.map((mat) => ({ ...mat, category: cat.category }))
  ), []);

  const filteredMaterials = useMemo(() => {
    let list = allMaterials;
    if (selectedCategories.length > 0) list = list.filter((mat) => selectedCategories.includes(mat.category));
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((m) =>
        m.name.toLowerCase().includes(q) || m.properties.toLowerCase().includes(q) ||
        m.applications.toLowerCase().includes(q) || m.category.toLowerCase().includes(q));
    }
    return list;
  }, [allMaterials, selectedCategories, searchQuery]);

  const paginatedMaterials = filteredMaterials.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  function toggleCategory(cat: string) {
    setSelectedCategories((prev) => prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]);
    setPage(1);
  }
  function clearFilters() { setSelectedCategories([]); setSearchQuery(""); setPage(1); }

  return (
    <LayoutShell
      title="Materials Registry"
      subtitle={`${totalMaterials} structural materials across ${MATERIAL_CATEGORIES.length} categories — cementitious, metallic, stone, polymer, timber, masonry, composite, and ceramic.`}
    >
      <div className="space-y-6">
        {/* Hero Stats */}
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          className="glass-illuminated p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 border border-accent/20">
                  <Cpu className="w-4 h-4 text-accent" />
                </div>
                <span className="type-meta text-accent/70">Material Database</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-display font-black tracking-tight text-white leading-none">
                {totalMaterials}
                <span className="text-lg md:text-xl font-normal text-white/40 ml-3 align-middle">materials</span>
              </h1>
              <p className="type-small text-tertiary mt-2">
                {filteredMaterials.length} of {totalMaterials} materials visible
                {selectedCategories.length > 0 && ` · ${selectedCategories.length} categories selected`}
              </p>
            </div>
            <div className="flex items-center gap-2 bg-white/[0.03] rounded-xl p-1 border border-white/[0.06]">
              <button onClick={() => setViewMode("grid")}
                className={`p-2 rounded-lg transition-all ${viewMode === "grid" ? "bg-accent/20 text-accent" : "text-white/40 hover:text-white/70"}`}>
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button onClick={() => setViewMode("list")}
                className={`p-2 rounded-lg transition-all ${viewMode === "list" ? "bg-accent/20 text-accent" : "text-white/40 hover:text-white/70"}`}>
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Search & Filters */}
        <motion.div initial={{ opacity: 0, y: -4 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="glass-telemetry p-5">
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input type="text" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                placeholder="Search materials by name, property, or application..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-accent/50 transition-all" />
              {searchQuery && (
                <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {(selectedCategories.length > 0 || searchQuery) && (
              <CorrosionButton variant="neutral" glow={false} size="sm" onClick={clearFilters}>
                <X className="w-3.5 h-3.5" /> Clear Filters
              </CorrosionButton>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {MATERIAL_CATEGORIES.map((cat) => {
              const style = getCategoryStyle(cat.category);
              const Icon = style.icon;
              const isSelected = selectedCategories.includes(cat.category);
              return (
                <button key={cat.category} onClick={() => toggleCategory(cat.category)}
                  className={`group relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border transition-all duration-200 ${
                    isSelected ? `${style.color} ${style.chipBg} ${style.text}` : "border-white/[0.08] bg-white/[0.02] text-white/50 hover:border-white/20 hover:text-white/75"
                  }`}>
                  <Icon className="w-3 h-3" />
                  <span className="type-small font-bold uppercase tracking-[0.04em]">{cat.category}</span>
                  <span className="type-label opacity-50">({cat.count})</span>
                  {isSelected && <Check className="w-2.5 h-2.5 ml-0.5 text-current" />}
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Materials Display */}
        <AnimatePresence mode="wait">
          {paginatedMaterials.length === 0 ? (
            <EmptyState key="empty-state"
              illustration="materials"
              title="No Materials Match"
              description="No materials match your current filters. Try adjusting your search or clearing filters."
              primaryAction={{ label: "Clear Filters", onClick: clearFilters }}
            />
          ) : viewMode === "grid" ? (
            <motion.div key="grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedMaterials.map((mat, idx) => {
                const style = getCategoryStyle(mat.category);
                const Icon = style.icon;
                return (
                  <motion.div key={`${mat.category}-${mat.name}`} layout
                    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.02, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className={`group relative rounded-xl border ${style.color} ${style.gradient} p-5 backdrop-blur-sm hover:brightness-110 card-lift`}>
                    <div className={`absolute top-0 left-0 right-0 h-0.5 rounded-t-xl ${style.chipBg}`} />
                    <div className="flex items-start gap-3 mb-1">
                      <Icon className={`w-5 h-5 ${style.text} shrink-0 mt-0.5`} />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-display font-bold text-white/90 leading-snug">{mat.name}</h3>
                        <p className={`type-small font-bold uppercase tracking-[0.1em] ${style.text} mt-0.5`}>{mat.category}</p>
                      </div>
                    </div>
                    <p className="type-body-sm text-primary/60 mt-2">{mat.properties}</p>

                    {/* Engineering Properties */}
                    {'engineeringProperties' in mat && mat.engineeringProperties && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06] type-small font-mono text-white/40" title="Density">
                          {mat.engineeringProperties.density} kg/m³
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06] type-small font-mono text-white/40" title="Elastic Modulus">
                          E {mat.engineeringProperties.elasticModulusGPa} GPa
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06] type-small font-mono text-white/40" title="Thermal Expansion">
                          α {mat.engineeringProperties.thermalExpansionUmPerMC} µm/m·°C
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06] type-small font-mono text-white/40" title="Service Life">
                          {mat.engineeringProperties.expectedServiceLifeYears > 0 ? `${mat.engineeringProperties.expectedServiceLifeYears} yr` : "Binder"}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06] type-small font-mono text-white/40" title="Corrosion Susceptibility">
                          {mat.engineeringProperties.corrosionSusceptibility.slice(0, 20)}
                        </span>
                      </div>
                    )}

                    <div className="mt-4 pt-4 border-t border-white/[0.06]">
                      <p className="type-body-sm text-primary/45"><span className="text-primary/65 font-semibold">Use: </span>{mat.applications}</p>
                    </div>
                    <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none bg-accent/5" style={{ filter: "blur(28px)", transform: "scale(0.85)" }} />
                  </motion.div>
                );
              })}
            </motion.div>
          ) : (
            <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
              {paginatedMaterials.map((mat, idx) => {
                const style = getCategoryStyle(mat.category);
                const Icon = style.icon;
                return (
                  <motion.div key={`${mat.category}-${mat.name}`}
                    initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.015, duration: 0.2 }}
                    className={`group flex items-start gap-4 rounded-xl border ${style.color} ${style.gradient} p-4 backdrop-blur-sm hover:brightness-110 transition-all duration-200`}>
                    <div className={`p-2 rounded-lg ${style.chipBg} ${style.text} shrink-0`}><Icon className="w-4 h-4" /></div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h3 className="type-body-sm font-bold text-primary/90">{mat.name}</h3>
                        <span className={`type-small font-bold uppercase tracking-[0.08em] ${style.text}`}>{mat.category}</span>
                      </div>
                      <p className="type-body-sm text-primary/55 mt-0.5">{mat.properties}</p>
                      <p className="type-small text-primary/40 mt-1"><span className="text-primary/55 font-semibold">Use: </span>{mat.applications}</p>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pagination */}
        {filteredMaterials.length > ITEMS_PER_PAGE && (
          <div className="flex items-center justify-between pt-2">
            <span className="type-small text-tertiary font-mono">Page {page} of {Math.ceil(filteredMaterials.length / ITEMS_PER_PAGE)} · {filteredMaterials.length} results</span>
            <div className="flex gap-3">
              <CorrosionButton variant="neutral" glow={false} size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</CorrosionButton>
              <CorrosionButton variant="neutral" glow={false} size="sm" disabled={page >= Math.ceil(filteredMaterials.length / ITEMS_PER_PAGE)} onClick={() => setPage((p) => Math.min(Math.ceil(filteredMaterials.length / ITEMS_PER_PAGE), p + 1))}>Next</CorrosionButton>
            </div>
          </div>
        )}

        {/* Category Breakdown */}
        <div className="pt-6">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue/10 border border-blue/20">
              <Zap className="w-3.5 h-3.5 text-blue" />
            </div>
            <h3 className="type-h5 !mb-0">Browse by Category</h3>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {MATERIAL_CATEGORIES.map((cat) => {
              const style = getCategoryStyle(cat.category);
              const Icon = style.icon;
              const isSelected = selectedCategories.includes(cat.category);
              return (
                <motion.button key={cat.category} onClick={() => toggleCategory(cat.category)}
                  whileHover={{ y: -3, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className={`group relative rounded-xl border text-left ${style.color} ${style.gradient} p-5 hover:brightness-110 overflow-hidden ${isSelected ? "ring-2 ring-accent/40" : ""}`}>
                  <div className={`absolute top-0 left-0 right-0 h-0.5 ${style.chipBg}`} />
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`p-2.5 rounded-lg ${style.chipBg} ${style.text}`}><Icon className="w-5 h-5" /></div>
                    <div>
                      <h4 className={`type-h6 font-black uppercase tracking-[0.04em] ${style.text} !mb-0`}>{cat.category}</h4>
                      <p className="type-small text-tertiary font-medium">{cat.count} materials</p>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {cat.materials.slice(0, 4).map((m) => (
                      <p key={m.name} className="type-body-sm text-primary/65 font-medium truncate hover:text-white transition-colors">{m.name}</p>
                    ))}
                    {cat.materials.length > 4 && <p className="type-small text-tertiary font-semibold">+{cat.materials.length - 4} more</p>}
                  </div>
                  {isSelected && (
                    <div className="absolute top-3 right-3 p-1 rounded-full bg-accent/20">
                      <Check className="w-3 h-3 text-accent" />
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Font Legend */}
        <div className="glass-sm rounded-xl border border-white/[0.04] p-4">
          <div className="flex flex-wrap items-center gap-4 type-small text-tertiary">
            <span className="font-sans">Sans · Inter</span>
            <span className="font-display font-bold">Display · Plus Jakarta Sans</span>
            <span className="font-mono">Mono · IBM Plex Mono</span>
          </div>
        </div>
      </div>
    </LayoutShell>
  );
}
