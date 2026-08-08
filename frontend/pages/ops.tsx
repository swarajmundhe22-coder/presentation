import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";

import { CorrosionButton } from "../components/ui";
import { LayoutShell } from "../components/LayoutShell";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.1 } }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20, filter: "blur(4px)" },
  visible: {
    opacity: 1, y: 0, filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] }
  }
};

type PipelineStatus = "healthy" | "degraded" | "down";
type PipelineStage = {
  name: string;
  status: PipelineStatus;
  latency_ms: number;
  lastRun: string;
  description: string;
};

export default function OpsPage() {
  const [pipelineHealth, setPipelineHealth] = useState<PipelineStage[]>([]);
  const [selectedStage, setSelectedStage] = useState<string | null>(null);

  useEffect(() => {
    setPipelineHealth([
      { name: "API Gateway", status: "healthy", latency_ms: 12, lastRun: "2s ago", description: "REST API request routing and rate limiting" },
      { name: "Auth Service", status: "healthy", latency_ms: 8, lastRun: "1s ago", description: "JWT token validation and session management" },
      { name: "Simulation Engine", status: "healthy", latency_ms: 145, lastRun: "30s ago", description: "Corrosion model computation pipeline" },
      { name: "Database Read", status: "healthy", latency_ms: 3, lastRun: "1s ago", description: "SQLite read operations and caching" },
      { name: "Database Write", status: "degraded", latency_ms: 87, lastRun: "45s ago", description: "Write-ahead log and commit operations" },
      { name: "Export Pipeline", status: "healthy", latency_ms: 230, lastRun: "2m ago", description: "PDF/JSON/XML report generation" },
      { name: "Intelligence Feed", status: "healthy", latency_ms: 18, lastRun: "10s ago", description: "IoT and satellite data ingestion" },
      { name: "Webhook Dispatcher", status: "down", latency_ms: 0, lastRun: "5m ago", description: "External webhook delivery and retry" }
    ]);
  }, []);

  const statusColor = (status: PipelineStatus) => {
    if (status === "healthy") return "bg-emerald-400";
    if (status === "degraded") return "bg-amber-400";
    return "bg-red-400";
  };

  const statusLabel = (status: PipelineStatus) => {
    if (status === "healthy") return "Operational";
    if (status === "degraded") return "Degraded";
    return "Down";
  };

  const statusAccent = (status: PipelineStatus) => {
    if (status === "healthy") return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    if (status === "degraded") return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    return "border-red-500/30 bg-red-500/10 text-red-300";
  };

  const overallStatus: PipelineStatus = pipelineHealth.some(s => s.status === "down") ? "down"
    : pipelineHealth.some(s => s.status === "degraded") ? "degraded" : "healthy";

  return (
    <LayoutShell
      title="Operations Pipeline"
      subtitle="Real-time monitoring of GIFIP service health, pipeline latency, and system reliability metrics."
    >
      <motion.div variants={containerVariants} initial="hidden" animate="visible">
        {/* Hero Header */}
        <motion.div variants={itemVariants} className="glass-illuminated mb-6 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <span className={`flex h-3 w-3 rounded-full ${statusColor(overallStatus)} shadow-[0_0_12px_rgba(var(--status-glow))]`} style={{ "--status-glow": overallStatus === "healthy" ? "52,211,153" : overallStatus === "degraded" ? "251,191,36" : "248,113,113" } as React.CSSProperties} />
            <p className="type-label">System: {statusLabel(overallStatus).toUpperCase()}</p>
          </div>
          <h2 className="mission-header mb-2">Operational status at a glance.</h2>
          <p className="type-body-sm text-white/40 max-w-2xl">
            Monitor pipeline health, track latency anomalies, and ensure service reliability across the GIFIP infrastructure.
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Real-time latency tracking</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Auto-remediation active</span>
          </div>
        </motion.div>

        {/* Status Overview Cards */}
        <motion.div variants={itemVariants} className="mb-6 grid sm:grid-cols-3 gap-3">
          <div className="glass-illuminated rounded-xl px-5 py-4 text-center">
            <p className="type-label text-white/50">Uptime</p>
            <p className="mission-value text-emerald-400 mt-1">99.97%</p>
            <p className="type-small text-white/40">Last 30 days</p>
          </div>
          <div className="glass-illuminated rounded-xl px-5 py-4 text-center">
            <p className="type-label text-white/50">Avg Latency</p>
            <p className="mission-value text-accent mt-1">63ms</p>
            <p className="type-small text-white/40">Across all services</p>
          </div>
          <div className="glass-illuminated rounded-xl px-5 py-4 text-center">
            <p className="type-label text-white/50">Requests/min</p>
            <p className="mission-value text-blue-300 mt-1">1,247</p>
            <p className="type-small text-white/40">24h rolling avg</p>
          </div>
        </motion.div>

        {/* Pipeline Stages */}
        <motion.div variants={itemVariants} className="grid gap-2">
          {pipelineHealth.map((stage, index) => (
            <motion.div
              key={stage.name}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className={`glass-md group cursor-pointer rounded-xl border border-white/[0.06] px-5 py-4 transition-all duration-200 hover:border-accent/30 ${selectedStage === stage.name ? "border-accent/50" : ""}`}
              onClick={() => setSelectedStage(selectedStage === stage.name ? null : stage.name)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`h-2.5 w-2.5 rounded-full ${statusColor(stage.status)}`} />
                  <div>
                    <p className="type-body-sm font-semibold text-white">{stage.name}</p>
                    <p className="type-small text-white/50">{stage.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 type-small text-white/60">
                  <span className="font-mono">{stage.latency_ms}ms</span>
                  <span className="hidden sm:inline">{stage.lastRun}</span>
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 type-label font-mono font-bold uppercase tracking-wider ${statusAccent(stage.status)}`}>
                    {statusLabel(stage.status)}
                  </span>
                </div>
              </div>
              {selectedStage === stage.name && (
                <motion.div initial={{ opacity: 0, height: 0 }} whileInView={{ opacity: 1, height: "auto" }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-3 grid sm:grid-cols-3 gap-3 border-t border-white/[0.06] pt-3 type-small">
                  <div>
                    <p className="text-white/50">Avg Latency</p>
                    <p className="font-mono text-accent">{stage.latency_ms}ms</p>
                  </div>
                  <div>
                    <p className="text-white/50">Last Check</p>
                    <p className="text-white/70">{stage.lastRun}</p>
                  </div>
                  <div>
                    <p className="text-white/50">Status</p>
                    <p className="text-white/70 capitalize">{statusLabel(stage.status)}</p>
                  </div>
                </motion.div>
              )}
            </motion.div>
          ))}
        </motion.div>

        {/* Quick Actions */}
        <motion.div variants={itemVariants} className="mt-6 glass-md rounded-xl border border-white/[0.06] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="type-body-sm font-semibold text-white">System Actions</p>
              <p className="type-small text-white/50">Maintenance windows and diagnostic tools</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <CorrosionButton variant="neutral" glow={false} size="sm">Run Diagnostics</CorrosionButton>
              <CorrosionButton variant="neutral" glow={false} size="sm">View Logs</CorrosionButton>
              <CorrosionButton variant="neutral" glow={false} size="sm">Restart Service</CorrosionButton>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </LayoutShell>
  );
}
