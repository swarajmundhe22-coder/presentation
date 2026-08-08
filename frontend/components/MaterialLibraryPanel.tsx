import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Database, Search, ChevronDown, ChevronUp, Atom, Thermometer, Shield } from "lucide-react";
import { MATERIAL_CATEGORIES, MaterialEntry, fetchBackendMaterials, type MaterialCategory } from "../data/modelData";

type MaterialLibraryPanelProps = {
  onSelect?: (material: MaterialEntry) => void;
  selectedMaterials?: string[];
};

type ExpandedCategory = string | null;

export function MaterialLibraryPanel({ onSelect, selectedMaterials = [] }: MaterialLibraryPanelProps) {
    const [backendMaterials, setBackendMaterials] = useState<MaterialCategory[]>([]);

  useEffect(() => {
    fetchBackendMaterials().then(setBackendMaterials);
  }, []);

const [search, setSearch] = useState("");
  const [expandedCategory, setExpandedCategory] = useState<ExpandedCategory>(null);
  const [filterFamily, setFilterFamily] = useState<string>("all");

  const families = useMemo(() => {
    const set = new Set<string>();
    for (const cat of MATERIAL_CATEGORIES) {
      for (const mat of cat.materials) {
        set.add(cat.category);
      }
    }
    return ["all", ...Array.from(set).sort()];
  }, []);

  const filteredCategories = useMemo(() => {
    return [...MATERIAL_CATEGORIES, ...backendMaterials].map((cat) => ({
      ...cat,
      materials: cat.materials.filter((mat) => {
        const matchesSearch = !search || mat.name.toLowerCase().includes(search.toLowerCase());
        const matchesFamily = filterFamily === "all" || cat.category === filterFamily;
        return matchesSearch && matchesFamily;
      }),
    })).filter((cat) => cat.materials.length > 0);
  }, [search, filterFamily]);

  const totalCount = useMemo(() => {
    return filteredCategories.reduce((sum, cat) => sum + cat.materials.length, 0);
  }, [filteredCategories]);

  function getSusceptibilityColor(susceptibility: string): string {
    const s = susceptibility.toLowerCase();
    if (s.includes("very high") || s.includes("critical")) return "text-red-400";
    if (s.includes("high")) return "text-orange-400";
    if (s.includes("moderate")) return "text-yellow-400";
    if (s.includes("low")) return "text-green-400";
    return "text-slate-400";
  }

  function getSusceptibilityBg(susceptibility: string): string {
    const s = susceptibility.toLowerCase();
    if (s.includes("very high") || s.includes("critical")) return "bg-red-500/15 border-red-500/30";
    if (s.includes("high")) return "bg-orange-500/15 border-orange-500/30";
    if (s.includes("moderate")) return "bg-yellow-500/15 border-yellow-500/30";
    if (s.includes("low")) return "bg-green-500/15 border-green-500/30";
    return "bg-slate-500/15 border-slate-500/30";
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-md rounded-xl border border-purple-500/20 p-4"
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 rounded-lg bg-purple-500/10">
          <Database className="w-4 h-4 text-purple-400" />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white">Material Library</h4>
          <p className="text-xs text-slate-400">{totalCount} engineering alloys</p>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex gap-2 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search materials..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-slate-800/50 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-purple-500/50"
          />
        </div>
        <select
          value={filterFamily}
          onChange={(e) => setFilterFamily(e.target.value)}
          className="px-2 py-2 text-xs bg-slate-800/50 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-purple-500/50"
        >
          {families.map((f) => (
            <option key={f} value={f}>
              {f === "all" ? "All Families" : f.replace("_", " ").toUpperCase()}
            </option>
          ))}
        </select>
      </div>

      {/* Material Categories */}
      <div className="space-y-2 max-h-[400px] overflow-y-auto custom-scrollbar">
        {filteredCategories.map((cat) => (
          <div key={cat.category} className="rounded-lg border border-slate-700/50 overflow-hidden">
            <button
              onClick={() => setExpandedCategory(expandedCategory === cat.category ? null : cat.category)}
              className="w-full flex items-center justify-between p-3 bg-slate-800/30 hover:bg-slate-800/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Atom className="w-3.5 h-3.5 text-purple-400" />
                <span className="text-xs font-semibold text-slate-200">{cat.category}</span>
                <span className="text-xs text-slate-500">({cat.materials.length})</span>
              </div>
              {expandedCategory === cat.category ? (
                <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              )}
            </button>

            <AnimatePresence>
              {expandedCategory === cat.category && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-2 space-y-1">
                    {cat.materials.map((mat) => (
                      <div
                        key={mat.name}
                        onClick={() => onSelect?.(mat)}
                        className={`p-2 rounded-lg border cursor-pointer transition-all hover:bg-slate-700/50 ${
                          selectedMaterials.includes(mat.name)
                            ? "border-purple-500/50 bg-purple-500/10"
                            : "border-slate-700/30"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-white truncate">{mat.name}</span>
                          <span className={`text-xs px-1.5 py-0.5 rounded border ${getSusceptibilityBg(mat.engineeringProperties.corrosionSusceptibility)}`}>
                            <span className={getSusceptibilityColor(mat.engineeringProperties.corrosionSusceptibility)}>
                              {mat.engineeringProperties.corrosionSusceptibility.split(" ")[0]}
                            </span>
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-xs text-slate-400">
                          <div className="flex items-center gap-1">
                            <Thermometer className="w-2.5 h-2.5" />
                            <span>{mat.engineeringProperties.expectedServiceLifeYears}yr</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Shield className="w-2.5 h-2.5" />
                            <span>{cat.category}</span>
                          </div>
                          <div className="text-right text-slate-500">
                            {mat.engineeringProperties.expectedServiceLifeYears}yr
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

      {/* Selected Count */}
      {selectedMaterials.length > 0 && (
        <div className="mt-3 p-2 rounded-lg bg-purple-500/10 border border-purple-500/30">
          <p className="text-xs text-purple-300">
            {selectedMaterials.length} material{selectedMaterials.length !== 1 ? "s" : ""} selected for analysis
          </p>
        </div>
      )}
    </motion.div>
  );
}

export default MaterialLibraryPanel;
