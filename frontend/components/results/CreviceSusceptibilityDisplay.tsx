import { SplitSquareHorizontal, AlertTriangle, CheckCircle } from 'lucide-react';

interface CreviceData {
  susceptibility_score: number;
  severity: string;
  dominant_factor: string;
  description: string;
  recommendations: string[];
}

interface Props { data: CreviceData; }

function severityColor(s: string): string {
  const l = (s || '').toLowerCase();
  if (l === 'critical') return 'bg-magenta/15 text-magenta border-magenta/30';
  if (l === 'high') return 'bg-signal/15 text-signal border-signal/30';
  if (l === 'moderate') return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  if (l === 'low') return 'bg-blue/15 text-blue border-blue/30';
  return 'bg-white/5 text-white/40 border-white/10';
}

export default function CreviceSusceptibilityDisplay({ data }: Props) {
  if (!data) return null;
  return (
    <div className="glass-illuminated p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center">
          <SplitSquareHorizontal className="w-4 h-4 text-orange-400" />
        </div>
        <div>
          <h4 className="text-sm font-black tracking-tight">Crevice Corrosion Susceptibility</h4>
          <p className="text-xs text-tertiary font-mono">ASTM G48 Method B / ISO 12944</p>
        </div>
        <span className={`ml-auto px-2 py-0.5 rounded-full text-xs font-bold border ${severityColor(data.severity)}`}>
          {(data.severity || 'UNKNOWN').toUpperCase()}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Susceptibility Score</p>
          <p className="text-lg font-black text-primary/90">{(data.susceptibility_score ?? 0).toFixed(1)}<span className="text-xs font-normal text-tertiary">/100</span></p>
          <div className="mt-1.5 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                (data.susceptibility_score ?? 0) > 70 ? 'bg-magenta' :
                (data.susceptibility_score ?? 0) > 40 ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min(100, data.susceptibility_score ?? 0)}%` }}
            />
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Dominant Factor</p>
          <p className="text-sm font-bold text-primary/80">{data.dominant_factor || '—'}</p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Gap Width</p>
          <p className="text-sm font-bold text-primary/80">0.1 mm (typical)</p>
        </div>
      </div>
      {data.description && (
        <p className="text-xs text-white/60 leading-relaxed">{data.description}</p>
      )}
      {data.recommendations && data.recommendations.length > 0 && (
        <div className="space-y-1">
          {data.recommendations.slice(0, 3).map((r, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-white/50">
              {(data.susceptibility_score ?? 0) > 50 ? (
                <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <span>{r}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
