import { Zap, CheckCircle, AlertTriangle } from 'lucide-react';
import type { CPDesignData } from '../../utils/api';
interface Props { data: CPDesignData; }
export default function CPDesignDisplay({ data }: Props) {
  if (!data) return null;
  return (
    <div className="glass-illuminated p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
          <Zap className="w-4 h-4 text-emerald-400" />
        </div>
        <div>
          <h4 className="text-sm font-black tracking-tight">Cathodic Protection Design</h4>
          <p className="text-xs text-tertiary font-mono">DNV-RP-B401</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Anodes</p>
          <p className="text-lg font-black text-primary/90">{data.number_of_anodes}</p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Total Mass</p>
          <p className="text-lg font-black text-primary/90">{data.total_anode_mass_kg.toFixed(1)} <span className="text-xs font-normal text-tertiary">kg</span></p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Anode Life</p>
          <p className="text-lg font-black text-primary/90">{data.anode_life_years.toFixed(1)} <span className="text-xs font-normal text-tertiary">yr</span></p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">{data.anode_type.toUpperCase()}</span>
        <span className="text-xs text-white/40">Current: {data.current_output_per_anode_a.toFixed(3)} A/anode</span>
      </div>
      <p className="text-xs text-white/60 leading-relaxed">{data.description}</p>
    </div>
  );
}
