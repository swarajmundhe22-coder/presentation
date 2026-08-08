import { useState } from "react";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";

import { LayoutShell } from "../components/LayoutShell";
import { useApi } from "../hooks/useApi";
import type { BillingSubscribeResponse } from "../types/domain";
import { EmptyState, SkeletonCard } from "../components/ui-states";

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

const plans = [
  { name: "Starter", price: "Free", credits: "100 simulations/mo", features: ["Basic corrosion models", "5 materials", "3 environments", "PDF reports"], accent: "border-blue-500/30 bg-blue-500/10 text-blue-300" },
  { name: "Professional", price: "₹12,000/mo", credits: "1,000 simulations/mo", features: ["Advanced corrosion + fatigue", "All 69 materials", "10 environments", "All report formats", "Consortium access"], accent: "border-purple-500/30 bg-purple-500/10 text-purple-300" },
  { name: "Enterprise", price: "Custom", credits: "Unlimited", features: ["Full algorithm suite", "Custom calibration packs", "Unlimited environments", "Priority support", "On-premise deployment", "Dedicated engineer"], accent: "border-orange-500/30 bg-orange-500/10 text-orange-300" }
];

export default function BillingPage() {
  const { run, loading } = useApi();
  const [selectedPlan, setSelectedPlan] = useState<number | null>(null);
  const [tenantId, setTenantId] = useState("");
  const [billingResult, setBillingResult] = useState<BillingSubscribeResponse | null>(null);

  async function handleSelectPlan(index: number) {
    setSelectedPlan(index);
    if (!tenantId) return;
    try {
      const res = await run<BillingSubscribeResponse>("/billing/subscribe", {
        method: "POST",
        body: JSON.stringify({ tenant_id: tenantId, plan: plans[index].name.toLowerCase() })
      });
      setBillingResult(res);
    } catch { /* handled */ }
  }

  return (
    <LayoutShell
      title="Billing & Subscription"
      subtitle="Manage your GIFIP subscription tier, monitor usage credits, and review billing history."
    >
      <motion.div variants={containerVariants} initial="hidden" whileInView="visible" viewport={{ once: true }}>
        {/* Hero Header */}
        <motion.div variants={itemVariants} className="glass-illuminated mb-6 rounded-xl p-6">
          <p className="type-label mb-1">Subscription Command</p>
          <h2 className="mission-header mb-2">Choose your intelligence tier.</h2>
          <p className="type-body-sm text-white/40 max-w-2xl">Scale from basic corrosion screening to enterprise-grade infrastructure lifecycle management.</p>
          <div className="flex flex-wrap gap-2 mt-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Usage-based billing</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Auto-scaling credits</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Enterprise SLAs available</span>
          </div>
        </motion.div>

        {/* Tenant ID Input */}
        <motion.div variants={itemVariants} className="mb-4">
          <label className="flex items-center gap-3">
            <span className="type-body-sm text-white/70">Tenant ID:</span>
            <input className="data-surface max-w-xs flex-1 rounded-lg px-4 py-2.5 text-sm"
              value={tenantId} onChange={(e) => setTenantId(e.target.value)} placeholder="tenant-001" />
          </label>
        </motion.div>

        {/* Plan Cards */}        <motion.div variants={itemVariants} className="grid gap-4 md:grid-cols-3">
          {plans.map((plan, index) => (
            <motion.div key={plan.name}
              className={`glass-md group cursor-pointer rounded-xl border border-white/[0.06] p-5 flex flex-col hover:border-accent/30 card-lift ${selectedPlan === index ? "border-accent/50 ring-1 ring-accent/30" : ""}`} onClick={() => handleSelectPlan(index)}>
              <p className="type-label uppercase tracking-wider">{plan.name}</p>
              <p className="mission-value mt-1 text-white">{plan.price}</p>
              <p className="type-small text-white/60 mt-1">{plan.credits}</p>
              <div className="mt-4 flex-1 space-y-2">
                {plan.features.map((feature) => (
                  <p key={feature} className="flex items-center gap-2 type-small text-white/70">
                    <span className={`h-1.5 w-1.5 rounded-full ${selectedPlan === index ? "bg-accent" : "bg-white/20"}`} />
                    {feature}
                  </p>
                ))}
              </div>
              <button onClick={() => handleSelectPlan(index)}
                className={`mt-4 w-full py-2.5 text-xs font-bold uppercase tracking-[0.15em] transition-all rounded-lg ${
                  selectedPlan === index
                    ? "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent/20 border border-accent/30 text-xs font-mono font-bold text-accent hover:bg-accent/30 transition-all"
                    : "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all"
                }`}>
                {selectedPlan === index ? "Selected" : `Select ${plan.name}`}
              </button>
            </motion.div>
          ))}
        </motion.div>

        {loading ? (<SkeletonCard lines={4} className="mb-8" />) : (billingResult && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="mt-4 glass-sm rounded-xl border border-emerald-500/20 p-5">
            <h3 className="type-body-sm font-semibold text-emerald-400">Subscription Updated</h3>
            <pre className="mt-3 overflow-x-auto rounded bg-black/30 p-3 font-mono text-xs text-accent/80">
              {JSON.stringify(billingResult, null, 2)}
            </pre>
          </motion.div>
        ))}

        {/* Usage Meter */}
        <motion.div variants={itemVariants} className="mt-4 glass-md rounded-xl border border-white/[0.06] p-5">
          <h2 className="type-label mb-3">Current Usage</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <p className="type-label text-white/50">Simulations Used</p>
              <div className="mt-1 h-2 rounded-full bg-white/[0.06]">
                <div className="h-2 w-3/5 rounded-full bg-accent" />
              </div>
              <p className="type-small text-white/60 mt-1">342 / 1,000 this month</p>
            </div>
            <div>
              <p className="type-label text-white/50">Reports Generated</p>
              <div className="mt-1 h-2 rounded-full bg-white/[0.06]">
                <div className="h-2 w-2/5 rounded-full bg-purple-400" />
              </div>
              <p className="type-small text-white/60 mt-1">28 / 100 this month</p>
            </div>
            <div>
              <p className="type-label text-white/50">API Credits</p>
              <div className="mt-1 h-2 rounded-full bg-white/[0.06]">
                <div className="h-2 w-4/5 rounded-full bg-orange-400" />
              </div>
              <p className="type-small text-white/60 mt-1">4,210 / 10,000 this month</p>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </LayoutShell>
  );
}
