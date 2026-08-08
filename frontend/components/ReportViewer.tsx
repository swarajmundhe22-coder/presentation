import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { GeneratedReport, PaginatedResponse, ReportRecord } from "../types/domain";
import { useApi } from "../hooks/useApi";
import { VisualizationPanel } from "./VisualizationPanel";
import { CorrosionButton } from "./ui";

type ReportViewerProps = {
  report: GeneratedReport;
};

const smoothEase: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ReportViewer({ report }: ReportViewerProps) {
  const { run, downloadReportPdf } = useApi();
  const intensity = report.visual_summary.intensity_map[0]?.value ?? 0;
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfMessage, setPdfMessage] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const riskValue = useMemo(() => String(report.metrics.risk_classification).toLowerCase(), [report.metrics.risk_classification]);
  const riskColor = riskValue === "critical" ? "#ef4444" : riskValue === "high" ? "#f97316" : riskValue === "moderate" ? "#d97706" : "#22c55e";
  const riskClass = riskValue === "critical"
    ? "text-signal"
    : riskValue === "high"
      ? "text-orange-400"
      : riskValue === "moderate"
        ? "text-lagoon"
        : "text-emerald-400";

  async function resolveReportId(): Promise<string> {
    const directId = (report as GeneratedReport & { report_id?: string }).report_id;
    if (directId) return directId;
    const page = await run<PaginatedResponse<ReportRecord>>(
      `/reports?simulation_id=${report.simulation_id}&page=1&page_size=1`
    );
    const found = page.items[0]?.id;
    if (!found) throw new Error("No report record found for this simulation.");
    return found;
  }

  async function onDownloadPdf() {
    setPdfLoading(true);
    setPdfMessage(null);
    setPdfError(null);
    try {
      const reportId = await resolveReportId();
      const blob = await downloadReportPdf(reportId);
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `simulation-report-${report.simulation_id}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(url);
      setPdfMessage("PDF download started.");
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : "Failed to download PDF.");
    } finally {
      setPdfLoading(false);
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.6, ease: smoothEase }}
      className="glass-illuminated rounded-2xl border border-white/[0.08] p-6 card-lift"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/25 flex items-center justify-center">
            <svg className="w-5 h-5 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          </div>
          <div>
            <h3 className="type-h4 font-bold text-white/90 tracking-tight">Engineering Assessment Report</h3>
            <p className="type-caption text-white/40 font-mono mt-0.5">ID: {report.simulation_id}</p>
          </div>
        </div>
        <CorrosionButton
          variant="pitting"
          size="sm"
          glow
          onClick={() => void onDownloadPdf()}
          disabled={pdfLoading}
        >
          {pdfLoading ? "Preparing PDF..." : "Download PDF"}
        </CorrosionButton>
      </div>
      {pdfMessage && <p className="text-xs text-lagoon mb-3">{pdfMessage}</p>}
      {pdfError && <p className="text-xs text-red-300 mb-3">{pdfError}</p>}

      {/* KPI Cards */}
      <div className="grid gap-3 md:grid-cols-3 mb-4">
        <article className="glass-sm rounded-xl p-4 border border-white/[0.06] relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-accent/60 to-accent" />
          <p className="type-caption text-white/40 uppercase tracking-wider font-semibold mb-1">Corrosion Rate</p>
          <p className="type-h3 font-bold text-white/90">{Number(report.metrics.corrosion_rate_mm_per_year).toFixed(4)}</p>
          <p className="type-caption text-white/30 mt-0.5">mm/year</p>
        </article>
        <article className="glass-sm rounded-xl p-4 border border-white/[0.06] relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1" style={{ background: `linear-gradient(90deg, ${riskColor}60, ${riskColor})` }} />
          <p className="type-caption text-white/40 uppercase tracking-wider font-semibold mb-1">Risk Level</p>
          <p className="type-h3 font-bold" style={{ color: riskColor }}>{String(report.metrics.risk_classification)}</p>
          <p className="type-caption text-white/30 mt-0.5">ISO 9223 Classification</p>
        </article>
        <article className="glass-sm rounded-xl p-4 border border-white/[0.06] relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-neoviolet/60 to-neoviolet" />
          <p className="type-caption text-white/40 uppercase tracking-wider font-semibold mb-1">Service Life</p>
          <p className="type-h3 font-bold text-white/90">{Number(report.metrics.estimated_lifespan_years).toFixed(1)}</p>
          <p className="type-caption text-white/30 mt-0.5">estimated years remaining</p>
        </article>
      </div>

      {/* Risk Spectrum Bar */}
      <div className="mb-4">
        <div className="flex justify-between items-center mb-1.5">
          <span className="type-caption text-white/40 uppercase tracking-wider font-semibold">Risk Spectrum</span>
          <span className="type-caption font-bold" style={{ color: riskColor }}>
            {riskValue === "critical" ? "95" : riskValue === "high" ? "70" : riskValue === "moderate" ? "45" : "20"}/100
          </span>
        </div>
        <div className="relative h-2.5 rounded-full overflow-visible" style={{ background: "linear-gradient(90deg, #22c55e 0%, #22c55e 25%, #d97706 25%, #d97706 50%, #f97316 50%, #f97316 75%, #ef4444 75%, #ef4444 100%)" }}>
          <div
            className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#0c0d14] border-[3px] transition-all duration-500"
            style={{ left: `${Math.min(riskValue === "critical" ? 95 : riskValue === "high" ? 70 : riskValue === "moderate" ? 45 : 20, 97)}%`, borderColor: riskColor, transform: "translateX(-50%) translateY(-50%)", boxShadow: `0 2px 8px ${riskColor}40` }}
          />
        </div>
        <div className="flex justify-between mt-1.5">
          <span className="type-caption text-emerald-400/80 font-semibold">LOW</span>
          <span className="type-caption text-amber-400/80 font-semibold">MODERATE</span>
          <span className="type-caption text-orange-400/80 font-semibold">HIGH</span>
          <span className="type-caption text-red-400/80 font-semibold">CRITICAL</span>
        </div>
      </div>

      {/* Data Panels */}
      <div className="grid gap-3 lg:grid-cols-2 mb-4">
        <article className="glass-sm rounded-xl p-4 border border-white/[0.06]">
          <h4 className="type-label text-white/60 uppercase tracking-wider mb-3 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-indigo-400" />
            Material Profile
          </h4>
          <div className="space-y-1.5">
            {Object.entries(report.material).map(([key, value]) => (
              <div key={key} className="flex justify-between items-center py-1 border-b border-white/[0.04]">
                <span className="type-body-sm text-white/40">{key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</span>
                <span className="type-body-sm text-white/75 font-semibold font-mono">{String(value)}</span>
              </div>
            ))}
          </div>
        </article>
        <article className="glass-sm rounded-xl p-4 border border-white/[0.06]">
          <h4 className="type-label text-white/60 uppercase tracking-wider mb-3 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-cyan-400" />
            Environment Profile
          </h4>
          <div className="space-y-1.5">
            {Object.entries(report.environment).map(([key, value]) => (
              <div key={key} className="flex justify-between items-center py-1 border-b border-white/[0.04]">
                <span className="type-body-sm text-white/40">{key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</span>
                <span className="type-body-sm text-white/75 font-semibold font-mono">{String(value)}</span>
              </div>
            ))}
          </div>
        </article>
      </div>

      {/* Recommendations */}
      <article className="glass-sm rounded-xl p-5 border border-white/[0.06] mb-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${riskColor}15`, border: `1px solid ${riskColor}30` }}>
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke={riskColor} strokeWidth="2">
              <path d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h4 className="type-body font-bold text-white/85">Maintenance Recommendation</h4>
        </div>
        <div className="rounded-xl bg-white/[0.02] p-4 border border-white/[0.06]">
          <p className="type-body-sm text-white/70 leading-relaxed">{report.recommendation_summary}</p>
        </div>
      </article>

      {/* Intensity Map */}
      {report.visual_summary.intensity_map.length > 0 && (
        <article className="glass-sm rounded-xl p-5 border border-white/[0.06] mb-4">
          <h4 className="type-label text-white/60 uppercase tracking-wider mb-4">Intensity Map</h4>
          <div className="space-y-2.5">
            {report.visual_summary.intensity_map.map((entry) => (
              <div key={entry.label} className="grid grid-cols-[140px_1fr_60px] items-center gap-3">
                <span className="type-body-sm text-white/50 text-right">{entry.label}</span>
                <div className="h-3 rounded-full bg-white/[0.04] overflow-hidden">
                  <motion.div
                    className="h-3 rounded-full"
                    style={{ background: `linear-gradient(90deg, ${riskColor}cc, ${riskColor})` }}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${Math.min(entry.value, 100)}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 1, ease: smoothEase }}
                  />
                </div>
                <span className="type-body-sm text-white/60 font-semibold font-mono text-right">{entry.value.toFixed(1)}</span>
              </div>
            ))}
          </div>
        </article>
      )}

      <VisualizationPanel intensity={intensity} />
    </motion.section>
  );
}
