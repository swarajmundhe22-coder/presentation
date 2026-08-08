import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Building2, Globe, MapPin, ChevronRight, Search, Layers, Shield, HardHat } from 'lucide-react';
import { ASSET_PROFILES, getGlobalAssets, getAssetsByCity, CITIES } from '../../../../data/modelData';

const AssetCard = ({ asset, index }: { asset: typeof ASSET_PROFILES[0]; index: number }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.015, duration: 0.3 }}
      className="group relative p-4 md:p-5 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-accent/25 transition-all duration-300"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="text-sm font-display font-bold text-white truncate">{asset.name}</h4>
            {asset.city && (
              <span className="shrink-0 px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 type-small font-mono text-blue-300 uppercase tracking-wider">
                {asset.city}
              </span>
            )}
          </div>
          <p className="type-small font-mono text-white/40 leading-relaxed">{asset.description}</p>
        </div>
        <span className={`shrink-0 px-2 py-1 rounded-full type-small font-mono uppercase tracking-wider border ${
          asset.category === 'Global'
            ? 'bg-accent/10 border-accent/20 text-accent'
            : 'bg-purple-500/10 border-purple-500/20 text-purple-300'
        }`}>
          {asset.category === 'Global' ? 'Global' : 'Local'}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {asset.materials.slice(0, 4).map((mat) => (
          <span key={mat} className="px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/5 type-small font-mono text-white/35">
            {mat}
          </span>
        ))}
        {asset.materials.length > 4 && (
          <span className="px-2 py-0.5 type-small font-mono text-white/25">+{asset.materials.length - 4}</span>
        )}
      </div>
    </motion.div>
  );
};

export default function AssetLibrary() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'Global' | 'City-Specific'>('all');
  const [selectedCity, setSelectedCity] = useState<string | null>(null);

  const filteredAssets = useMemo(() => {
    let assets = ASSET_PROFILES;

    if (filterType !== 'all') {
      assets = assets.filter(a => a.category === filterType);
    }

    if (selectedCity) {
      assets = assets.filter(a => a.city === selectedCity);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      assets = assets.filter(a =>
        a.name.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.materials.some(m => m.toLowerCase().includes(q))
      );
    }

    return assets;
  }, [searchQuery, filterType, selectedCity]);

  const globalCount = getGlobalAssets().length;
  const citySpecificCount = ASSET_PROFILES.length - globalCount;

  return (
    <div className="relative w-full min-h-dvh bg-bg overflow-y-auto custom-scrollbar">
      {/* Header */}
      <div className="sticky top-0 z-20 p-4 md:p-6 pb-2 bg-gradient-to-b from-bg via-bg/95 to-transparent">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-3">
            <Building2 className="w-5 h-5 text-accent" />
            <div>
              <h2 className="text-xl md:text-2xl font-display font-black uppercase tracking-tighter text-white">Asset Library</h2>
              <p className="type-small font-mono uppercase tracking-[0.3em] text-white/40">{ASSET_PROFILES.length} Infrastructure Profiles · {globalCount} Global · {citySpecificCount} City-Specific</p>
            </div>
          </div>

          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search assets by name, city, or material composition..."
              className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-accent/50 transition-all font-mono"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'all' as const, label: 'All Assets', count: ASSET_PROFILES.length, icon: Layers },
              { key: 'Global' as const, label: 'Global', count: globalCount, icon: Globe },
              { key: 'City-Specific' as const, label: 'City-Specific', count: citySpecificCount, icon: MapPin },
            ].map((f) => (
              <button
                key={f.key}
                onClick={() => { setFilterType(f.key); setSelectedCity(null); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-full type-label font-mono uppercase tracking-wider border transition-all ${
                  filterType === f.key
                    ? 'bg-accent text-bg border-accent font-bold'
                    : 'bg-white/[0.03] text-white/50 border-white/10 hover:border-white/30'
                }`}
              >
                <f.icon className="w-3 h-3" />
                {f.label} <span className="opacity-50">({f.count})</span>
              </button>
            ))}

            {/* City filter dropdown */}
            {filterType !== 'Global' && (
              <div className="flex gap-1">
                {CITIES.map(city => (
                  <button
                    key={city.name}
                    onClick={() => setSelectedCity(selectedCity === city.name ? null : city.name)}
                    className={`px-3 py-2 rounded-full type-small font-mono uppercase tracking-wider border transition-all ${
                      selectedCity === city.name
                        ? 'bg-purple-500/20 text-purple-300 border-purple-500/40 font-bold'
                        : 'bg-white/[0.02] text-white/30 border-white/5 hover:border-white/20'
                    }`}
                  >
                    {city.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Asset Grid */}
      <div className="max-w-7xl mx-auto p-4 md:p-6 pt-2">
        {filteredAssets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-white/30">
            <Building2 className="w-12 h-12 mb-4 opacity-30" />
            <p className="text-sm font-mono">No assets match your filters</p>
            <button
              onClick={() => { setSearchQuery(''); setFilterType('all'); setSelectedCity(null); }}
              className="mt-4 px-6 py-2 rounded-full border border-white/10 type-small font-mono text-white/50 hover:border-accent/50 hover:text-accent transition-all"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredAssets.map((asset, i) => (
              <AssetCard key={asset.id} asset={asset} index={i} />
            ))}
          </div>
        )}
      </div>

      {/* Stats Bar */}
      <div className="sticky bottom-0 p-4 bg-gradient-to-t from-bg via-bg/95 to-transparent">
        <div className="max-w-7xl mx-auto">
          <div className="glass p-4 rounded-xl border border-white/10 flex flex-wrap items-center justify-between gap-3 type-small font-mono">
            <div className="flex items-center gap-2 text-white/40">
              <HardHat className="w-3 h-3 text-accent" />
              <span>{filteredAssets.length} of {ASSET_PROFILES.length} assets shown</span>
            </div>
            <div className="flex items-center gap-2 text-white/40">
              <MapPin className="w-3 h-3 text-blue-400" />
              <span>{CITIES.length} cities · {citySpecificCount} local profiles</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
