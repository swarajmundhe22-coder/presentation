import { useState } from "react";
import { motion } from "framer-motion";
import { Layers, CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { MATERIAL_CATEGORIES } from "../../data/modelData";
import { materialLookup, getSusceptibilityLevel, inferMaterialSusceptibility, inferMaterialRole } from "./SimulationHelpers";
import { CorrosionButton } from "../ui";

interface MaterialVerifierProps {
  assetName: string;
  assetMaterials: string[];
  selectedMaterials: string[];
  removedMaterials: string[];
  onToggleMaterial: (name: string) => void;
  onAddMaterial: (name: string) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function MaterialVerifier({
  assetName,
  assetMaterials,
  selectedMaterials,
  removedMaterials,
  onToggleMaterial,
  onAddMaterial,
  onBack,
  onContinue,
}: MaterialVerifierProps) {
  const [showMaterialPicker, setShowMaterialPicker] = useState(false);
  const [materialSearch, setMaterialSearch] = useState("");

  const selectedAssetMaterials = selectedMaterials.length > 0 ? selectedMaterials : assetMaterials;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-illuminated p-6 relative overflow-hidden"
    >
      <div className="absolute -top-20 -right-20 w-40 h-40 bg-blue/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-center gap-3 mb-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue/15 border border-blue/30">
          <Layers className="w-5 h-5 text-blue" />
        </div>
        <div>
          <h3 className="text-xl md:text-2xl font-black !mb-0 tracking-tight">Material Composition</h3>
          <p className="text-base text-tertiary font-mono mt-0.5">{assetName} &middot; {assetMaterials.length} default materials</p>
        </div>
      </div>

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
                ? "Using asset defaults - click to customize"
                : `${removedMaterials.length} removed, ${selectedMaterials.length - assetMaterials.length + removedMaterials.length} added`}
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

      <div className="grid gap-3 md:grid-cols-2 mb-5">
        {assetMaterials.map((matName) => {
          const isRemoved = removedMaterials.includes(matName);
          const entry = materialLookup.get(matName);
          const susceptibility = entry
            ? getSusceptibilityLevel(entry.engineeringProperties.corrosionSusceptibility)
            : inferMaterialSusceptibility(matName);
          const role = inferMaterialRole(matName, assetName);
          const serviceLife = entry ? entry.engineeringProperties.expectedServiceLifeYears : null;
          const borderColor = isRemoved ? "border-white/[0.04]"
            : susceptibility === "Very High" || susceptibility === "High" ? "border-signal/30"
            : susceptibility === "Moderate" ? "border-yellow-500/30"
            : "border-emerald-500/25";
          const leftAccent = isRemoved ? "bg-white/[0.04]"
            : susceptibility === "Very High" || susceptibility === "High" ? "bg-signal"
            : susceptibility === "Moderate" ? "bg-yellow-500"
            : "bg-emerald-400";

          return (
            <motion.div
              key={matName}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: isRemoved ? 0.35 : 1, scale: 1 }}
              transition={{ duration: 0.2 }}
            >
              <button
                onClick={() => onToggleMaterial(matName)}
                className={`w-full text-left relative flex items-start gap-3 p-4 rounded-xl border transition-all overflow-hidden group ${isRemoved ? borderColor : borderColor + " hover:bg-white/[0.04]"}`}
              >
                <div className={`absolute left-0 top-0 bottom-0 w-0.5 ${leftAccent} ${isRemoved ? "opacity-20" : "opacity-70"}`} />
                <div className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${isRemoved ? "border-white/15 bg-transparent" : "border-accent border-2 bg-accent/20 group-hover:bg-accent/30"}`}>
                  {!isRemoved && <CheckCircle2 className="w-3.5 h-3.5 text-accent" strokeWidth={3} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-base font-bold ${isRemoved ? "text-white/30 line-through" : "text-primary/90"}`}>{matName}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider ${
                      susceptibility === "Very High" || susceptibility === "High" ? "bg-signal/15 text-signal border border-signal/20" :
                      susceptibility === "Moderate" ? "bg-yellow-500/15 text-yellow-400 border border-yellow-500/20" :
                      susceptibility === "Low" || susceptibility === "Low-Moderate" ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20" :
                      "bg-white/[0.05] text-white/40 border border-white/10"
                    }`}>{susceptibility}</span>
                    {serviceLife && <span className="text-xs text-white/30 font-mono">{serviceLife}yr design</span>}
                  </div>
                  <p className={`text-sm mt-0.5 ${isRemoved ? "text-white/20" : "text-tertiary"}`}>{role}</p>
                </div>
                <div className={`shrink-0 self-center ${isRemoved ? "opacity-40" : "opacity-0 group-hover:opacity-60"} transition-opacity`}>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    {isRemoved
                      ? <><circle cx="12" cy="12" r="10" /><path d="M12 8v8M8 12h8" /></>
                      : <path d="M18 6L6 18M6 6l12 12" />}
                  </svg>
                </div>
              </button>
            </motion.div>
          );
        })}
      </div>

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
            onClick={(e: React.MouseEvent) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[80vh] bg-[#0c0f1a] border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="p-5 border-b border-white/[0.06]">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-lg font-black tracking-tight">Material Database</h4>
                <button
                  onClick={() => { setShowMaterialPicker(false); setMaterialSearch(""); }}
                  className="w-7 h-7 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-center transition-colors"
                  aria-label="Close material picker"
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
            </div>
            <div className="p-5 overflow-y-auto" style={{ maxHeight: "calc(80vh - 140px)" }}>
              {MATERIAL_CATEGORIES.map(cat => {
                const filtered = cat.materials.filter(m =>
                  !selectedMaterials.includes(m.name) && !removedMaterials.includes(m.name) &&
                  (materialSearch === "" || m.name.toLowerCase().includes(materialSearch.toLowerCase()))
                );
                if (filtered.length === 0) return null;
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
                          onClick={() => { onAddMaterial(m.name); }}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-accent/[0.06] border border-transparent hover:border-accent/20 text-left transition-all group"
                        >
                          <div className="w-5 h-5 rounded border border-dashed border-white/15 flex items-center justify-center group-hover:border-accent/50 group-hover:bg-accent/10 transition-all shrink-0">
                            <svg className="w-3 h-3 text-white/20 group-hover:text-accent transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-semibold text-white/70 group-hover:text-white transition-colors">{m.name}</span>
                            <p className="text-xs text-white/30 mt-0.5 line-clamp-1">{inferMaterialRole(m.name, "")} &middot; {m.engineeringProperties.expectedServiceLifeYears}yr &middot; {m.engineeringProperties.corrosionSusceptibility}</p>
                          </div>
                          {m.engineeringProperties.density && <span className="text-xs text-white/20 font-mono shrink-0">{m.engineeringProperties.density}</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="p-4 border-t border-white/[0.06] flex items-center justify-between">
              <span className="text-sm text-tertiary">{selectedMaterials.length} materials currently selected</span>
              <CorrosionButton variant="pitting" size="sm" glow={false} onClick={() => { setShowMaterialPicker(false); setMaterialSearch(""); }}>Done</CorrosionButton>
            </div>
          </motion.div>
        </motion.div>
      )}

      <div className="flex items-center gap-3">
        <CorrosionButton variant="neutral" size="sm" glow={false} onClick={onBack} icon={<ChevronLeft className="w-4 h-4" />} iconPosition="left">
          Change Asset
        </CorrosionButton>
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-sm text-tertiary font-mono">{selectedAssetMaterials.length} material{selectedAssetMaterials.length !== 1 ? "s" : ""}</span>
          <CorrosionButton variant="cathode" size="md" glow onClick={onContinue} icon={<ChevronRight className="w-4 h-4" />} iconPosition="right">
            Continue
          </CorrosionButton>
        </div>
      </div>
    </motion.div>
  );
}
