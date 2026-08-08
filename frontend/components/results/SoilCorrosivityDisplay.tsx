import { Layers, AlertTriangle, CheckCircle } from 'lucide-react';
import type { SoilCorrosivityData } from '../../utils/api';

interface Props { data: SoilCorrosivityData; }

function categoryColor(cat: string): string {
  const c = cat.toUpperCase();
  if (c === 'E') return 'bg-magenta/15 text-magenta border-magenta/30';
  if (c === 'D') return 'bg-signal/15 text-signal border-signal/30';
  if (c === 'C') return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  if (c === 'B') return 'bg-blue/15 text-blue border-blue/30';
  return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
}

export default function SoilCorrosivityDisplay({ data }: Props) {
  if (!data) return null;
  return (
    <div className="glass-illuminated p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
          <Layers className="w-4 h-4 text-amber-400" />
        </div>
        <div>
          <h4 className="text-sm font-black tracking-tight">Soil Corrosivity</h4>
          <p className="text-xs text-tertiary font-mono">NACE SP0169</p>
        </div>
        <span className={`ml-auto px-2.5 py-1 rounded-full text-sm font-black border ${categoryColor(data.category)}`}>
          {data.category.toUpperCase()}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Score</p>
          <p className="text-lg font-black text-primary/90">{data.score.toFixed(0)}</p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Est. Rate</p>
          <p className="text-lg font-black text-primary/90">{data.estimated_corrosion_rate_mm_per_year.toFixed(4)}</p>
          <p className="text-xs text-tertiary">mm/yr</p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Dominant</p>
          <p className="text-sm font-bold text-primary/80">{data.dominant_factor}</p>
        </div>
      </div>
      <p className="text-xs text-white/60 leading-relaxed">{data.description}</p>
      {data.mitigation_measures.length > 0 && (
        <div className="space-y-1">
          {data.mitigation_measures.map((m, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-white/50">
              <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
              <span>{m}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
