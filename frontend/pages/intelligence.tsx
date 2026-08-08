import { FormEvent, useState } from "react";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";
import { Satellite } from "lucide-react";

import { CorrosionButton } from "../components/ui";
import { LayoutShell } from "../components/LayoutShell";
import { useApi } from "../hooks/useApi";
import { EmptyState } from "../components/ui-states";
import {
  IoTIngestResponse,
  SatelliteIngestResponse,
  AtlasGenerateResponse,
  AtlasExportResponse,
  MaintenanceScheduleResponse
} from "../types/domain";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 }
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20, filter: "blur(4px)" },
  visible: {
    opacity: 1, y: 0, filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] }
  }
};

const TABS = [
  { key: "iot" as const, label: "IoT Ingestion", accent: "border-blue-500/30 bg-blue-500/10 text-blue-300" },
  { key: "satellite" as const, label: "Satellite Imagery", accent: "border-purple-500/30 bg-purple-500/10 text-purple-300" },
  { key: "atlas" as const, label: "Risk Atlas", accent: "border-orange-500/30 bg-orange-500/10 text-orange-300" },
  { key: "maintenance" as const, label: "Maintenance Scheduler", accent: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" },
];

export default function IntelligencePage() {
  const { run, loading, error } = useApi();

  // IoT State
  const [iotTenantId, setIotTenantId] = useState("");
  const [iotSensorId, setIotSensorId] = useState("");
  const [iotPayload, setIotPayload] = useState('{"temperature": 35.2, "humidity": 78, "vibration": 0.4}');
  const [iotResult, setIotResult] = useState<IoTIngestResponse | null>(null);

  // Satellite State
  const [satTenantId, setSatTenantId] = useState("");
  const [satRegion, setSatRegion] = useState("mumbai_coastal");
  const [satSource, setSatSource] = useState("sentinel-2");
  const [satResult, setSatResult] = useState<SatelliteIngestResponse | null>(null);

  // Atlas State
  const [atlasTenantId, setAtlasTenantId] = useState("");
  const [atlasRegion, setAtlasRegion] = useState("arabian_sea");
  const [atlasExportType, setAtlasExportType] = useState<"map_snapshot" | "pdf" | "mp4">("map_snapshot");
  const [atlasGenerateResult, setAtlasGenerateResult] = useState<AtlasGenerateResponse | null>(null);
  const [atlasExportResult, setAtlasExportResult] = useState<AtlasExportResponse | null>(null);

  // Maintenance State
  const [maintTenantId, setMaintTenantId] = useState("");
  const [maintAssetId, setMaintAssetId] = useState("");
  const [maintRiskScore, setMaintRiskScore] = useState(65);
  const [maintResult, setMaintResult] = useState<MaintenanceScheduleResponse | null>(null);

  const [activeTab, setActiveTab] = useState<"iot" | "satellite" | "atlas" | "maintenance">("iot");

  async function handleIotIngest(e: FormEvent) {
    e.preventDefault();
    try {
      const payload = JSON.parse(iotPayload);
      const result = await run<IoTIngestResponse>("/intelligence/iot/ingest", {
        method: "POST",
        body: JSON.stringify({ tenant_id: iotTenantId, sensor_id: iotSensorId, payload })
      });
      setIotResult(result);
    } catch { /* handled */ }
  }

  async function handleSatelliteIngest(e: FormEvent) {
    e.preventDefault();
    try {
      const result = await run<SatelliteIngestResponse>("/intelligence/satellite/ingest", {
        method: "POST",
        body: JSON.stringify({ tenant_id: satTenantId, region: satRegion, imagery_source: satSource })
      });
      setSatResult(result);
    } catch { /* handled */ }
  }

  async function handleAtlasGenerate(e: FormEvent) {
    e.preventDefault();
    try {
      const result = await run<AtlasGenerateResponse>("/intelligence/atlas/generate", {
        method: "POST",
        body: JSON.stringify({ tenant_id: atlasTenantId, region: atlasRegion, export_type: atlasExportType })
      });
      setAtlasGenerateResult(result);
    } catch { /* handled */ }
  }

  async function handleAtlasExport() {
    try {
      const result = await run<AtlasExportResponse>("/intelligence/atlas/export", {
        method: "POST",
        body: JSON.stringify({ tenant_id: atlasTenantId, region: atlasRegion, export_type: atlasExportType })
      });
      setAtlasExportResult(result);
    } catch { /* handled */ }
  }

  async function handleMaintenanceSchedule(e: FormEvent) {
    e.preventDefault();
    try {
      const result = await run<MaintenanceScheduleResponse>("/intelligence/maintenance/schedule", {
        method: "POST",
        body: JSON.stringify({ tenant_id: maintTenantId, asset_id: maintAssetId, risk_score: maintRiskScore })
      });
      setMaintResult(result);
    } catch { /* handled */ }
  }

  return (
    <LayoutShell
      title="Asset Intelligence Hub"
      subtitle="Ingest IoT telemetry, satellite imagery, generate risk atlases, and schedule predictive maintenance."
    >
      <motion.div variants={containerVariants} initial="hidden" animate="visible">
        {/* Hero Header */}
        <motion.div variants={itemVariants} className="glass-illuminated mb-6 rounded-xl p-6">
          <p className="type-label mb-1">Intelligence Overview</p>
          <h2 className="mission-header mb-2">Multi-domain sensing fused into actionable foresight.</h2>
          <p className="type-body-sm text-white/40 max-w-2xl">
            Stream real-time sensor data, process satellite imagery, generate risk overlays, and schedule interventions from a single command interface.
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 type-label font-mono font-bold uppercase tracking-wider text-blue-300">
              IoT telemetry stream active
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 type-label font-mono font-bold uppercase tracking-wider text-purple-300">
              Satellite pipeline armed
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 type-label font-mono font-bold uppercase tracking-wider text-orange-300">
              Atlas generation ready
            </span>
          </div>
        </motion.div>

        {/* Tab Navigation */}
        <motion.div variants={itemVariants} className="mb-4 flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] transition-all duration-300 ${
                activeTab === tab.key
                  ? tab.accent + " rounded-lg"
                  : "inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] text-xs font-mono font-bold text-white/80 hover:bg-white/[0.1] hover:border-white/[0.15] transition-all rounded-lg"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </motion.div>

        {/* Error Banner */}
        {error && (
          <motion.div initial={{ opacity: 0, y: -10 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="mb-4 rounded-xl border border-red-500/20 bg-red-500/[0.04] p-4 type-body-sm text-red-300/80">{error}</motion.div>
        )}

        {/* IoT Ingestion Panel */}
        {activeTab === "iot" && (
          <motion.div key="iot" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="grid gap-4 lg:grid-cols-2">
            <form onSubmit={handleIotIngest} className="glass-md rounded-xl border border-white/[0.06] p-6 space-y-4">
              <h2 className="type-label">IoT Sensor Ingestion</h2>
              <label className="grid gap-1 type-small text-white/70">
                Tenant ID
                <input className="data-surface w-full px-4 py-2.5 rounded-lg text-xs" value={iotTenantId}
                  onChange={(e) => setIotTenantId(e.target.value)} placeholder="tenant-001" required />
              </label>
              <label className="grid gap-1 type-small text-white/70">
                Sensor ID
                <input className="data-surface w-full px-4 py-2.5 rounded-lg text-xs" value={iotSensorId}
                  onChange={(e) => setIotSensorId(e.target.value)} placeholder="sensor-mumbai-bridge-01" required />
              </label>
              <label className="grid gap-1 type-small text-white/70">
                Payload (JSON)
                <textarea className="data-surface w-full px-4 py-2.5 rounded-lg text-xs font-mono" rows={4}
                  value={iotPayload} onChange={(e) => setIotPayload(e.target.value)} required />
              </label>
              <CorrosionButton type="submit" disabled={loading} className="w-full">
                {loading ? "Ingesting..." : "Ingest IoT Data"}
              </CorrosionButton>
            </form>

            <div className="space-y-3">
        {!iotResult && !loading && (
          <EmptyState
            title="No IoT Data Yet"
            description="Submit an IoT ingestion request above to start collecting sensor data."
            illustration="search"
          />
        )}
        {iotResult && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="glass-sm rounded-xl border border-emerald-500/20 p-5">
                  <h3 className="type-body-sm font-semibold text-emerald-400">Ingestion Successful</h3>
                  <div className="mt-3 space-y-2 type-body-sm text-white/80">
                    <p><span className="text-white/50">Tenant:</span> {iotResult.tenant_id}</p>
                    <p><span className="text-white/50">Sensor:</span> {iotResult.sensor_id}</p>
                    <p><span className="text-white/50">Status:</span> <span className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 type-label font-mono font-bold uppercase tracking-wider text-blue-300">{iotResult.status}</span></p>
                  </div>
                </motion.div>
              )}
              <div className="glass-sm rounded-xl border border-white/[0.04] p-4">
                <p className="type-label text-white/50">Sample Payload</p>
                <pre className="mt-2 overflow-x-auto rounded bg-black/30 p-3 font-mono text-xs text-accent/80">
{`{
  "temperature": 35.2,
  "humidity": 78,
  "vibration": 0.4,
  "strain_ue": 185,
  "acoustic_emission_db": 62
}`}
                </pre>
              </div>
            </div>
          </motion.div>
        )}

        {/* Satellite Imagery Panel */}
        {activeTab === "satellite" && (
          <motion.div key="satellite" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="grid gap-4 lg:grid-cols-2">
            <form onSubmit={handleSatelliteIngest} className="glass-md rounded-xl border border-white/[0.06] p-6 space-y-4">
              <h2 className="type-label text-purple-300">Satellite Imagery Ingestion</h2>
              <label className="grid gap-1 type-small text-white/70">
                Tenant ID
                <input className="data-surface w-full px-4 py-2.5 rounded-lg text-xs" value={satTenantId}
                  onChange={(e) => setSatTenantId(e.target.value)} placeholder="tenant-001" required />
              </label>
              <label className="grid gap-1 type-small text-white/70">
                Region
                <select className="data-surface w-full px-4 py-2.5 rounded-lg text-xs" value={satRegion}
                  onChange={(e) => setSatRegion(e.target.value)}>
                  <option value="mumbai_coastal">Mumbai Coastal</option>
                  <option value="pune_inland">Pune Inland</option>
                  <option value="nagpur_inland">Nagpur Inland</option>
                  <option value="kolhapur_inland">Kolhapur Inland</option>
                  <option value="arabian_sea">Arabian Sea</option>
                  <option value="gulf_of_khambhat">Gulf of Khambhat</option>
                </select>
              </label>
              <label className="grid gap-1 type-small text-white/70">
                Imagery Source
                <select className="data-surface w-full px-4 py-2.5 rounded-lg text-xs" value={satSource}
                  onChange={(e) => setSatSource(e.target.value)}>
                  <option value="sentinel-2">Sentinel-2 (ESA)</option>
                  <option value="landsat-8">Landsat 8 (USGS)</option>
                  <option value="maxar">Maxar WorldView</option>
                  <option value="planetscope">PlanetScope</option>
                </select>
              </label>
              <CorrosionButton type="submit" disabled={loading} className="w-full">
                {loading ? "Processing..." : "Ingest Satellite Imagery"}
              </CorrosionButton>
            </form>

            <div className="space-y-3">
              {!satResult && !loading && (
          <EmptyState
            title="No Satellite Data Yet"
            description="Submit a satellite imagery request above to analyze environmental conditions."
            illustration="data"
          />
        )}
        {satResult && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="glass-sm rounded-xl border border-emerald-500/20 p-5">
                  <h3 className="type-body-sm font-semibold text-emerald-400">Imagery Ingested</h3>
                  <div className="mt-3 space-y-2 type-body-sm text-white/80">
                    <p><span className="text-white/50">Tenant:</span> {satResult.tenant_id}</p>
                    <p><span className="text-white/50">Region:</span> {satResult.region}</p>
                    <p><span className="text-white/50">Status:</span> <span className="inline-flex items-center rounded-full border border-purple-500/30 bg-purple-500/10 px-2 py-0.5 type-label font-mono font-bold uppercase tracking-wider text-purple-300">{satResult.status}</span></p>
                  </div>
                </motion.div>
              )}
              <div className="glass-sm rounded-xl border border-white/[0.04] p-4">
                <p className="type-label text-white/50">Supported Sources</p>
                <div className="mt-2 grid sm:grid-cols-2 gap-2 text-xs text-white/70">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.06] p-2"><Satellite className="w-3.5 h-3.5 text-purple-400" /> Sentinel-2 — 10m</span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.06] p-2"><Satellite className="w-3.5 h-3.5 text-purple-400" /> Landsat 8 — 30m</span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.06] p-2"><Satellite className="w-3.5 h-3.5 text-purple-400" /> Maxar — 0.3m</span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.06] p-2"><Satellite className="w-3.5 h-3.5 text-purple-400" /> PlanetScope — 3m</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Risk Atlas Panel */}
        {activeTab === "atlas" && (
          <motion.div key="atlas" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="grid gap-4 lg:grid-cols-2">
            <form className="glass-md rounded-xl border border-white/[0.06] p-6 space-y-4"
              onSubmit={(e) => { e.preventDefault(); void handleAtlasGenerate(e); }}>
              <h2 className="type-label text-orange-300">Risk Atlas — Generate Overlay</h2>
              <label className="grid gap-1 type-small text-white/70">
                Tenant ID
                <input className="data-surface w-full px-4 py-2.5 rounded-lg text-xs" value={atlasTenantId}
                  onChange={(e) => setAtlasTenantId(e.target.value)} placeholder="tenant-001" required />
              </label>
              <label className="grid gap-1 type-small text-white/70">
                Region
                <select className="data-surface w-full px-4 py-2.5 rounded-lg text-xs" value={atlasRegion}
                  onChange={(e) => setAtlasRegion(e.target.value)}>
                  <option value="arabian_sea">Arabian Sea</option>
                  <option value="mumbai_coastal">Mumbai Coastal</option>
                  <option value="pune_inland">Pune Inland</option>
                  <option value="nagpur_inland">Nagpur Inland</option>
                  <option value="gulf_of_khambhat">Gulf of Khambhat</option>
                </select>
              </label>
              <label className="grid gap-1 type-small text-white/70">
                Export Type
                <select className="data-surface w-full px-4 py-2.5 rounded-lg text-xs" value={atlasExportType}
                  onChange={(e) => setAtlasExportType(e.target.value as "pdf" | "map_snapshot" | "mp4")}>
                  <option value="map_snapshot">Map Snapshot</option>
                  <option value="pdf">PDF Report</option>
                  <option value="mp4">Video (MP4)</option>
                </select>
              </label>
              <div className="flex gap-2">
                <CorrosionButton type="submit" disabled={loading}>
                  {loading ? "Generating..." : "Generate Atlas"}
                </CorrosionButton>
                <CorrosionButton type="button" variant="neutral" glow={false} disabled={loading}
                  onClick={() => void handleAtlasExport()}>
                  Export
                </CorrosionButton>
              </div>
            </form>

            <div className="space-y-3">
              {!atlasGenerateResult && !loading && (
          <EmptyState
            title="No Risk Atlas Generated"
            description="Generate a risk atlas above to visualize corrosion hotspots."
            illustration="default"
          />
        )}
        {atlasGenerateResult && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="glass-sm rounded-xl border border-emerald-500/20 p-5">
                  <h3 className="type-body-sm font-semibold text-emerald-400">Atlas Generated</h3>
                  <div className="mt-3 space-y-2 type-body-sm text-white/80">
                    <p><span className="text-white/50">Tenant:</span> {atlasGenerateResult.tenant_id}</p>
                    <p><span className="text-white/50">Region:</span> {atlasGenerateResult.region}</p>
                    <p><span className="text-white/50">Status:</span> <span className="inline-flex items-center rounded-full border border-orange-500/30 bg-orange-500/10 px-2 py-0.5 type-label font-mono font-bold uppercase tracking-wider text-orange-300">{atlasGenerateResult.status}</span></p>
                    <p><span className="text-white/50">Overlay:</span> {atlasGenerateResult.atlas}</p>
                  </div>
                </motion.div>
              )}
              {atlasExportResult && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="glass-sm rounded-xl border border-emerald-500/20 p-5">
                  <h3 className="type-body-sm font-semibold text-emerald-400">Exported</h3>
                  <div className="mt-3 space-y-2 type-body-sm text-white/80">
                    <p><span className="text-white/50">Type:</span> {atlasExportResult.export_type}</p>
                    <p><span className="text-white/50">Status:</span> <span className="inline-flex items-center rounded-full border border-purple-500/30 bg-purple-500/10 px-2 py-0.5 type-label font-mono font-bold uppercase tracking-wider text-purple-300">{atlasExportResult.status}</span></p>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}

        {/* Maintenance Scheduler Panel */}
        {activeTab === "maintenance" && (
          <motion.div key="maintenance" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="grid gap-4 lg:grid-cols-2">
            <form onSubmit={handleMaintenanceSchedule} className="glass-md rounded-xl border border-white/[0.06] p-6 space-y-4">
              <h2 className="type-label text-emerald-300">Predictive Maintenance Scheduler</h2>
              <label className="grid gap-1 type-small text-white/70">
                Tenant ID
                <input className="data-surface w-full px-4 py-2.5 rounded-lg text-xs" value={maintTenantId}
                  onChange={(e) => setMaintTenantId(e.target.value)} placeholder="tenant-001" required />
              </label>
              <label className="grid gap-1 type-small text-white/70">
                Asset ID
                <input className="data-surface w-full px-4 py-2.5 rounded-lg text-xs" value={maintAssetId}
                  onChange={(e) => setMaintAssetId(e.target.value)} placeholder="asset-mumbai-bridge-01" required />
              </label>
              <label className="grid gap-1 type-small text-white/70">
                Risk Score
                <div className="flex items-center gap-3">
                  <input type="range" min={0} max={100} value={maintRiskScore}
                    onChange={(e) => setMaintRiskScore(Number(e.target.value))}
                    className="w-full accent-accent" />
                  <span className="min-w-[3rem] font-mono text-lg text-accent">{maintRiskScore}</span>
                </div>
                <div className="flex justify-between type-small text-white/40">
                  <span>Low Risk</span><span>Critical</span>
                </div>
              </label>
              <CorrosionButton type="submit" disabled={loading} className="w-full">
                {loading ? "Scheduling..." : "Schedule Maintenance"}
              </CorrosionButton>
            </form>

            <div className="space-y-3">
              {!maintResult && !loading && (
          <EmptyState
            title="No Maintenance Schedule"
            description="Schedule maintenance above to create an inspection plan."
            illustration="simulations"
          />
        )}
        {maintResult && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="glass-sm rounded-xl border border-emerald-500/20 p-5">
                  <h3 className="type-body-sm font-semibold text-emerald-400">Maintenance Scheduled</h3>
                  <div className="mt-3 space-y-2 type-body-sm text-white/80">
                    <p><span className="text-white/50">Tenant:</span> {maintResult.tenant_id}</p>
                    <p><span className="text-white/50">Asset:</span> {maintResult.asset_id}</p>
                    <p><span className="text-white/50">Recommendation:</span></p>
                    <p className="rounded-lg border border-accent/20 bg-accent/5 p-3 text-accent/90">{maintResult.recommendation}</p>
                  </div>
                </motion.div>
              )}
              <div className="glass-sm rounded-xl border border-white/[0.04] p-4">
                <p className="type-label text-white/50">Risk Threshold Guide</p>
                <div className="mt-2 space-y-1 type-small text-white/70">
                  <p className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-400" /> 0-25: Routine monitoring</p>
                  <p className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-amber-400" /> 26-50: Scheduled inspection</p>
                  <p className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-orange-400" /> 51-75: Near-term intervention</p>
                  <p className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-red-400" /> 76-100: Immediate action</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>
    </LayoutShell>
  );
}
