import { ShieldCheck, CheckCircle, AlertTriangle } from 'lucide-react';
import type { ReliabilityData } from '../../utils/api';

interface Props { data: ReliabilityData; }

export default function ReliabilityDisplay({ data }: Props) {
  if (!data) return null;
  return (
    <div className="glass-illuminated p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-blue/10 border border-blue/20 flex items-center justify-center">
          <ShieldCheck className="w-4 h-4 text-blue" />
        </div>
        <div>
          <h4 className="text-sm font-black tracking-tight">Reliability Assessment</h4>
          <p className="text-xs text-tertiary font-mono">FORM / ISO 2394</p>
        </div>
        {data.meets_target ? (
          <span className="ml-auto px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold border border-emerald-500/30">MEETS</span>
        ) : (
          <span className="ml-auto px-2 py-0.5 rounded-full bg-magenta/15 text-magenta text-xs font-bold border border-magenta/30">BELOW</span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Reliability Index</p>
          <p className="text-lg font-black text-primary/90">{data.reliability_index_beta.toFixed(2)}</p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Probability of Failure</p>
          <p className="text-sm font-black text-primary/90 font-mono">{data.probability_of_failure.toExponential(2)}</p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Target ({data.target_reliability_class})</p>
          <p className="text-lg font-black text-primary/90">{data.target_reliability_index.toFixed(1)}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs px-2 py-0.5 rounded-full bg-blue/15 text-blue border border-blue/30 font-mono">{data.target_reliability_class}</span>
        <span className="text-xs text-white/40">Margin: {data.margin_to_target >= 0 ? '+' : ''}{data.margin_to_target.toFixed(2)}</span>
      </div>
      <p className="text-xs text-white/60 leading-relaxed">{data.description}</p>
      {data.recommendations.length > 0 && (
        <div className="space-y-1">
          {data.recommendations.slice(0, 3).map((r, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-white/50">
              {data.meets_target ? <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" /> : <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />}
              <span>{r}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
