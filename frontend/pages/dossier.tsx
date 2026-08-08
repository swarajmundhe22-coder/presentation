import { FormEvent, useState } from "react";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";

import { LayoutShell } from "../components/LayoutShell";
import { CorrosionButton, CorrosionInput } from "../components/ui";
import { useApi } from "../hooks/useApi";
import { DossierGenerateResponse } from "../types/domain";
import { EmptyState, SkeletonCard } from "../components/ui-states";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.15 } }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20, filter: "blur(4px)" },
  visible: {
    opacity: 1, y: 0, filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] }
  }
};

const industryModules = [
  { value: "oil_and_gas", label: "Oil & Gas" },
  { value: "marine", label: "Marine & Offshore" },
  { value: "infrastructure", label: "Infrastructure & Civil" },
  { value: "chemical", label: "Chemical Processing" },
  { value: "power_generation", label: "Power Generation" },
  { value: "aerospace", label: "Aerospace & Defense" }
];

export default function DossierPage() {
  const { run, loading, error } = useApi();
  const [tenantId, setTenantId] = useState("");
  const [simulationId, setSimulationId] = useState("");
  const [format, setFormat] = useState<"pdf" | "json" | "xml">("pdf");
  const [industryModule, setIndustryModule] = useState("oil_and_gas");
  const [result, setResult] = useState<DossierGenerateResponse | null>(null);
  const [history, setHistory] = useState<DossierGenerateResponse[]>([]);

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await run<DossierGenerateResponse>("/dossier/generate", {
        method: "POST",
        body: JSON.stringify({ tenant_id: tenantId, simulation_id: simulationId, format, industry_module: industryModule })
      });
      setResult(res);
      setHistory((prev) => [res, ...prev].slice(0, 10));
    } catch { /* handled */ }
  }

  return (
    <LayoutShell
      title="Dossier Generation Engine"
      subtitle="Generate authoritative engineering dossiers in PDF, JSON, or XML format for compliance, audit, and stakeholder review."
    >
      <motion.div variants={containerVariants} initial="hidden" animate="visible">
        {/* Hero Header */}
        <motion.div variants={itemVariants} className="glass-illuminated mb-6 rounded-xl p-6">
          <p className="type-label mb-1">Document Command</p>
          <h2 className="mission-header mb-2">Corrosion intelligence archived into structured dossiers.</h2>
          <p className="type-body-sm text-white/40 max-w-2xl">
            Generate ISO-compliant technical dossiers with full corrosion analysis, risk classification, and engineering recommendations.
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Multi-format output engine</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Industry module templates</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Audit trail integrated</span>
          </div>
        </motion.div>

        {error && (
          <motion.div initial={{ opacity: 0, y: -10 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="mb-4 rounded-xl border border-red-500/20 bg-red-500/[0.04] p-4 type-body-sm text-red-300/80">{error}</motion.div>
        )}

        <motion.div variants={itemVariants} className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <form onSubmit={handleGenerate} className="glass-md rounded-xl border border-white/[0.06] p-6 space-y-4">
            <h2 className="type-label text-accent">Generate Dossier</h2>

            <CorrosionInput label="Tenant ID" value={tenantId} onChange={(val) => setTenantId(val)} placeholder="tenant-001" required />
            <CorrosionInput label="Simulation ID" value={simulationId} onChange={(val) => setSimulationId(val)} placeholder="sim-00000000-0000-0000-0000-000000000000" required />

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="grid gap-1 type-small text-white/70">
                Format
                <select className="data-surface w-full px-4 py-2.5 rounded-lg text-xs"
                  value={format} onChange={(e) => setFormat(e.target.value as "pdf" | "json" | "xml")}>
                  <option value="pdf">PDF (Portable Document)</option>
                  <option value="json">JSON (Machine Readable)</option>
                  <option value="xml">XML (Structured Data)</option>
                </select>
              </label>

              <label className="grid gap-1 type-small text-white/70">
                Industry Module
                <select className="data-surface w-full px-4 py-2.5 rounded-lg text-xs"
                  value={industryModule} onChange={(e) => setIndustryModule(e.target.value)}>
                  {industryModules.map((mod) => (
                    <option key={mod.value} value={mod.value}>{mod.label}</option>
                  ))}
                </select>
              </label>
            </div>

            <CorrosionButton variant="cathode" size="lg" glow type="submit" disabled={loading}>
              {loading ? "Generating Dossier..." : "Generate Dossier"}
            </CorrosionButton>
          </form>

        <div className="space-y-3">
          {!result && !loading && history.length <= 1 && (
            <EmptyState
              title="No Dossiers Yet"
              description="Generate your first dossier using the form on the left to get started."
              illustration="reports"
            />
          )}
          {result && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="glass-sm rounded-xl border border-emerald-500/20 p-5">
                <h3 className="type-body-sm font-semibold text-emerald-400">Dossier Generated</h3>
                <div className="mt-3 space-y-2 type-body-sm text-white/80">
                  <p><span className="text-white/50">ID:</span> {result.dossier_id}</p>
                  <p><span className="text-white/50">Format:</span> <span className="inline-flex items-center rounded-full border border-purple-500/30 bg-purple-500/10 px-2 py-0.5 type-label font-mono font-bold uppercase tracking-wider text-purple-300">{result.format}</span></p>
                  <p><span className="text-white/50">Module:</span> {result.industry_module}</p>
                  <p><span className="text-white/50">Status:</span> <span className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 type-label font-mono font-bold uppercase tracking-wider text-blue-300">{result.status}</span></p>
                  <p><span className="text-white/50">Artifact:</span></p>
                  <p className="break-all rounded-lg border border-accent/20 bg-accent/5 p-2 font-mono text-xs text-accent/80">{result.artifact_uri}</p>
                </div>
              </motion.div>
            )}

            {history.length > 1 && (
              <div className="glass-sm rounded-xl border border-white/[0.04] p-4">
                <p className="type-label text-white/50">Recent Dossiers</p>
                <div className="mt-2 space-y-1">
                  {history.slice(0, 5).map((entry) => (
                    <div key={entry.dossier_id} className="flex items-center justify-between rounded-lg border border-white/[0.06] p-2 type-small text-white/70">
                      <span className="font-mono">{entry.dossier_id.slice(0, 12)}...</span>
                      <span className="font-mono font-bold">{entry.format.toUpperCase()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </LayoutShell>
  );
}
