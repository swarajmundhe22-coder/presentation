import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, MapPin, Thermometer, Droplets, Wind, ChevronRight, Shield, ArrowUp, ArrowDown, Info } from 'lucide-react';
import { CITIES, getAssetsByCity, getRiskColor, getRiskBadgeColor } from '../../../../data/modelData';

const CityCard = ({ city, index, isSelected, onSelect }: {
  city: typeof CITIES[0];
  index: number;
  isSelected: boolean;
  onSelect: () => void;
}) => {
  const assets = getAssetsByCity(city.name);
  const severityColor = getRiskColor(city.severityFactor);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      onClick={onSelect}
      className={`group relative overflow-hidden rounded-2xl border cursor-pointer transition-all duration-500 ${
        isSelected
          ? 'border-accent bg-accent/5 shadow-[0_0_30px_rgba(201,255,87,0.15)]'
          : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
      }`}
    >
      <div className="p-5 md:p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl border border-white/10 bg-white/5 flex items-center justify-center">
                <MapPin className="w-5 h-5" style={{ color: severityColor }} />
              </div>
              <div 
                className="absolute -top-1 -right-1 w-3 h-3 rounded-full border border-black"
                style={{ backgroundColor: severityColor }}
              />
            </div>
            <div>
              <h3 className="text-lg md:text-xl font-display font-bold text-white tracking-tight">{city.name}</h3>
              <p className="type-small font-mono uppercase tracking-widest text-white/40">Rank #{city.rank}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl md:text-3xl font-display font-black" style={{ color: severityColor }}>
              {city.severityFactor.toFixed(2)}x
            </div>
            <p className="type-small font-mono uppercase tracking-widest text-white/30">Severity</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-3">
          <span className={`type-label px-3 py-1 rounded-full border font-mono uppercase tracking-wider ${getRiskBadgeColor(city.riskClassification)}`}>
            {city.riskClassification}
          </span>
        </div>

        <p className="text-xs text-white/50 leading-relaxed mb-4 line-clamp-2">{city.description}</p>

        <div className="flex items-center gap-4 type-small font-mono text-white/40">
          <div className="flex items-center gap-1.5">
            <Thermometer className="w-3 h-3 text-orange-400/60" />
            <span>{city.temperature}°C</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Droplets className="w-3 h-3 text-blue-400/60" />
            <span>{city.humidity}% RH</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Wind className="w-3 h-3 text-teal-400/60" />
            <span>{city.chloride}g/L Cl⁻</span>
          </div>
        </div>

        <AnimatePresence>
          {isSelected && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-4 pt-4 border-t border-white/10 overflow-hidden"
            >
              <p className="type-label font-mono uppercase tracking-widest text-accent mb-3">City Assets ({assets.length})</p>
              <div className="grid grid-cols-2 gap-1.5">
                {assets.map((asset) => (
                  <div key={asset.id} className="px-3 py-2 rounded-lg bg-white/[0.03] border border-white/5 type-label text-white/60 font-medium">
                    {asset.name.replace(`${city.name} `, '')}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </motion.div>
  );
};

export default function RegionalIntelligence() {
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');

  const sortedCities = [...CITIES].sort((a, b) => a.rank - b.rank);
  const filteredCities = filter === 'all' ? sortedCities : sortedCities.filter(c => {
    const cls = c.riskClassification.toLowerCase();
    if (filter === 'critical') return cls.includes('highest');
    if (filter === 'high') return cls.includes('high') && !cls.includes('moderate');
    if (filter === 'moderate') return cls.includes('moderate') && !cls.includes('low');
    if (filter === 'low') return cls.includes('low') || cls.includes('lowest');
    return true;
  });

  return (
    <div className="relative w-full min-h-dvh bg-bg overflow-y-auto custom-scrollbar">
      {/* Header */}
      <div className="sticky top-0 z-20 p-4 md:p-6 pb-2 bg-gradient-to-b from-bg via-bg/95 to-transparent">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <Globe className="w-5 h-5 text-accent" />
            <div>
              <h2 className="text-xl md:text-2xl font-display font-black uppercase tracking-tighter text-white">Regional Intelligence</h2>
              <p className="type-small font-mono uppercase tracking-[0.3em] text-white/40">{CITIES.length} Calibrated Cities · ISO 9223 Standard</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-4">
            {[
              { key: 'all', label: 'All Cities', count: CITIES.length },
              { key: 'critical', label: 'Critical', count: sortedCities.filter(c => c.riskClassification.toLowerCase().includes('highest')).length },
              { key: 'high', label: 'High Risk', count: sortedCities.filter(c => c.riskClassification.toLowerCase().includes('high') && !c.riskClassification.toLowerCase().includes('moderate')).length },
              { key: 'moderate', label: 'Moderate', count: sortedCities.filter(c => c.riskClassification.toLowerCase().includes('moderate')).length },
              { key: 'low', label: 'Low Risk', count: sortedCities.filter(c => c.riskClassification.toLowerCase().includes('low') || c.riskClassification.toLowerCase().includes('lowest')).length },
            ].map((f) => (
              <button
                key={f.key}
                onClick={() => { setFilter(f.key); setSelectedCity(null); }}
                className={`px-4 py-2 rounded-full type-small font-mono uppercase tracking-wider border transition-all ${
                  filter === f.key
                    ? 'bg-accent text-bg border-accent font-bold'
                    : 'bg-white/[0.03] text-white/50 border-white/10 hover:border-white/30 hover:text-white/80'
                }`}
              >
                {f.label} <span className="opacity-50">({f.count})</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* City Grid */}
      <div className="max-w-7xl mx-auto p-4 md:p-6 pt-2">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCities.map((city, i) => (
            <CityCard
              key={city.name}
              city={city}
              index={i}
              isSelected={selectedCity === city.name}
              onSelect={() => setSelectedCity(selectedCity === city.name ? null : city.name)}
            />
          ))}
        </div>
      </div>

      {/* Summary Bar */}
      <div className="sticky bottom-0 p-4 bg-gradient-to-t from-bg via-bg/95 to-transparent">
        <div className="max-w-7xl mx-auto">
          <div className="glass p-4 rounded-xl border border-white/10 flex flex-wrap items-center justify-between gap-4 type-small font-mono">
            <div className="flex items-center gap-2 text-white/40">
              <Shield className="w-3 h-3 text-accent" />
              <span>Severity Range: <span className="text-white font-bold">{CITIES[CITIES.length-1].severityFactor}x</span> → <span className="text-red-400 font-bold">{CITIES[0].severityFactor}x</span></span>
            </div>
            <div className="flex items-center gap-4 text-white/40">
              <span>Most Aggressive: <span className="text-red-400 font-bold">{CITIES[0].name}</span></span>
              <span className="hidden md:inline">Least Aggressive: <span className="text-green-400 font-bold">{CITIES[CITIES.length-1].name}</span></span>
            </div>
            <div className="w-full md:w-auto text-white/30">
              <span>{(CITIES.length * 5 + 37)} asset profiles · deterministic engine</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
