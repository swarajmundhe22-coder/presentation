import { FlaskConical, AlertTriangle, CheckCircle } from 'lucide-react';
import type { CO2H2SCorrosionData } from '../../utils/api';

interface Props { data: CO2H2SCorrosionData; }

export default function CO2H2SDisplay({ data }: Props) {
  if (!data || data.regime === 'none') return null;
  return (
    <div className="glass-illuminated p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
          <FlaskConical className="w-4 h-4 text-rose-400" />
        </div>
        <div>
          <h4 className="text-sm font-black tracking-tight">CO&#8322;/H&#8322;S Corrosion</h4>
          <p className="text-xs text-tertiary font-mono">de Waard-Milliams / Norsok M-506</p>
        </div>
        {data.requires_sour_service_alloy && (
          <span className="ml-auto px-2 py-0.5 rounded-full bg-magenta/15 text-magenta text-xs font-bold border border-magenta/30">SOUR SERVICE</span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">CO&#8322; Rate</p>
          <p className="text-lg font-black text-primary/90">{data.co2_corrosion_rate_mm_per_year.toFixed(4)} <span className="text-xs font-normal text-tertiary">mm/yr</span></p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">H&#8322;S Rate</p>
          <p className="text-lg font-black text-primary/90">{data.h2s_corrosion_rate_mm_per_year.toFixed(4)} <span className="text-xs font-normal text-tertiary">mm/yr</span></p>
        </div>
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <p className="text-xs text-tertiary font-mono mb-1">Combined</p>
          <p className="text-lg font-black text-primary/90">{data.combined_rate_mm_per_year.toFixed(4)} <span className="text-xs font-normal text-tertiary">mm/yr</span></p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 font-mono">{data.regime.toUpperCase()}</span>
        {data.requires_sour_service_alloy && (
          <span className="text-xs text-magenta/80">NACE MR0175 compliant alloy required</span>
        )}
      </div>
      <p className="text-xs text-white/60 leading-relaxed">{data.description}</p>
      {data.recommendations.length > 0 && (
        <div className="space-y-1">
          {data.recommendations.slice(0, 3).map((r, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-white/50">
              {data.requires_sour_service_alloy ? (
                <AlertTriangle className="w-3 h-3 text-magenta shrink-0 mt-0.5" />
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
