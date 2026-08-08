import { useState } from "react";
import { LayoutShell } from "../../components/LayoutShell";
import { ChapterHeader, HudBadge, TacticalButton } from "../../components/CinematicHud";
import { useApi } from "../../hooks/useApi";
import { ApiError } from "../../types/domain";

type ValidationReport = {
  simulation_id: string;
  generated_at: string;
  iso_9223_category: string;
  iso_9223_description: string;
  iso_12944_category: string;
  iso_12944_description: string;
  asme_b31g_assessment: string;
  asme_b31g_detail: string;
  astm_g46_severity: string;
  astm_g46_description: string;
  nace_sp0176_assessment: string;
  details: Record<string, unknown>;
  recommendations: string[];
  standards_referenced: string[];
};

export default function ValidationReportsPage() {
  const { run, loading } = useApi();
  const [simulationId, setSimulationId] = useState("");
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "details" | "standards">("overview");

  async function generateReport() {
    if (!simulationId.trim()) {
      setError("Please enter a simulation ID.");
      return;
    }

    setMessage("Generating validation report...");
    setError(null);
    setReport(null);

    try {
      const result = await run<ValidationReport>("/reports/validate", {
        method: "POST",
        body: JSON.stringify({ simulation_id: simulationId.trim() })
      });
      setReport(result);
      setMessage("Validation report generated successfully.");
    } catch (err) {
      const apiErr = err as ApiError;
      setError(`Failed: ${apiErr.detail || apiErr.message || "Unknown error"}`);
      setMessage(null);
    }
  }

  return (
    <LayoutShell title="Validation Reports" subtitle="Cross-standard validation of simulation results against ISO, ASME, ASTM, and NACE standards.">
      <div className="grid gap-4">
        {/* Input Section */}
        <section className="glass-md rounded-xl border border-white/[0.06] card-lift grid gap-3 p-6">
          <ChapterHeader eyebrow="Validation Engine" title="Generate Report" />
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-sm text-softwhite/85 flex-1 min-w-0 sm:min-w-[280px]">
              Simulation ID
              <input
                className="glass-input rounded-md p-2 w-full"
                placeholder="Enter a simulation UUID..."
                value={simulationId}
                onChange={(e) => setSimulationId(e.target.value)}
              />
            </label>
            <TacticalButton type="button" onClick={() => void generateReport()} disabled={loading}>
              {loading ? "Validating..." : "Run Validation"}
            </TacticalButton>
          </div>
          {message && <p className="text-sm text-lagoon">{message}</p>}
          {error && <p className="text-sm text-red-400">{error}</p>}
        </section>

        {/* Results Section */}
        {report && (
          <>
            {/* Tab Navigation */}
            <div className="flex gap-2 border-b border-white/10 pb-2">
              {(["overview", "details", "standards"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`px-4 py-2 text-sm rounded-t-md transition-colors ${
                    activeTab === tab
                      ? "bg-lagoon/20 text-lagoon border-b-2 border-lagoon"
                      : "text-softwhite/60 hover:text-softwhite/80"
                  }`}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab === "overview" ? "Overview" : tab === "details" ? "Details" : "Standards"}
                </button>
              ))}
            </div>

            {/* Overview Tab */}
            {activeTab === "overview" && (
              <section className="glass-md rounded-xl border border-white/[0.06] card-lift grid gap-4 p-6">
                <ChapterHeader eyebrow="Results" title="Validation Overview" />
                <div className="grid gap-3 md:grid-cols-2">
                  <article className="rounded-lg border border-emerald-400/40 bg-slatewash/40 p-3">
                    <p className="text-xs text-softwhite/70">ISO 9223 Corrosivity</p>
                    <p className="text-lg font-bold text-softwhite">{report.iso_9223_category}</p>
                    <p className="text-xs text-softwhite/50 mt-1">{report.iso_9223_description}</p>
                  </article>
                  <article className="rounded-lg border border-blue-400/40 bg-slatewash/40 p-3">
                    <p className="text-xs text-softwhite/70">ISO 12944 Coating</p>
                    <p className="text-lg font-bold text-softwhite">{report.iso_12944_category}</p>
                    <p className="text-xs text-softwhite/50 mt-1">{report.iso_12944_description}</p>
                  </article>
                  <article className="rounded-lg border border-amber-400/40 bg-slatewash/40 p-3">
                    <p className="text-xs text-softwhite/70">ASME B31G Pipeline</p>
                    <p className="text-lg font-bold text-softwhite">{report.asme_b31g_assessment}</p>
                    <p className="text-xs text-softwhite/50 mt-1">{report.asme_b31g_detail?.slice(0, 120)}...</p>
                  </article>
                  <article className="rounded-lg border border-purple-400/40 bg-slatewash/40 p-3">
                    <p className="text-xs text-softwhite/70">ASTM G46 Pitting</p>
                    <p className="text-lg font-bold text-softwhite">{report.astm_g46_severity}</p>
                    <p className="text-xs text-softwhite/50 mt-1">{report.astm_g46_description}</p>
                  </article>
                </div>

                {/* NACE */}
                <article className="rounded-lg border border-pink-400/30 bg-slatewash/35 p-3">
                  <p className="text-xs text-softwhite/70">NACE SP0176 Microclimate</p>
                  <p className="text-lg font-bold text-softwhite">{report.nace_sp0176_assessment}</p>
                </article>

                {/* Recommendations */}
                {report.recommendations.length > 0 && (
                  <div className="rounded-lg border border-signal/30 bg-slatewash/35 p-3">
                    <h4 className="mb-2 font-semibold text-softwhite text-sm">Recommendations</h4>
                    <ul className="list-disc pl-4 text-sm text-softwhite/80 space-y-1">
                      {report.recommendations.map((rec: string, i: number) => (
                        <li key={i}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {/* Details Tab */}
            {activeTab === "details" && (
              <section className="glass-md rounded-xl border border-white/[0.06] card-lift grid gap-4 p-6">
                <ChapterHeader eyebrow="Technical" title="Validation Details" />
                <div className="rounded-lg border border-white/10 bg-slatewash/35 p-4">
                  <pre className="text-xs text-softwhite/80 whitespace-pre-wrap font-mono leading-relaxed">
                    {JSON.stringify(report.details, null, 2)}
                  </pre>
                </div>
              </section>
            )}

            {/* Standards Tab */}
            {activeTab === "standards" && (
              <section className="glass-md rounded-xl border border-white/[0.06] card-lift grid gap-4 p-6">
                <ChapterHeader eyebrow="Compliance" title="Referenced Standards" />
                <div className="grid gap-2">
                  {report.standards_referenced.map((std: string, i: number) => (
                    <div key={i} className="flex items-start gap-2 p-3 rounded-lg bg-slatewash/30 border border-white/5">
                      <HudBadge label={`${i + 1}`} tone="primary" />
                      <span className="text-sm text-softwhite/80">{std}</span>
                    </div>
                  ))}
                </div>

                <article className="rounded-lg border border-lagoon/30 bg-slatewash/35 p-3 mt-2">
                  <h4 className="mb-2 font-semibold text-softwhite text-sm">Level 2 B31G Effective Area Method</h4>
                  <p className="text-xs text-softwhite/70 leading-relaxed">
                    The ASME B31G Level 2 effective area method uses actual measured river-bottom
                    corrosion profiles with trapezoidal integration and sliding-window critical sub-length
                    search. It is applicable to all 102 cities (95 Indian + 7 global) via regional
                    calibration packs and supports 85+ pipe specifications from 10 global standards.
                  </p>
                </article>
              </section>
            )}
          </>
        )}

        {/* Empty State */}
        {!report && !message && !error && (
          <section className="glass-md rounded-xl border border-white/[0.06] card-lift p-6">
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <div className="w-12 h-12 rounded-full bg-lagoon/10 border border-lagoon/30 flex items-center justify-center">
                <span className="text-lagoon text-lg font-bold">V</span>
              </div>
              <p className="text-sm text-softwhite/60 max-w-md">
                Enter a simulation ID above and click <strong>Run Validation</strong> to generate a
                cross-standard validation report. The report checks your simulation results against
                ISO 9223, ISO 12944, ASME B31G, ASTM G46, and NACE SP0176.
              </p>
            </div>
          </section>
        )}
      </div>
    </LayoutShell>
  );
}
