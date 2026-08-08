import { TrendingUp, Info } from 'lucide-react';

interface ClimateData {
  n_exponent: number;
  time_to_stabilization_years: number;
  steady_state_rate_ratio: number;
  confidence_factor: number;
  description: string;
}

interface Props { data: ClimateData; }

export default function ClimateAdaptiveDisplay({ data }: Props) {
  if (!data) return null;
  return (
    <div className="glass-illuminated p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
          <TrendingUp className="w-4 h-4 text-cyan-400" />
        </div>
        <div>
          <h4 className="text-sm font-black tracking-tight">Climate-Adaptive ISO 9224</h4>
          <p className="text-xs text-tertiary font-mono">Long-term degradation modelling</p>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Exponent (n)</p>
          <p className="text-lg font-black text-primary/90">{(data.n_exponent ?? 0).toFixed(3)}</p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Stabilization</p>
          <p className="text-lg font-black text-primary/90">{(data.time_to_stabilization_years ?? 0).toFixed(1)} <span className="text-xs font-normal text-tertiary">yr</span></p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Steady-State Ratio</p>
          <p className="text-lg font-black text-primary/90">{((data.steady_state_rate_ratio ?? 0) * 100).toFixed(0)}%</p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Confidence</p>
          <div className="flex items-center gap-2">
            <p className="text-lg font-black text-primary/90">{((data.confidence_factor ?? 0) * 100).toFixed(0)}%</p>
            <div className="h-1.5 w-12 rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className={`h-full rounded-full ${(data.confidence_factor ?? 0) >= 0.8 ? 'bg-emerald-400' : (data.confidence_factor ?? 0) >= 0.6 ? 'bg-amber-400' : 'bg-magenta'}`}
                style={{ width: `${(data.confidence_factor ?? 0) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>
      {data.description && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-cyan-500/5 border border-cyan-500/15">
          <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
          <p className="text-xs text-white/60 leading-relaxed">{data.description}</p>
        </div>
      )}
    </div>
  );
}
