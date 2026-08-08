import Link from "next/link";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";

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

const capabilityScenes = [
  {
    title: "Predictive Intelligence",
    detail: "Translate degradation signals into foresight with explainable simulation models and confidence views.",
    accent: "border-blue-500/20 bg-blue-500/5"
  },
  {
    title: "Simulation Direction",
    detail: "Run scenario sequences with material, climate, and intervention controls in one cinematic command lane.",
    accent: "border-purple-500/20 bg-purple-500/5"
  },
  {
    title: "Cinematic UX Systems",
    detail: "Build mission-grade interfaces where narrative pacing and decision context move together.",
    accent: "border-orange-500/20 bg-orange-500/5"
  },
  {
    title: "Governance Readiness",
    detail: "Deliver audit-safe traces, approvals, and report outputs for executive and engineering stakeholders.",
    accent: "border-emerald-500/20 bg-emerald-500/5"
  },
];

export default function ExpertisePage() {
  return (
    <LayoutShell
      title="Expertise"
      subtitle="Strategy, creative systems, and technical execution revealed as cinematic production scenes."
    >
      <motion.div variants={containerVariants} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}>
        {/* Capabilities */}
        <div className="grid gap-4 lg:grid-cols-[1.02fr_0.98fr] mb-6">
          <motion.div variants={itemVariants} className="glass-illuminated rounded-xl p-6 md:p-7">
            <p className="type-label mb-1">Production Storyboard</p>
            <h2 className="mission-header mb-2">Capabilities presented as scenes, not static blocks.</h2>
            <p className="type-body-sm text-white/50 mb-4">
              Each capability enters with measured pacing and layered context, so teams read strategy and execution as one motion narrative.
            </p>
            <ol className="space-y-3">
              <li className="flex items-start gap-3 p-3 rounded-lg border border-accent/20 bg-accent/5 card-lift">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/10 font-mono text-xs font-bold text-accent">01</span>
                <p className="type-body-sm text-white/70">Strategic framing sets constraints, outcomes, and risk tolerance.</p>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-lg border border-purple-500/20 bg-purple-500/5 card-lift">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-500/10 font-mono text-xs font-bold text-purple-300">02</span>
                <p className="type-body-sm text-white/70">Creative direction transforms complexity into clear story-driven interfaces.</p>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-lg border border-orange-500/20 bg-orange-500/5 card-lift">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 font-mono text-xs font-bold text-orange-300">03</span>
                <p className="type-body-sm text-white/70">Technical production operationalizes data into reliable decision systems.</p>
              </li>
            </ol>
          </motion.div>

          <div className="space-y-3">
            {capabilityScenes.map((scene) => (
              <motion.div key={scene.title} variants={itemVariants} className={`glass-md rounded-xl border ${scene.accent} p-5 transition-all duration-300 hover:border-accent/30 card-lift`}>
                <p className="type-label">Capability</p>
                <h3 className="mission-header text-lg mt-1">{scene.title}</h3>
                <p className="type-body-sm text-white/50 mt-1">{scene.detail}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Expertise Grid */}
        <motion.div variants={itemVariants} className="glass-illuminated rounded-xl p-6 mb-6">
          <p className="type-label mb-1">Expertise Grid</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mt-3">
            <Link href="/simulations" className="glass-sm group rounded-xl border border-white/[0.06] p-5 transition-all duration-300 hover:border-accent/30 hover:bg-white/[0.04] card-lift">
              <h3 className="type-body-sm font-bold text-white">Strategy</h3>
              <p className="type-small text-white/50 mt-1">Roadmap architecture for predictive programs and portfolio-level value capture.</p>
            </Link>
            <Link href="/dashboard" className="glass-sm group rounded-xl border border-white/[0.06] p-5 transition-all duration-300 hover:border-accent/30 hover:bg-white/[0.04] card-lift">
              <h3 className="type-body-sm font-bold text-white">Creative</h3>
              <p className="type-small text-white/50 mt-1">Narrative-grade visual language with cinematic pacing and motion discipline.</p>
            </Link>
            <Link href="/visualization/mission-control" className="glass-sm group rounded-xl border border-white/[0.06] p-5 transition-all duration-300 hover:border-accent/30 hover:bg-white/[0.04] card-lift">
              <h3 className="type-body-sm font-bold text-white">Tech</h3>
              <p className="type-small text-white/50 mt-1">High-fidelity implementation across data, interaction, and visualization layers.</p>
            </Link>
            <Link href="/admin/governance" className="glass-sm group rounded-xl border border-white/[0.06] p-5 transition-all duration-300 hover:border-accent/30 hover:bg-white/[0.04] card-lift">
              <h3 className="type-body-sm font-bold text-white">Production</h3>
              <p className="type-small text-white/50 mt-1">Reliable delivery with governance, resilience, and repeatable deployment standards.</p>
            </Link>
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div variants={itemVariants} className="glass-telemetry rounded-xl p-6">
          <p className="type-label mb-1">Next Scene</p>
          <h2 className="mission-header mb-2">Move from capability to proof.</h2>
          <p className="type-body-sm text-white/40 mb-4">Continue into the credibility sequence to review milestones, recognition points, and roadmap confidence signals.</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/credibility" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent/20 border border-accent/30 text-xs font-mono font-bold text-accent hover:bg-accent/30 transition-all">Open Credibility Scene</Link>
            <Link href="/" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Back To Identity</Link>
          </div>
        </motion.div>
      </motion.div>
    </LayoutShell>
  );
}
