import { Wind, CheckCircle, AlertTriangle } from 'lucide-react';
import type { ErosionCorrosionData } from '../../utils/api';
interface Props { data: ErosionCorrosionData; }
export default function ErosionCorrosionDisplay({ data }: Props) {
  if (!data) return null;
  return (
    <div className="glass-illuminated p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center">
          <Wind className="w-4 h-4 text-orange-400" />
        </div>
        <div>
          <h4 className="text-sm font-black tracking-tight">Erosion-Corrosion / FAC</h4>
          <p className="text-xs text-tertiary font-mono">EPRI TR-106547</p>
        </div>
        {data.is_within_safe_velocity ? (
          <span className="ml-auto px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold border border-emerald-500/30">SAFE</span>
        ) : (
          <span className="ml-auto px-2 py-0.5 rounded-full bg-magenta/15 text-magenta text-xs font-bold border border-magenta/30">EXCEEDS</span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Mechanical</p>
          <p className="text-lg font-black text-primary/90">{data.mechanical_rate_mm_per_year.toFixed(4)} <span className="text-xs font-normal text-tertiary">mm/yr</span></p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Electrochemical</p>
          <p className="text-lg font-black text-primary/90">{data.electrochemical_rate_mm_per_year.toFixed(4)} <span className="text-xs font-normal text-tertiary">mm/yr</span></p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Combined</p>
          <p className="text-lg font-black text-primary/90">{data.combined_rate_mm_per_year.toFixed(4)} <span className="text-xs font-normal text-tertiary">mm/yr</span></p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-300 border border-orange-500/30 font-mono">{data.flow_regime.toUpperCase()}</span>
        <span className="text-xs text-white/40">Critical velocity: {data.critical_velocity_ms.toFixed(1)} m/s</span>
      </div>
      <p className="text-xs text-white/60 leading-relaxed">{data.description}</p>
    </div>
  );
}
