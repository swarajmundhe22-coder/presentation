import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus, Globe, Droplets, Thermometer, Beaker,
  ArrowLeft, ArrowRight, FlaskConical, MapPin,
  Layers
} from "lucide-react";
import { LayoutShell } from "../components/LayoutShell";
import { SkeletonCard, EmptyState } from "../components/ui-states";
import { CorrosionButton, CorrosionInput } from "../components/ui";
import { useApi } from "../hooks/useApi";
import { EnvironmentProfile, PaginatedResponse } from "../types/domain";
import { buildQueryString } from "../utils/query";
import { MOCK_ENVIRONMENTS } from "../data/mockData";

const ITEMS_PER_PAGE = 6;

export default function EnvironmentsPage() {
  const { run } = useApi();
  const [allEnvironments, setAllEnvironments] = useState<EnvironmentProfile[]>(MOCK_ENVIRONMENTS);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [useMockData, setUseMockData] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const totalPages = Math.ceil(allEnvironments.length / ITEMS_PER_PAGE);
  const paginatedItems = allEnvironments.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const data = await run<PaginatedResponse<EnvironmentProfile>>(
          `/environment${buildQueryString({ page: 1, page_size: 100 })}`
        );
        if (!active) return;
        if (data.items.length > 0) { setAllEnvironments(data.items); }
        else { setUseMockData(true); }
      } catch { if (!active) return; setUseMockData(true); }
    }
    void loadData();
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const created = await run<EnvironmentProfile>("/environment", {
        method: "POST",
        body: JSON.stringify({ profile_name: profileName, temperature_c: 25, relative_humidity_pct: 70, chloride_ppm: 200, ph: 7, dissolved_oxygen_mg_l: 7 }),
      });
      setAllEnvironments(prev => [created, ...prev]);
      setProfileName(""); setShowCreate(false);
      setSuccessMsg(`Environment "${profileName}" created successfully.`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch {
      const mockNew: EnvironmentProfile = {
        id: `env-mock-${Date.now()}`, profile_name: profileName,
        temperature_c: 25, relative_humidity_pct: 70, chloride_ppm: 200, ph: 7, dissolved_oxygen_mg_l: 7,
        created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      };
      setAllEnvironments(prev => [mockNew, ...prev]);
      setProfileName(""); setShowCreate(false);
      setSuccessMsg(`Environment "${profileName}" created (offline mode).`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } finally { setLoading(false); }
  }

  return (
    <LayoutShell
      title="Environment Profiles"
      subtitle="Model operating chemistry and corrosive exposure context."
    >
      <div className="space-y-5">
        {/* Demo notice */}
        {useMockData && (
          <motion.div initial={{ opacity: 0, y: -8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="glass-md px-5 py-3 flex items-center gap-3 border-amber-500/20">
            <Globe className="w-4 h-4 text-amber-300 shrink-0" />
            <p className="type-body-sm text-secondary">
              <span className="text-amber-300 font-semibold">Demo Data</span> — {allEnvironments.length} sample environment profiles. <Link href="/auth/login" className="text-accent hover:text-accent/80 ml-1 font-medium">Sign in</Link> to manage real environment data.
            </p>
          </motion.div>
        )}

        {successMsg && (
          <motion.div initial={{ opacity: 0, y: -8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="glass-md px-4 py-3 text-sm text-emerald-300/90 border-emerald-500/20">{successMsg}</motion.div>
        )}

        {/* Header + Create button */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-blue/10 border border-blue/20">
              <Layers className="w-4 h-4 text-blue" />
            </div>
            <div>
              <span className="type-label font-bold text-white/70">Profile Registry</span>
              <p className="type-meta text-tertiary">{allEnvironments.length} profiles registered</p>
            </div>
          </div>
          <CorrosionButton variant="cathode" size="sm" glow onClick={() => setShowCreate(!showCreate)} icon={<Plus className="w-3.5 h-3.5" />}>
            Add Environment
          </CorrosionButton>
        </div>

        {/* Create form */}
        {showCreate && (
          <motion.form initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit}
            className="glass-illuminated p-6 space-y-4">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 border border-accent/20">
                <Globe className="w-4 h-4 text-accent" />
              </div>
              <div>
                <h3 className="type-h5 !mb-0">New Environment Profile</h3>
                <p className="type-small text-tertiary font-mono mt-0.5">Define chemistry baselines for corrosion modeling</p>
              </div>
            </div>
            <div>
              <label className="type-meta text-tertiary block mb-1.5">Profile Name</label>
              <CorrosionInput label="Profile Name" value={profileName} onChange={(val) => setProfileName(val)} placeholder="e.g. Marine Coastal Zone — Chennai" required />
            </div>
            <p className="type-small text-tertiary font-mono">Default chemistry: 25°C, 70% RH, 200 ppm Cl, pH 7, 7 mg/L O₂</p>
            <div className="flex justify-end gap-2">
              <CorrosionButton variant="neutral" size="sm" glow={false} onClick={() => setShowCreate(false)}>Cancel</CorrosionButton>
              <CorrosionButton variant="cathode" size="sm" glow type="submit" disabled={loading}>
                {loading ? "Saving..." : "Save Profile"}
              </CorrosionButton>
            </div>
          </motion.form>
        )}

        {error && <div className="glass-md p-4 text-sm text-red-300/80 border-red-500/20">{error}</div>}

        {/* Environment cards */}
        {paginatedItems.length === 0 ? (
          <EmptyState
              illustration="data"
              title="No Environments Found"
              description="No environment profiles match your current view. Create the first profile to get started."
              primaryAction={{ label: "Add Environment", onClick: () => setShowCreate(true) }}
            />
        ) : (
          <div className="grid gap-3">
            {paginatedItems.map((item, idx) => (
              <motion.div key={item.id}
                initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ delay: idx * 0.03 }}
                className="glass-telemetry p-5 group hover:border-accent/20 transition-all"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-blue/10 border border-blue/20 group-hover:border-accent/30 transition-colors">
                      <MapPin className="w-4 h-4 text-blue" />
                    </div>
                    <div>
                      <h3 className="type-body-sm font-semibold text-primary group-hover:text-accent transition-colors">{item.profile_name}</h3>
                      <p className="type-meta text-tertiary mt-0.5">Profile ID: {item.id}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 type-small text-tertiary font-mono">
                    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.04]">
                      <Thermometer className="w-3 h-3 text-orange-300" /> {item.temperature_c}°C
                    </span>
                    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.04]">
                      <Droplets className="w-3 h-3 text-cyan-400" /> {item.relative_humidity_pct}% RH
                    </span>
                    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.04]">
                      <Beaker className="w-3 h-3 text-purple-300" /> pH {item.ph}
                    </span>
                    <span className="text-white/30">Cl⁻ {item.chloride_ppm} ppm</span>
                    <span className="text-white/30">O₂ {item.dissolved_oxygen_mg_l} mg/L</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <span className="type-small text-tertiary font-mono">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
                <ArrowLeft className="w-3 h-3" /> Previous
              </button>
              <button type="button" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
                Next <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>
    </LayoutShell>
  );
}
