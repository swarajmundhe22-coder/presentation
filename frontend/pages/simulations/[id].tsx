import { FormEvent } from "react";
import { useRouter } from "next/router";
import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";

import { ChapterHeader, HudBadge, TacticalButton } from "../../components/CinematicHud";
import { LayoutShell } from "../../components/LayoutShell";
import { ReportViewer } from "../../components/ReportViewer";
import { ReportPreview } from "../../components/ReportPreview";
import { SimulationPlaybackPanel } from "../../components/SimulationPlaybackPanel";
import { VisualizationPanel } from "../../components/VisualizationPanel";
import { useApi } from "../../hooks/useApi";
import { ApiError, GeneratedReport, PaginatedResponse, Project, ProjectPredictionRecord, SimulationRecord } from "../../types/domain";
import { buildQueryString } from "../../utils/query";
import { storageGet } from "@/lib/storageKeys";
import { generateEngineeringReport } from "../../utils/generateEngineeringReport";
import { downloadPdfReport } from "../../utils/clientPdfGenerator";

type SimulationFormState = {
  exposed_area_m2: number;
  exposure_time_hours: number;
  corrosion_rate_mm_per_year: number;
  estimated_lifespan_years: number;
  risk_classification: string;
};

export default function SimulationDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const { run, runBlob } = useApi();

  const [simulation, setSimulation] = useState<SimulationRecord | null>(null);
  const [form, setForm] = useState<SimulationFormState | null>(null);
  const [latest, setLatest] = useState<SimulationRecord | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [generatedReport, setGeneratedReport] = useState<GeneratedReport | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState<string | null>(null);
  const [showDiff, setShowDiff] = useState(false);
  const [predictions, setPredictions] = useState<ProjectPredictionRecord[]>([]);
  const [activePredictionId, setActivePredictionId] = useState<string>("");
  const [predictionLoading, setPredictionLoading] = useState(false);

  async function fetchSimulation() {
    if (!id || typeof id !== "string") {
      return;
    }

    try {
      const data = await run<SimulationRecord>(`/simulation/${id}`);
      setSimulation(data);
      setForm({
        exposed_area_m2: data.exposed_area_m2,
        exposure_time_hours: data.exposure_time_hours,
        corrosion_rate_mm_per_year: data.corrosion_rate_mm_per_year,
        estimated_lifespan_years: data.estimated_lifespan_years,
        risk_classification: data.risk_classification
      });
    } catch (err) {
      if (process.env.NODE_ENV === "development") console.error("Failed to fetch simulation:", err);
      setMessage("Failed to load simulation. Please check your connection and try again.");
      return;
    }

    const token = storageGet("token");
    if (token) {
      try {
        const projectList = await run<Project[]>("/projects");
        setProjects(projectList);
        if (projectList.length > 0 && !selectedProjectId) {
          setSelectedProjectId(projectList[0].id);
        }
      } catch {
        setProjects([]);
      }
    }
  }

  const fetchPredictions = useCallback(async (projectId: string, simulationId?: string) => {
    if (!projectId) {
      setPredictions([]);
      setActivePredictionId("");
      return;
    }

    const query = buildQueryString({
      page: 1,
      page_size: 10,
      simulation_id: simulationId
    });

    const payload = await run<PaginatedResponse<ProjectPredictionRecord>>(
      `/projects/${projectId}/predictions${query}`
    );

    setPredictions(payload.items);
    setActivePredictionId((current) => {
      if (current && payload.items.some((item) => item.id === current)) {
        return current;
      }
      return payload.items[0]?.id ?? "";
    });
  }, [run]);

  useEffect(() => {
    void fetchSimulation();
  }, [id]);

  useEffect(() => {
    if (!selectedProjectId || !id || typeof id !== "string") {
      setPredictions([]);
      setActivePredictionId("");
      return;
    }

    void fetchPredictions(selectedProjectId, id);
  }, [selectedProjectId, id, fetchPredictions]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!id || typeof id !== "string" || !simulation || !form) {
      return;
    }

    setMessage(null);
    setConflict(null);
    setShowDiff(false);

    try {
      const updated = await run<SimulationRecord>(`/simulation/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          expected_version: simulation.version,
          exposed_area_m2: form.exposed_area_m2,
          exposure_time_hours: form.exposure_time_hours,
          corrosion_rate_mm_per_year: form.corrosion_rate_mm_per_year,
          estimated_lifespan_years: form.estimated_lifespan_years,
          risk_classification: form.risk_classification
        })
      });

      setSimulation(updated);
      setForm({
        exposed_area_m2: updated.exposed_area_m2,
        exposure_time_hours: updated.exposure_time_hours,
        corrosion_rate_mm_per_year: updated.corrosion_rate_mm_per_year,
        estimated_lifespan_years: updated.estimated_lifespan_years,
        risk_classification: updated.risk_classification
      });
      setLatest(null);
      setMessage("Simulation updated successfully.");
    } catch (err) {
      const apiError = err as ApiError;
      if (apiError.kind === "concurrency") {
        const fresh = await run<SimulationRecord>(`/simulation/${id}`);
        setLatest(fresh);
        setConflict(
          "This simulation was modified by another process. Reload latest data or compare your edits."
        );
      }
    }
  }

  /** Build a local GeneratedReport from persisted simulation data when DB lookup fails. */
  function buildLocalReport(simId: string, sim: SimulationRecord): GeneratedReport {
    return {
      simulation_id: simId,
      generated_at: new Date().toISOString(),
      material: { name: "Simulation Material", alloy_group: "—" },
      environment: { profile_name: "Simulation Environment" },
      metrics: {
        corrosion_rate_mm_per_year: sim.corrosion_rate_mm_per_year,
        risk_classification: sim.risk_classification,
        estimated_lifespan_years: sim.estimated_lifespan_years,
      },
      recommendation_summary: `Risk classification: ${sim.risk_classification}. Corrosion rate: ${sim.corrosion_rate_mm_per_year.toFixed(4)} mm/yr. Estimated remaining life: ${sim.estimated_lifespan_years.toFixed(1)} years.`,
      visual_summary: {
        intensity_map: [
          { label: "Corrosion Intensity", value: Math.min(sim.corrosion_rate_mm_per_year * 220, 100) },
        ],
      },
    };
  }

  async function generateReport() {
    if (!id || typeof id !== "string") {
      setMessage("No simulation ID available — run a simulation first.");
      return;
    }
    setMessage("Generating report...");
    try {
      const report = await run<GeneratedReport>("/reports/generate", {
        method: "POST",
        body: JSON.stringify({ simulation_id: id })
      });
      setGeneratedReport(report);
      setMessage("Report generated successfully.");
    } catch (err) {
      const apiErr = err as ApiError;
      if (process.env.NODE_ENV === "development") console.error("Report generation failed:", apiErr);
      // If the simulation isn't persisted to DB, build a local report from available data
      if (simulation) {
        try {
          setGeneratedReport(buildLocalReport(id, simulation));
          setMessage("Report generated from local simulation data.");
        } catch {
          setMessage(
            `Report generation failed: ${apiErr.detail || apiErr.message || "Unknown error"}. ` +
            "Try saving the simulation to a project first, then generating the report."
          );
        }
      } else {
        setMessage(
          `Report generation failed: ${apiErr.detail || apiErr.message || "Unknown error"}. ` +
          "Try saving the simulation to a project first, then generating the report."
        );
      }
    }
  }

  function downloadReportHtml() {
    if (!generatedReport) {
      return;
    }
    const html = generateEngineeringReport(generatedReport);
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `simulation-report-${generatedReport.simulation_id}.html`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }

  async function downloadReportPdf() {
    if (!id || typeof id !== "string") {
      setMessage("No simulation ID available.");
      return;
    }
    setMessage("Generating PDF report...");

    // Build report data — use existing generated report or build locally
    let reportData = generatedReport;
    if (!reportData && simulation) {
      reportData = buildLocalReport(id, simulation);
      setGeneratedReport(reportData);
    }

    if (reportData) {
      try {
        // Primary: client-side PDF generation (always works, no backend dependency)
        await downloadPdfReport(reportData, id);
        setMessage("PDF downloaded successfully.");
        return;
      } catch (clientErr) {
        if (process.env.NODE_ENV === "development") console.error("Client-side PDF generation failed:", clientErr);
      }
    }

    // Fallback: backend PDF generation
    try {
      const blob = await runBlob(`/reports/generate-pdf`, {
        method: "POST",
        body: JSON.stringify({ simulation_id: id })
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `simulation-report-${id}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(url);
      setMessage("PDF downloaded successfully.");
    } catch (err) {
      if (process.env.NODE_ENV === "development") console.error("PDF generation failed:", err);
      setMessage("PDF generation failed. Try Download HTML and print from your browser.");
    }
  }

  async function saveToProject() {
    if (!selectedProjectId || !id || typeof id !== "string") {
      return;
    }
    try {
      await run(`/projects/${selectedProjectId}/simulations`, {
        method: "POST",
        body: JSON.stringify({ simulation_id: id })
      });
      setMessage("Simulation saved to project.");
    } catch (err) {
      const apiErr = err as ApiError;
      setMessage(`Failed to save: ${apiErr.detail || apiErr.message || "Unknown error"}`);
    }
  }

  async function generatePrediction() {
    if (!id || typeof id !== "string") {
      setMessage("No simulation selected.");
      return;
    }
    if (!selectedProjectId) {
      setMessage("Please select a project first to run predictions.");
      return;
    }

    // Check for auth token
    const token = storageGet("token");
    if (!token) {
      setMessage("Please sign in to generate predictions. Click 'Sign In' in the navigation bar.");
      return;
    }

    setPredictionLoading(true);
    setMessage("Generating predictive playback...");
    try {
      // Auto-save simulation to project first if not already saved
      try {
        await run(`/projects/${selectedProjectId}/simulations`, {
          method: "POST",
          body: JSON.stringify({ simulation_id: id })
        });
      } catch {
        // May already be saved — continue
      }

      const created = await run<ProjectPredictionRecord>(`/projects/${selectedProjectId}/predict`, {
        method: "POST",
        body: JSON.stringify({
          simulation_id: id,
          horizon_hours: 24 * 30,
          step_hours: 24
        })
      });

      setPredictions((current) => [created, ...current]);
      setActivePredictionId(created.id);
      setMessage("Predictive playback generated successfully.");
    } catch (err) {
      const apiErr = err as ApiError;
      if (process.env.NODE_ENV === "development") console.error("Prediction failed:", apiErr);
      const detail = apiErr.detail || apiErr.message || "Unknown error";
      if (String(detail).includes("401") || String(detail).includes("Unauthorized")) {
        setMessage("Authentication expired. Please sign in again and try.");
      } else if (String(detail).includes("404") || String(detail).includes("not found")) {
        setMessage("Project or simulation not found. Please refresh and try again.");
      } else {
        setMessage(`Prediction failed: ${detail}. Make sure the simulation is saved to the project.`);
      }
    } finally {
      setPredictionLoading(false);
    }
  }

  const [showReportPreview, setShowReportPreview] = useState(false);
  const [validationReport, setValidationReport] = useState<any | null>(null);
  const [validationLoading, setValidationLoading] = useState(false);

  async function generateValidationReport() {
    if (!id || typeof id !== "string") {
      setMessage("No simulation ID available.");
      return;
    }
    setValidationLoading(true);
    setMessage("Generating validation report...");
    try {
      const report = await run<any>("/reports/validate", {
        method: "POST",
        body: JSON.stringify({ simulation_id: id })
      });
      setValidationReport(report);
      setMessage("Validation report generated.");
    } catch (err) {
      const apiErr = err as ApiError;
      if (process.env.NODE_ENV === "development") console.error("Validation report failed:", apiErr);
      setMessage(`Validation report failed: ${apiErr.detail || apiErr.message}`);
    } finally {
      setValidationLoading(false);
    }
  }

  const activePrediction = predictions.find((item) => item.id === activePredictionId) ?? predictions[0] ?? null;

  return (
    <LayoutShell title="Simulation Detail" subtitle="Inspect one simulation snapshot and visual corrosion intensity.">
      {!simulation || !form ? (
        <section className="glass-telemetry p-6 type-body text-white/70 flex items-center gap-3 rounded-xl">
          <div className="w-5 h-5 border-2 border-lagoon border-t-transparent rounded-full animate-spin" />
          Loading simulation data...
        </section>
      ) : (
        <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="grid gap-4 lg:grid-cols-2">
          <form className="glass-illuminated grid gap-3 p-6 rounded-xl" onSubmit={submit}>
            <ChapterHeader eyebrow="Simulation Editor" title="Edit Simulation" />
            <div><HudBadge label={`Version: ${simulation.version}`} tone="primary" /></div>

            <label className="grid gap-1 text-sm text-softwhite/85">
              Risk Classification
              <input
                className="glass-input rounded-md p-2"
                value={form.risk_classification}
                onChange={(event) =>
                  setForm((prev) =>
                    prev ? { ...prev, risk_classification: event.target.value } : prev
                  )
                }
              />
            </label>

            <label className="grid gap-1 text-sm text-softwhite/85">
              Corrosion Rate (mm/year)
              <input
                className="glass-input rounded-md p-2"
                type="number"
                step="0.0001"
                value={form.corrosion_rate_mm_per_year}
                onChange={(event) =>
                  setForm((prev) =>
                    prev
                      ? { ...prev, corrosion_rate_mm_per_year: Number(event.target.value) }
                      : prev
                  )
                }
              />
            </label>

            <label className="grid gap-1 text-sm text-softwhite/85">
              Estimated Lifespan (years)
              <input
                className="glass-input rounded-md p-2"
                type="number"
                step="0.01"
                value={form.estimated_lifespan_years}
                onChange={(event) =>
                  setForm((prev) =>
                    prev
                      ? { ...prev, estimated_lifespan_years: Number(event.target.value) }
                      : prev
                  )
                }
              />
            </label>

            <label className="grid gap-1 text-sm text-softwhite/85">
              Exposed Area (m2)
              <input
                className="glass-input rounded-md p-2"
                type="number"
                step="0.1"
                value={form.exposed_area_m2}
                onChange={(event) =>
                  setForm((prev) =>
                    prev ? { ...prev, exposed_area_m2: Number(event.target.value) } : prev
                  )
                }
              />
            </label>

            <label className="grid gap-1 text-sm text-softwhite/85">
              Exposure Time (hours)
              <input
                className="glass-input rounded-md p-2"
                type="number"
                step="1"
                value={form.exposure_time_hours}
                onChange={(event) =>
                  setForm((prev) =>
                    prev ? { ...prev, exposure_time_hours: Number(event.target.value) } : prev
                  )
                }
              />
            </label>

            <TacticalButton type="submit">Save Changes</TacticalButton>
            {message && <p className="text-sm text-lagoon">{message}</p>}
          </form>

          <div className="grid gap-4">
            <VisualizationPanel intensity={Math.min(simulation.corrosion_rate_mm_per_year * 220, 100)} />

            <section className="glass-md grid gap-3 p-6 rounded-xl border border-white/[0.06]">
              <ChapterHeader eyebrow="Operations" title="Reports And Projects" />
              <div className="flex flex-wrap gap-2">
                <TacticalButton type="button" onClick={() => void generateReport()}>
                  Generate Report
                </TacticalButton>
                <TacticalButton type="button" tone="support" onClick={downloadReportHtml} disabled={!generatedReport}>
                  Download HTML
                </TacticalButton>
                <TacticalButton type="button" tone="support" onClick={() => setShowReportPreview(true)} disabled={!generatedReport}>
                  Preview Report
                </TacticalButton>
                <TacticalButton type="button" onClick={() => void downloadReportPdf()}>
                  Download PDF
                </TacticalButton>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  className="glass-input rounded-md p-2 text-sm"
                  value={selectedProjectId}
                  onChange={(event) => setSelectedProjectId(event.target.value)}
                >
                  <option value="">Select project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
                <TacticalButton type="button" tone="support" onClick={() => void saveToProject()} disabled={!selectedProjectId}>
                  Save Simulation To Project
                </TacticalButton>
                <TacticalButton type="button" tone="alert" onClick={() => void generatePrediction()} disabled={!selectedProjectId || predictionLoading}>
                  {predictionLoading ? "Generating Playback..." : "Generate Predictive Playback"}
                </TacticalButton>
                {!selectedProjectId && (
                  <p className="type-caption text-white/30 mt-1 flex items-center gap-1.5">
                    <svg className="w-3 h-3 text-amber-400/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>
                    Select a project above to enable predictions
                  </p>
                )}
              </div>

              {predictions.length > 0 && (
                <label className="grid gap-1 text-sm">
                  Playback Sequence
                  <select
                    className="glass-input rounded-md p-2 text-sm"
                    value={activePrediction?.id ?? ""}
                    onChange={(event) => setActivePredictionId(event.target.value)}
                  >
                    {predictions.map((prediction) => (
                      <option key={prediction.id} value={prediction.id}>
                        {new Date(prediction.created_at).toLocaleString()} | {prediction.model_name}
                      </option>
                    ))}
                  </select>
                </label>
              )}                <div className="flex gap-2 mt-2">
                  <TacticalButton type="button" tone="support" onClick={() => void generateValidationReport()} disabled={validationLoading}>
                    {validationLoading ? "Generating..." : "Validation Report"}
                  </TacticalButton>
                  <TacticalButton type="button" tone="support" onClick={() => void router.push("/simulations/compare")}>
                    Open Scenario Comparison
                  </TacticalButton>
                </div>
            </section>

            <section className="glass-md p-6 rounded-xl border border-white/[0.06]">
              <ChapterHeader eyebrow="Consistency" title="Concurrency Status" />
              {!conflict && <p className="mt-2 type-body text-softwhite/70">No conflict detected for this record.</p>}
              {conflict && (
                <div className="mt-2 grid gap-3">
                  <p className="text-sm text-red-600">{conflict}</p>
                  <div className="flex gap-2">
                    <TacticalButton type="button" tone="support" onClick={() => void fetchSimulation()}>
                      Reload Latest Data
                    </TacticalButton>
                    <TacticalButton type="button" tone="alert" onClick={() => setShowDiff((prev) => !prev)}>
                      View Diff
                    </TacticalButton>
                  </div>

                  {showDiff && latest && (
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                        <span className="type-meta text-magenta/70">Risk</span>
                        <p className="type-body-sm text-primary mt-1 break-words"><span className="text-magenta">You:</span> {form.risk_classification}</p>
                        <p className="type-body-sm text-primary break-words"><span className="text-emerald-400">Latest:</span> {latest.risk_classification}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                        <span className="type-meta text-blue/70">Corrosion</span>
                        <p className="type-body-sm text-primary mt-1 break-words"><span className="text-magenta">You:</span> {form.corrosion_rate_mm_per_year.toFixed(4)} mm/yr</p>
                        <p className="type-body-sm text-primary break-words"><span className="text-emerald-400">Latest:</span> {latest.corrosion_rate_mm_per_year.toFixed(4)} mm/yr</p>
                      </div>
                      <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                        <span className="type-meta text-emerald-400/70">Lifespan</span>
                        <p className="type-body-sm text-primary mt-1 break-words"><span className="text-magenta">You:</span> {form.estimated_lifespan_years.toFixed(1)} yr</p>
                        <p className="type-body-sm text-primary break-words"><span className="text-emerald-400">Latest:</span> {latest.estimated_lifespan_years.toFixed(1)} yr</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            <SimulationPlaybackPanel timeline={activePrediction?.timeline ?? []} loading={predictionLoading} />
          </div>
        </motion.div>
      )}

      {generatedReport && <ReportViewer report={generatedReport} />}
      {generatedReport && (
        <ReportPreview
          report={generatedReport}
          open={showReportPreview}
          onClose={() => setShowReportPreview(false)}
        />
      )}
      
      {validationReport && (
        <section className="glass-md grid gap-4 p-6 mt-4 rounded-xl border border-white/[0.06]">
          <h3 className="text-lg font-semibold text-softwhite">Cross-Standard Validation Report</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <article className="rounded-lg border border-emerald-400/40 bg-slatewash/40 p-3">
              <p className="text-xs text-softwhite/70">ISO 9223 Corrosivity</p>
              <p className="text-lg font-bold text-softwhite">{validationReport.iso_9223_category || "—"}</p>
              <p className="text-xs text-softwhite/50">{validationReport.iso_9223_description || ""}</p>
            </article>
            <article className="rounded-lg border border-blue-400/40 bg-slatewash/40 p-3">
              <p className="text-xs text-softwhite/70">ISO 12944 Coating Durability</p>
              <p className="text-lg font-bold text-softwhite">{validationReport.iso_12944_category || "—"}</p>
            </article>
            <article className="rounded-lg border border-amber-400/40 bg-slatewash/40 p-3">
              <p className="text-xs text-softwhite/70">ASME B31G Pipeline</p>
              <p className="text-lg font-bold text-softwhite">{validationReport.asme_b31g_assessment || "—"}</p>
            </article>
            <article className="rounded-lg border border-purple-400/40 bg-slatewash/40 p-3">
              <p className="text-xs text-softwhite/70">ASTM G46 Pitting</p>
              <p className="text-lg font-bold text-softwhite">{validationReport.astm_g46_severity || "—"}</p>
            </article>
          </div>
          {validationReport.details && (
            <div className="rounded-lg border border-white/10 bg-slatewash/35 p-3">
              <h4 className="mb-2 font-semibold text-softwhite text-sm">Validation Details</h4>
              <pre className="text-xs text-softwhite/70 whitespace-pre-wrap font-mono">{JSON.stringify(validationReport.details, null, 2)}</pre>
            </div>
          )}
          {validationReport.recommendations && validationReport.recommendations.length > 0 && (
            <div className="rounded-lg border border-signal/30 bg-slatewash/35 p-3">
              <h4 className="mb-2 font-semibold text-softwhite text-sm">Recommendations</h4>
              <ul className="list-disc pl-4 text-sm text-softwhite/80 space-y-1">
                {validationReport.recommendations.map((rec: string, i: number) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </LayoutShell>
  );
}
