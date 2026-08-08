import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Database, Search, Layers, ChevronRight, Box, FlaskConical, Shield, Info,
  Hammer, Cog, Mountain, TestTubes, Trees, BrickWall, Beaker, Diamond
} from 'lucide-react';
import { MATERIAL_CATEGORIES, findMaterial } from '../../../../data/modelData';

const CategoryIcon = ({ category }: { category: string }) => {
  const iconMap: Record<string, React.ReactNode> = {
    'Cementitious': <Hammer className="w-4 h-4 text-gray-400" />,
    'Metallic': <Cog className="w-4 h-4 text-blue-400" />,
    'Stone': <Mountain className="w-4 h-4 text-amber-400" />,
    'Polymer': <TestTubes className="w-4 h-4 text-purple-400" />,
    'Timber': <Trees className="w-4 h-4 text-emerald-400" />,
    'Masonry': <BrickWall className="w-4 h-4 text-red-400" />,
    'Composite': <Beaker className="w-4 h-4 text-cyan-400" />,
    'Ceramic': <Diamond className="w-4 h-4 text-pink-400" />,
  };
  return <span className="flex items-center justify-center w-5 h-5">{iconMap[category] || <Box className="w-4 h-4 text-gray-400" />}</span>;
};

const MaterialCard = ({ material, index }: { material: typeof MATERIAL_CATEGORIES[0]['materials'][0]; index: number }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.02, duration: 0.3 }}
      className="group relative p-3 md:p-4 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-accent/30 transition-all duration-300"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-display font-bold text-white truncate">{material.name}</h4>
          <p className="type-small font-mono text-white/40 mt-0.5 leading-relaxed">{material.properties}</p>
        </div>
        <span className="shrink-0 px-2 py-1 rounded-full bg-white/5 border border-white/10 type-small font-mono text-white/30 uppercase tracking-wider">
          {material.applications.split(',')[0].trim()}
        </span>
      </div>
      <div className="mt-2 pt-2 border-t border-white/5">
        <p className="type-label font-mono text-white/30 leading-relaxed">{material.applications}</p>
      </div>
    </motion.div>
  );
};

export default function MaterialExplorer() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim() && !selectedCategory) return MATERIAL_CATEGORIES;

    const query = searchQuery.toLowerCase().trim();
    return MATERIAL_CATEGORIES
      .map(cat => ({
        ...cat,
        materials: cat.materials.filter(m => 
          (!query || m.name.toLowerCase().includes(query) || m.properties.toLowerCase().includes(query) || m.applications.toLowerCase().includes(query)) &&
          (!selectedCategory || cat.category === selectedCategory)
        )
      }))
      .filter(cat => cat.materials.length > 0);
  }, [searchQuery, selectedCategory]);

  const totalMaterials = MATERIAL_CATEGORIES.reduce((s, c) => s + c.materials.length, 0);

  return (
    <div className="relative w-full min-h-dvh bg-bg overflow-y-auto custom-scrollbar">
      {/* Header */}
      <div className="sticky top-0 z-20 p-4 md:p-6 pb-2 bg-gradient-to-b from-bg via-bg/95 to-transparent">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-3">
            <Database className="w-5 h-5 text-accent" />
            <div>
              <h2 className="text-xl md:text-2xl font-display font-black uppercase tracking-tighter text-white">Material Intelligence</h2>
              <p className="type-small font-mono uppercase tracking-[0.3em] text-white/40">{totalMaterials} Materials · {MATERIAL_CATEGORIES.length} Engineering Categories</p>
            </div>
          </div>

          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search materials by name, property, or application..."
              className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-accent/50 transition-all font-mono"
            />
          </div>

          {/* Category Filters */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {MATERIAL_CATEGORIES.map((cat) => (
              <button
                key={cat.category}
                onClick={() => setSelectedCategory(selectedCategory === cat.category ? null : cat.category)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full type-label font-mono uppercase tracking-wider border transition-all whitespace-nowrap shrink-0 ${
                  selectedCategory === cat.category
                    ? 'bg-accent text-bg border-accent font-bold'
                    : 'bg-white/[0.03] text-white/50 border-white/10 hover:border-white/30'
                }`}
              >
                <CategoryIcon category={cat.category} />
                {cat.category} <span className="opacity-50">({cat.materials.length})</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Material Grid */}
      <div className="max-w-7xl mx-auto p-4 md:p-6 pt-2">
        {filteredCategories.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-white/30">
            <Search className="w-12 h-12 mb-4 opacity-30" />
            <p className="text-sm font-mono">No materials match your search</p>
            <button
              onClick={() => { setSearchQuery(''); setSelectedCategory(null); }}
              className="mt-4 px-6 py-2 rounded-full border border-white/10 type-small font-mono text-white/50 hover:border-accent/50 hover:text-accent transition-all"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredCategories.map((category, ci) => (
              <motion.div
                key={category.category}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: ci * 0.1, duration: 0.4 }}
                className="rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden"
              >
                <button
                  onClick={() => setExpandedCategory(expandedCategory === category.category ? null : category.category)}
                  className="w-full flex items-center justify-between p-4 md:p-5 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <CategoryIcon category={category.category} />
                    <div className="text-left">
                      <h3 className="text-sm md:text-base font-display font-bold text-white">{category.category}</h3>
                      <p className="type-label font-mono text-white/30">{category.count} materials</p>
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 text-white/30 transition-transform duration-300 ${expandedCategory === category.category ? 'rotate-90' : ''}`} />
                </button>

                <AnimatePresence>
                  {(expandedCategory === category.category || searchQuery.length > 0) && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="px-4 md:px-5 pb-4 md:pb-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                        {category.materials.map((material, mi) => (
                          <MaterialCard key={material.name} material={material} index={mi} />
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Stats Bar */}
      <div className="sticky bottom-0 p-4 bg-gradient-to-t from-bg via-bg/95 to-transparent">
        <div className="max-w-7xl mx-auto">
          <div className="glass p-4 rounded-xl border border-white/10 flex flex-wrap items-center justify-between gap-3 type-small font-mono">
            <div className="flex items-center gap-2 text-white/40">
              <Database className="w-3 h-3 text-accent" />
              <span>{totalMaterials} materials · {MATERIAL_CATEGORIES.length} categories</span>
            </div>
            <div className="flex items-center gap-2 text-white/40">
              <Layers className="w-3 h-3 text-blue-400" />
              <span>{MATERIAL_CATEGORIES.reduce((s, c) => s + c.materials.length, 0)} materials · {MATERIAL_CATEGORIES.length} categories</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
