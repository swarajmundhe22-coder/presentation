import { useState } from "react";
import { FileText, ShieldCheck, AlertTriangle, UserCheck, Info } from "lucide-react";
import type { DataSourceLevel } from "../data/modelData";
import { getDataSourceBadgeColor, getDataSourceLabel } from "../data/modelData";

/* ─── Icon per source level ─── */
function SourceIcon({ source }: { source: DataSourceLevel }) {
  switch (source) {
    case "PUBLISHED_STUDY":
      return <FileText className="w-3 h-3" />;
    case "ISO_STANDARD":
      return <ShieldCheck className="w-3 h-3" />;
    case "INFERRED":
      return <AlertTriangle className="w-3 h-3" />;
    case "USER_CALIBRATED":
      return <UserCheck className="w-3 h-3" />;
  }
}

/* ─── Confidence order ─── */
const CONFIDENCE_ORDER: Record<DataSourceLevel, number> = {
  PUBLISHED_STUDY: 4,
  ISO_STANDARD: 3,
  INFERRED: 2,
  USER_CALIBRATED: 5, // Highest if engineer provides own data
};

function getConfidenceDescription(source: DataSourceLevel): string {
  switch (source) {
    case "PUBLISHED_STUDY":
      return "Field-validated from CSIR-CECRI or equivalent published research.";
    case "ISO_STANDARD":
      return "Derived from ISO 9223 categories and official climatological records.";
    case "INFERRED":
      return "Estimated from analogous climate zones. Confirm with site-specific data.";
    case "USER_CALIBRATED":
      return "Engineer-provided field data. Highest relevance for this specific site.";
  }
}

/* ─── Props ─── */
interface DataConfidenceBadgeProps {
  dataSource: DataSourceLevel;
  citation: string;
  compact?: boolean;
  showTooltip?: boolean;
}

export default function DataConfidenceBadge({
  dataSource,
  citation,
  compact = false,
  showTooltip = true,
}: DataConfidenceBadgeProps) {
  const [open, setOpen] = useState(false);

  const colorClass = getDataSourceBadgeColor(dataSource);
  const label = getDataSourceLabel(dataSource);

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded type-small font-mono font-bold uppercase tracking-wider border ${colorClass}`}
        title={citation}
      >
        <SourceIcon source={dataSource} />
        <span>{dataSource === "PUBLISHED_STUDY" ? "Study" : dataSource === "ISO_STANDARD" ? "ISO" : dataSource === "INFERRED" ? "Est." : "User"}</span>
      </span>
    );
  }

  return (
    <div className="relative inline-flex flex-col">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full type-label font-mono font-bold uppercase tracking-wider border transition-all duration-200 hover:brightness-125 ${colorClass}`}
      >
        <SourceIcon source={dataSource} />
        <span>{label}</span>
        <Info className="w-2.5 h-2.5 opacity-60" />
      </button>

      {showTooltip && open && (
        <div className="absolute top-full left-0 mt-2 z-50 w-72 p-3 rounded-xl bg-gray-900/95 backdrop-blur-xl border border-white/[0.08] shadow-2xl">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 shrink-0">
              <SourceIcon source={dataSource} />
            </div>
            <div className="space-y-1.5">
              <p className="type-caption font-semibold text-white/90">{label}</p>
              <p className="type-small text-white/60 leading-relaxed">
                {getConfidenceDescription(dataSource)}
              </p>
              <div className="pt-1.5 border-t border-white/[0.06]">
                <p className="type-small font-mono text-white/40 leading-relaxed">
                  <span className="text-white/60 font-semibold">Source:</span> {citation}
                </p>
              </div>
              {/* Confidence bar */}
              <div className="pt-1">
                <div className="flex items-center gap-1.5">
                  <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        dataSource === "PUBLISHED_STUDY" ? "bg-emerald-400 w-full" :
                        dataSource === "ISO_STANDARD" ? "bg-blue-400 w-[75%]" :
                        dataSource === "INFERRED" ? "bg-amber-400 w-[50%]" :
                        "bg-violet-400 w-full"
                      }`}
                    />
                  </div>
                  <span className="type-small font-mono text-white/40 tabular-nums">
                    {CONFIDENCE_ORDER[dataSource]}/5
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
