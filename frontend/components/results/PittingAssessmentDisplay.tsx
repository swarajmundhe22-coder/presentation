import { Target, AlertTriangle, CheckCircle } from 'lucide-react';

interface PittingData {
  pitting_factor: number;
  max_pit_depth_mm: number;
  pit_density_per_m2: number;
  probability_exceedance_1mm: number;
  probability_exceedance_3mm: number;
  pitting_severity: string;
  description: string;
}

interface Props { data: PittingData; }

function severityColor(s: string): string {
  const l = (s || '').toLowerCase();
  if (l === 'critical') return 'bg-magenta/15 text-magenta border-magenta/30';
  if (l === 'high') return 'bg-signal/15 text-signal border-signal/30';
  if (l === 'moderate') return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  if (l === 'low') return 'bg-blue/15 text-blue border-blue/30';
  return 'bg-white/5 text-white/40 border-white/10';
}

export default function PittingAssessmentDisplay({ data }: Props) {
  if (!data) return null;
  return (
    <div className="glass-illuminated p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
          <Target className="w-4 h-4 text-rose-400" />
        </div>
        <div>
          <h4 className="text-sm font-black tracking-tight">Pitting Corrosion Assessment</h4>
          <p className="text-xs text-tertiary font-mono">ASTM G48 / ISO 11463</p>
        </div>
        <span className={`ml-auto px-2 py-0.5 rounded-full text-xs font-bold border ${severityColor(data.pitting_severity)}`}>
          {(data.pitting_severity || 'UNKNOWN').toUpperCase()}
        </span>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Pitting Factor</p>
          <p className="text-lg font-black text-primary/90">{(data.pitting_factor ?? 0).toFixed(2)}</p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Max Pit Depth</p>
          <p className="text-lg font-black text-primary/90">{(data.max_pit_depth_mm ?? 0).toFixed(3)} <span className="text-xs font-normal text-tertiary">mm</span></p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Pit Density</p>
          <p className="text-lg font-black text-primary/90">{(data.pit_density_per_m2 ?? 0).toFixed(0)} <span className="text-xs font-normal text-tertiary">/m²</span></p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">P(&gt;1mm)</p>
          <p className="text-lg font-black text-primary/90">{((data.probability_exceedance_1mm ?? 0) * 100).toFixed(1)}%</p>
        </div>
      </div>
      {(data.probability_exceedance_3mm ?? 0) > 0 && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-500/5 border border-amber-500/15">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-xs text-white/60">
            Probability of pit depth exceeding 3mm: <strong className="text-amber-400">{((data.probability_exceedance_3mm ?? 0) * 100).toFixed(1)}%</strong>
          </span>
        </div>
      )}
      {data.description && (
        <p className="text-xs text-white/60 leading-relaxed">{data.description}</p>
      )}
    </div>
  );
}
