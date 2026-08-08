import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Building2, MapPin } from "lucide-react";
import { CITIES } from "../../data/modelData";

export interface AssetCard {
  id: string;
  name: string;
  description: string;
  category: string;
  city?: string;
  materials: string[];
}

interface AssetSelectorProps {
  assets: AssetCard[];
  onSelect: (asset: AssetCard) => void;
}

export function AssetSelector({ assets, onSelect }: AssetSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");
  
  const filteredAssets = useMemo(() => {
    if (!searchQuery) return assets;
    const q = searchQuery.toLowerCase();
    return assets.filter(a =>
      a.name.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q) ||
      (a.city && a.city.toLowerCase().includes(q)) ||
      a.materials.some(m => m.toLowerCase().includes(q))
    );
  }, [searchQuery, assets]);

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-illuminated p-6">
      <div className="flex items-center gap-2.5 mb-6">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 border border-accent/20">
          <Building2 className="w-4 h-4 text-accent" />
        </div>
        <div>
          <h3 className="text-xl md:text-2xl font-black !mb-0 tracking-tight">Select Infrastructure Asset</h3>
          <p className="text-base text-tertiary font-mono mt-0.5">Choose an asset to begin corrosion assessment</p>
        </div>
      </div>

      <div className="mb-5">
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search assets by name, city, or material..."
          className="w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.08] text-sm text-white/85 focus:outline-none focus:border-accent/50 transition-all placeholder-white/20"
          aria-label="Search assets"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 max-h-[480px] overflow-y-auto pr-2" role="list" aria-label="Asset selection grid">
        {filteredAssets.slice(0, 30).map((asset) => {
          const assetCityName = asset.city;
          const cityData = assetCityName ? CITIES.find(c => c.name.toLowerCase() === assetCityName.toLowerCase()) : null;
          return (
            <button
              key={asset.id}
              onClick={() => onSelect(asset)}
              className="group text-left p-4 rounded-xl bg-white/[0.02] border border-white/[0.04] hover:border-accent/20 hover:bg-accent/[0.03] transition-all"
              aria-label={`Select ${asset.name}`}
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
        })}
        {filteredAssets.length === 0 && (
          <div className="col-span-full py-12 text-center">
            <Building2 className="w-8 h-8 text-white/10 mx-auto mb-3" />
            <p className="text-sm text-secondary">No assets match your search</p>
          </div>
        )}
      </div>
      <p className="mt-4 text-xs text-white/20 font-mono">Showing {Math.min(filteredAssets.length, 30)} of {assets.length} asset profiles</p>
    </motion.div>
  );
}
