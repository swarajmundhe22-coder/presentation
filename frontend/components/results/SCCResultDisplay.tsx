import { ShieldAlert, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import type { SCCScreeningReportData } from '../../utils/api';

interface Props { data: SCCScreeningReportData; }

function severityColor(s: string): string {
  const l = s.toLowerCase();
  if (l === 'critical') return 'bg-magenta/15 text-magenta border-magenta/30';
  if (l === 'high') return 'bg-signal/15 text-signal border-signal/30';
  if (l === 'moderate') return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  if (l === 'low') return 'bg-blue/15 text-blue border-blue/30';
  return 'bg-white/5 text-white/40 border-white/10';
}

export default function SCCResultDisplay({ data }: Props) {
  if (!data || !data.results || data.results.length === 0) return null;
  return (
    <div className="glass-illuminated p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center">
          <ShieldAlert className="w-4 h-4 text-violet-400" />
        </div>
        <div>
          <h4 className="text-sm font-black tracking-tight">SCC/HIC Screening</h4>
          <p className="text-xs text-tertiary font-mono">NACE MR0175 / ISO 15156</p>
        </div>
        {data.has_critical_warnings && (
          <span className="ml-auto px-2 py-0.5 rounded-full bg-magenta/15 text-magenta text-xs font-bold border border-magenta/30">CRITICAL</span>
        )}
      </div>
      {data.warnings.length > 0 && (
        <div className="space-y-1.5">
          {data.warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2 p-2.5 rounded-lg bg-magenta/5 border border-magenta/15">
              <AlertTriangle className="w-3.5 h-3.5 text-magenta shrink-0 mt-0.5" />
              <p className="text-xs text-white/70 leading-relaxed">{w}</p>
            </div>
          ))}
        </div>
      )}
      <div className="space-y-2">
        {data.results.map((r, i) => (
          <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
            <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${severityColor(r.severity)}`}>{r.severity.toUpperCase()}</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-primary/80">{r.mechanism.replace(/_/g, ' ').toUpperCase()}</p>
              <p className="text-xs text-tertiary mt-0.5 line-clamp-1">{r.description}</p>
            </div>
            {r.requires_detailed_assessment && <Info className="w-3 h-3 text-amber-400 shrink-0" />}
          </div>
        ))}
      </div>
      {data.applicable_mechanisms.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {data.applicable_mechanisms.map(m => (
            <span key={m} className="text-xs px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/20 font-mono">
              {m.replace(/_/g, ' ')}
            </span>
          ))}
        </div>
      )}
      {data.recommendations.length > 0 && (
        <div className="space-y-1">
          {data.recommendations.slice(0, 3).map((r, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-white/50">
              <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
              <span>{r}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
