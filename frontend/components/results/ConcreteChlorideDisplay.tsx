import { Droplets, CheckCircle, AlertTriangle } from 'lucide-react';
import type { ConcreteChlorideData } from '../../utils/api';
interface Props { data: ConcreteChlorideData; }
export default function ConcreteChlorideDisplay({ data }: Props) {
  if (!data) return null;
  return (
    <div className="glass-illuminated p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
          <Droplets className="w-4 h-4 text-cyan-400" />
        </div>
        <div>
          <h4 className="text-sm font-black tracking-tight">Concrete Chloride Ingress</h4>
          <p className="text-xs text-tertiary font-mono">Fick's Second Law / fib Model Code 2010</p>
        </div>
        {data.passes_design_life ? (
          <span className="ml-auto px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold border border-emerald-500/30">PASSES</span>
        ) : (
          <span className="ml-auto px-2 py-0.5 rounded-full bg-magenta/15 text-magenta text-xs font-bold border border-magenta/30">FAILS</span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Time to Initiation</p>
          <p className="text-lg font-black text-primary/90">{data.time_to_initiation_years.toFixed(0)} <span className="text-xs font-normal text-tertiary">years</span></p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Cover Depth</p>
          <p className="text-lg font-black text-primary/90">{data.cover_depth_mm.toFixed(0)} <span className="text-xs font-normal text-tertiary">mm</span></p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Cl- at Rebar</p>
          <p className="text-lg font-black text-primary/90">{data.chloride_at_depth_pct.toFixed(3)} <span className="text-xs font-normal text-tertiary">%</span></p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Diffusivity</p>
          <p className="text-sm font-bold text-primary/80 font-mono">{data.chloride_diffusivity_m2_per_s.toExponential(2)} m²/s</p>
        </div>
      </div>
      <p className="text-xs text-white/60 leading-relaxed">{data.description}</p>
    </div>
  );
}
