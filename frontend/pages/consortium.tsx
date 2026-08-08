import { FormEvent, useEffect, useState } from "react";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";

import { CorrosionButton } from "../components/ui";
import { LayoutShell } from "../components/LayoutShell";
import { useApi } from "../hooks/useApi";
import { ConsortiumDashboardResponse, ConsortiumMembershipResponse } from "../types/domain";
import { EmptyState } from "../components/ui-states";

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

export default function ConsortiumPage() {
  const { run, loading, error } = useApi();
  const [tenantId, setTenantId] = useState("");
  const [action, setAction] = useState<"join" | "upgrade" | "downgrade">("join");
  const [membership, setMembership] = useState<ConsortiumMembershipResponse | null>(null);
  const [dashboard, setDashboard] = useState<ConsortiumDashboardResponse | null>(null);
  const [activeTab, setActiveTab] = useState<"manage" | "dashboard">("manage");

  async function handleManage(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await run<ConsortiumMembershipResponse>("/consortium/manage", {
        method: "POST",
        body: JSON.stringify({ tenant_id: tenantId, action })
      });
      setMembership(res);
    } catch { /* handled by useApi */ }
  }

  async function handleLoadDashboard() {
    if (!tenantId) return;
    try {
      const res = await run<ConsortiumDashboardResponse>(`/consortium/dashboard?tenant_id=${encodeURIComponent(tenantId)}`);
      setDashboard(res);
    } catch { /* handled by useApi */ }
  }

  useEffect(() => { if (tenantId) handleLoadDashboard(); }, [tenantId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <LayoutShell
      title="Consortium Operations"
      subtitle="Manage consortium membership, access tier governance, and monitor collaborative intelligence metrics."
    >
      <motion.div variants={containerVariants} initial="hidden" animate="visible">
        {/* Hero Header */}
        <motion.div variants={itemVariants} className="glass-illuminated mb-6 rounded-xl p-6">
          <p className="type-label mb-1">Collaborative Intelligence</p>
          <h2 className="mission-header mb-2">Sovereign data shared across the consortium network.</h2>
          <p className="type-body-sm text-white/40 max-w-2xl">
            Access tiered governance, collaborative risk intelligence, and cross-tenant foresight analytics.
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Consortium network active</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Foresight index tracking</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Governance compliance verified</span>
          </div>
        </motion.div>

        {error && (
          <motion.div initial={{ opacity: 0, y: -10 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="mb-4 rounded-xl border border-red-500/20 bg-red-500/[0.04] p-4 type-body-sm text-red-300/80">{error}</motion.div>
        )}

        {/* Tabs */}
        <motion.div variants={itemVariants} className="mb-4 flex gap-2">
          {(["manage" as const, "dashboard" as const]).map((tab) => (
            <button key={tab} type="button" onClick={() => setActiveTab(tab)}
              className={`px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] transition-all duration-300 rounded-lg ${
                activeTab === tab
                  ? "bg-purple-500/20 border border-purple-500/30 text-purple-300"
                  : "inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] text-xs font-mono font-bold text-white/80 hover:bg-white/[0.1] hover:border-white/[0.15] transition-all"
              }`}>
              {tab === "manage" ? "Manage Membership" : "Consortium Dashboard"}
            </button>
          ))}
        </motion.div>

        {activeTab === "manage" && (
          <motion.div key="manage" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35 }} className="grid gap-4 lg:grid-cols-2">
            <form onSubmit={handleManage} className="glass-md rounded-xl border border-white/[0.06] p-6 space-y-4">
              <h2 className="type-label text-purple-300">Membership Management</h2>
              <label className="grid gap-1 type-small text-white/70">
                Tenant ID
                <input className="data-surface w-full px-4 py-2.5 rounded-lg text-xs" value={tenantId}
                  onChange={(e) => setTenantId(e.target.value)} placeholder="tenant-001" required />
              </label>
              <label className="grid gap-1 type-small text-white/70">
                Action
                <select className="data-surface w-full px-4 py-2.5 rounded-lg text-xs"
                  value={action} onChange={(e) => setAction(e.target.value as "join" | "upgrade" | "downgrade")}>
                  <option value="join">Join Consortium</option>
                  <option value="upgrade">Upgrade Tier</option>
                  <option value="downgrade">Downgrade Tier</option>
                </select>
              </label>
              <CorrosionButton type="submit" disabled={loading} className="w-full">
                {loading ? "Processing..." : "Submit Request"}
              </CorrosionButton>
            </form>
            <div className="space-y-3">
              {membership && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="glass-sm rounded-xl border border-emerald-500/20 p-5">
                  <h3 className="type-body-sm font-semibold text-emerald-400">Membership Updated</h3>
                  <div className="mt-3 space-y-2 type-body-sm text-white/80">
                    <p><span className="text-white/50">Tier:</span> <span className="inline-flex items-center rounded-full border border-purple-500/30 bg-purple-500/10 px-2 py-0.5 type-label font-mono font-bold uppercase tracking-wider text-purple-300">{membership.tier}</span></p>
                    <p><span className="text-white/50">Status:</span> <span className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 type-label font-mono font-bold uppercase tracking-wider text-blue-300">{membership.status}</span></p>
                    <p><span className="text-white/50">Joined:</span> {new Date(membership.created_at).toLocaleDateString()}</p>
                  </div>
                </motion.div>
              )}
              <div className="glass-sm rounded-xl border border-white/[0.04] p-4">
                <p className="type-label text-white/50">Consortium Tiers</p>
                <div className="mt-2 space-y-1 type-small text-white/70">
                  <p className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Standard — Basic risk sharing</p>
                  <p className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-accent" /> Professional — Advanced analytics</p>
                  <p className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-purple-400" /> Enterprise — Full governance + voting</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === "dashboard" && (
          <motion.div key="dashboard" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35 }} className="space-y-4">
            {dashboard ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <motion.div className="glass-illuminated rounded-xl px-5 py-4" variants={itemVariants}>
                  <p className="type-label text-white/50">Current Tier</p>
                  <p className="mission-value text-white mt-1">{dashboard.tier}</p>
                </motion.div>
                <motion.div className="glass-illuminated rounded-xl px-5 py-4" variants={itemVariants}>
                  <p className="type-label text-white/50">Compliance Status</p>
                  <p className="mission-value text-white mt-1"><span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-mono font-bold uppercase tracking-wider ${dashboard.compliance_status === "compliant" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-red-500/30 bg-red-500/10 text-red-300"}`}>{dashboard.compliance_status}</span></p>
                </motion.div>
                <motion.div className="glass-illuminated rounded-xl px-5 py-4" variants={itemVariants}>
                  <p className="type-label text-white/50">Foresight Index</p>
                  <p className="mission-value text-accent mt-1">{dashboard.foresight_index.toFixed(1)}</p>
                </motion.div>
                <motion.div className="glass-illuminated rounded-xl px-5 py-4" variants={itemVariants}>
                  <p className="type-label text-white/50">Voting Enabled</p>
                  <p className="mission-value text-white mt-1">{dashboard.consortium_voting_enabled ? "Yes" : "No"}</p>
                </motion.div>
                <motion.div className="glass-illuminated rounded-xl px-5 py-4" variants={itemVariants}>
                  <p className="type-label text-white/50">Active Dossiers (30d)</p>
                  <p className="mission-value text-purple-300 mt-1">{dashboard.active_dossiers_30d}</p>
                </motion.div>
                <motion.div className="glass-illuminated rounded-xl px-5 py-4" variants={itemVariants}>
                  <p className="type-label text-white/50">Active Decks (30d)</p>
                  <p className="mission-value text-red-300 mt-1">{dashboard.active_decks_30d}</p>
                </motion.div>
              </div>
            ) : (
              <EmptyState
        title="No Consortium Data"
        description="Enter a Tenant ID above and load the dashboard to see consortium metrics."
        illustration="default"
        primaryAction={{ label: "Load Dashboard", onClick: () => handleLoadDashboard() }}
      />
            )}
          </motion.div>
        )}
      </motion.div>
    </LayoutShell>
  );
}
