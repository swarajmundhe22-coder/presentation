import { FormEvent, useEffect, useMemo, useState } from "react";

import { CorrosionButton } from "../../components/ui";
import { LayoutShell } from "../../components/LayoutShell";
import { useApi } from "../../hooks/useApi";
import { useWebXRSession } from "../../hooks/useWebXRSession";
import { LazyBabylonTwinStage as BabylonTwinStage } from "../../utils/lazyComponents";
import { PaginatedResponse, SimulationRecord, VisualizationExportResponse, VisualizationMode, VisualizationPlaybackResponse, VisualizationRecord } from "../../types/domain";

type MissionForm = {
  simulation_id: string;
  tenant_id: string;
  mode: VisualizationMode;
  file_type: "pdf" | "mp4";
};

export default function MissionControlPage() {
  const { run, loading, error } = useApi();
  const xr = useWebXRSession();
  const [simulations, setSimulations] = useState<SimulationRecord[]>([]);
  const [twin, setTwin] = useState<VisualizationRecord | null>(null);
  const [playback, setPlayback] = useState<VisualizationPlaybackResponse | null>(null);
  const [exportResult, setExportResult] = useState<VisualizationExportResponse | null>(null);
  const [currentFrame, setCurrentFrame] = useState(0);

  const [form, setForm] = useState<MissionForm>({ simulation_id: "", tenant_id: "", mode: "twin", file_type: "mp4" });

  useEffect(() => { void loadSimulations(); }, []);

  const frames = useMemo(() => playback?.timeline_frames ?? [], [playback]);
  const frame = frames[currentFrame] ?? null;

  async function loadSimulations() {
    const response = await run<PaginatedResponse<SimulationRecord>>("/simulation?page=1&page_size=100");
    setSimulations(response.items);
    if (response.items.length > 0) setForm((prev) => ({ ...prev, simulation_id: prev.simulation_id || response.items[0].id }));
  }

  async function generateTwin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await run<VisualizationRecord>("/visualization/twin", { method: "POST", body: JSON.stringify({ simulation_id: form.simulation_id, tenant_id: form.tenant_id, mode: form.mode }) });
    setTwin(response); setPlayback(null); setExportResult(null);
  }

  async function generatePlayback() {
    const response = await run<VisualizationPlaybackResponse>("/visualization/playback", { method: "POST", body: JSON.stringify({ simulation_id: form.simulation_id, tenant_id: form.tenant_id, mode: form.mode }) });
    setPlayback(response); setCurrentFrame(0);
  }

  async function exportShowcase() {
    const response = await run<VisualizationExportResponse>("/visualization/export", { method: "POST", body: JSON.stringify({ simulation_id: form.simulation_id, tenant_id: form.tenant_id, mode: form.mode, file_type: form.file_type }) });
    setExportResult(response);
  }

  return (
    <LayoutShell title="Mission Control"
      subtitle="Immersive digital twin operations with cinematic playback, AR/VR readiness, and investor showcase export.">
      {/* Header */}
      <div className="glass-illuminated rounded-xl p-6 mb-6">
        <p className="type-label mb-1">Mission Command</p>
        <p className="mission-header mb-2">Cinematic twin playback engaged.</p>
        <p className="type-body-sm text-white/40">Risk zones pulse as mission timeline scrubs from baseline green into critical red.</p>
      </div>

      {/* Generate form */}
      <div className="glass-telemetry rounded-xl p-5 mb-6">
        <form className="grid gap-4 md:grid-cols-4" onSubmit={(event) => void generateTwin(event)}>
          <label className="grid gap-1 type-small">
            <span>Simulation</span>
            <select className="data-surface rounded-lg px-3 py-2 text-xs" value={form.simulation_id}
              onChange={(event) => setForm((prev) => ({ ...prev, simulation_id: event.target.value }))} required>
              <option value="">Select simulation</option>
              {simulations.map((sim) => (<option key={sim.id} value={sim.id}>{sim.id.slice(0, 8)} | {sim.risk_classification.toUpperCase()}</option>))}
            </select>
          </label>
          <label className="grid gap-1 type-small"><span>Tenant ID</span>
            <input className="data-surface rounded-lg px-3 py-2 text-xs" placeholder="Tenant UUID"
              value={form.tenant_id} onChange={(event) => setForm((prev) => ({ ...prev, tenant_id: event.target.value }))} required /></label>
          <label className="grid gap-1 type-small"><span>Mode</span>
            <select className="data-surface rounded-lg px-3 py-2 text-xs" value={form.mode}
              onChange={(event) => setForm((prev) => ({ ...prev, mode: event.target.value as VisualizationMode }))}>
              <option value="twin">Twin</option><option value="ar">AR</option><option value="vr">VR</option>
            </select></label>
          <div className="grid gap-2 md:content-end">
            <CorrosionButton type="submit" disabled={loading} className="w-full">{loading ? "Generating..." : "Generate Twin"}</CorrosionButton>
          </div>
        </form>
        {error && <p className="mt-3 type-body-sm text-red-300/80">{error}</p>}
      </div>

      {/* Twin Stage + Diagnostics */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-[1.4fr,1fr] mb-6">
        <div className="glass-md rounded-xl border border-white/[0.06] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="type-body-sm font-semibold text-white">Digital Twin Stage</h2>
            <span className="type-small text-white/50">WebXR: {xr.label}</span>
          </div>
          <BabylonTwinStage hotspots={twin?.metadata?.hotspots ?? []} />
          <p className="mt-3 type-small text-white/50">Holographic stage uses glow-coded hotspots and timeline overlays for mission playback.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <CorrosionButton type="button" size="sm" onClick={() => void xr.startSession("immersive-vr")}
              disabled={xr.state === "active" || !xr.supportedModes.includes("immersive-vr")}>Enter VR</CorrosionButton>
            <CorrosionButton type="button" variant="neutral" glow={false} size="sm" onClick={() => void xr.startSession("immersive-ar")}
              disabled={xr.state === "active" || !xr.supportedModes.includes("immersive-ar")}>Enter AR</CorrosionButton>
            <CorrosionButton type="button" variant="neutral" glow={false} size="sm" onClick={() => void xr.endSession()} disabled={xr.state !== "active"}>Exit XR</CorrosionButton>
          </div>
          {xr.error && <p className="mt-2 type-small text-red-300">XR error: {xr.error}</p>}
        </div>

        <div className="glass-telemetry rounded-xl p-4">
          <p className="type-label mb-3">Twin Diagnostics</p>
          <div className="space-y-2">
            <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Status</p><p className="type-body-sm text-white/80">{twin?.status ?? "not generated"}</p></div>
            <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Overlay Accuracy</p><p className="type-body-sm text-white/80">{twin ? `${(twin.overlay_accuracy * 100).toFixed(1)}%` : "-"}</p></div>
            <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Asset Type</p><p className="type-body-sm text-white/80">{twin?.metadata?.asset_type ?? "-"}</p></div>
            <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Scene Profile</p><p className="type-body-sm text-white/80">{twin?.metadata?.scene_profile ?? "-"}</p></div>
          </div>
          <div className="mt-4 grid gap-2">
            <CorrosionButton type="button" variant="neutral" glow={false} className="w-full" onClick={() => void generatePlayback()}>Prepare Playback</CorrosionButton>
            <div className="grid sm:grid-cols-2 gap-2">
              <select className="data-surface rounded-lg px-3 py-2 text-xs" value={form.file_type}
                onChange={(event) => setForm((prev) => ({ ...prev, file_type: event.target.value as "pdf" | "mp4" }))}>
                <option value="mp4">MP4</option><option value="pdf">PDF</option>
              </select>
              <CorrosionButton type="button" onClick={() => void exportShowcase()}>Export</CorrosionButton>
            </div>
          </div>
        </div>
      </div>

      {/* Playback Timeline */}
      <div className="glass-md rounded-xl border border-white/[0.06] p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="type-body-sm font-semibold text-white">Cinematic Playback Timeline</h2>
          <p className="type-small text-white/50">Investor narrative mode with mission control time travel slider.</p>
        </div>

        <div className="rounded-lg bg-black/30 p-3">
          <div className="h-1 rounded-full bg-white/[0.06] mb-2" />
          <input type="range" min={0} max={Math.max(frames.length - 1, 0)} value={currentFrame}
            onChange={(event) => setCurrentFrame(Number(event.target.value))}
            className="w-full accent-accent" disabled={frames.length === 0} />
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Frame</p><p className="type-body-sm text-white/80">{frame ? `${currentFrame + 1} / ${frames.length}` : "-"}</p></div>
          <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Minute</p><p className="type-body-sm text-white/80">{frame && typeof frame.minute === "number" ? frame.minute : "-"}</p></div>
          <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Severity</p><p className="type-body-sm text-white/80">{frame && typeof frame.severity === "string" ? frame.severity : "-"}</p></div>
          <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Risk Score</p><p className="type-body-sm text-white/80">{frame && typeof frame.risk_score === "number" ? frame.risk_score : "-"}</p></div>
          <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Degradation</p><p className="type-body-sm text-white/80">{frame && typeof frame.degradation_pct === "number" ? `${frame.degradation_pct}%` : "-"}</p></div>
          <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Playback Mode</p><p className="type-body-sm text-white/80">{playback?.mode ?? form.mode}</p></div>
        </div>

        <div className="mt-4 glass-sm rounded-lg border border-purple-500/20 p-4 type-body-sm text-white/80">
          Narrative: {twin?.metadata?.investor_narrative ?? "Generate twin to unlock investor showcase narrative."}
        </div>

        {exportResult && (
          <div className="mt-4 rounded-lg border border-accent/30 bg-accent/5 p-3 type-body-sm text-white">
            Export ready: {exportResult.export.file_uri}
          </div>
        )}
      </div>
    </LayoutShell>
  );
}
