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

const milestones = [
  { year: "2026", title: "Platform Vision Initiated", detail: "Predictive Corrosion Modeling conceptualized as a predictive infrastructure cockpit." },
  { year: "2026", title: "Cinematic UX Layer Built", detail: "Scroll-driven mission narrative and route transition framework deployed." },
  { year: "2026", title: "OTP Security Stack Activated", detail: "Registration and mandatory login OTP flows validated through live SMTP delivery." },
];

export default function CredibilityPage() {
  return (
    <LayoutShell
      title="Credibility"
      subtitle="Milestones, recognition cues, and roadmap confidence delivered with deliberate cinematic pacing."
    >
      <motion.div variants={containerVariants} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}>
        {/* Milestone Timeline */}
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-[0.95fr_1.05fr] mb-6">
          <motion.div variants={itemVariants} className="glass-illuminated rounded-xl p-6">
            <p className="type-label mb-1">Reputation Layer</p>
            <h2 className="mission-header mb-2">Credibility is revealed as a timeline, not a claim.</h2>
            <p className="type-body-sm text-white/40 mb-4">
              Signals of trust appear in sequence, giving each milestone visual weight and contextual clarity.
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 type-label font-mono font-bold uppercase tracking-wider text-blue-300">Verified Build</span>
              <span className="inline-flex items-center rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 type-label font-mono font-bold uppercase tracking-wider text-purple-300">Operational Security</span>
              <span className="inline-flex items-center rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 type-label font-mono font-bold uppercase tracking-wider text-orange-300">Roadmap Confidence</span>
            </div>
          </motion.div>

          <div className="space-y-3">
            {milestones.map((milestone) => (
              <motion.div key={`${milestone.year}-${milestone.title}`} variants={itemVariants}
                className="glass-md rounded-xl border border-white/[0.06] p-5 transition-all duration-300 hover:border-accent/20 card-lift">
                <p className="type-label text-accent/60">{milestone.year}</p>
                <h3 className="mission-header text-lg mt-1">{milestone.title}</h3>
                <p className="type-body-sm text-white/50 mt-1">{milestone.detail}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Recognition cards */}
        <motion.div variants={itemVariants} className="glass-illuminated rounded-xl p-6 mb-6">
          <p className="type-label mb-1">Recognition Board</p>
          <h2 className="mission-header mb-4">Weighted proof points across product, engineering, and governance.</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="glass-sm rounded-xl border border-blue-500/20 p-4 card-lift">
              <p className="type-label text-blue-300">Security</p>
              <p className="mission-value text-blue-300 mt-1">Verified</p>
              <p className="type-body-sm text-white/50 mt-2">Mandatory OTP sign-in and traceable auth events with audit-ready logging.</p>
            </div>
            <div className="glass-sm rounded-xl border border-purple-500/20 p-4 card-lift">
              <p className="type-label text-purple-300">Experience</p>
              <p className="mission-value text-purple-300 mt-1">Cinematic</p>
              <p className="type-body-sm text-white/50 mt-2">Cinematic interface framework with route-aware storytelling choreography.</p>
            </div>
            <div className="glass-sm rounded-xl border border-orange-500/20 p-4 card-lift">
              <p className="type-label text-orange-300">Reliability</p>
              <p className="mission-value text-orange-300 mt-1">Proven</p>
              <p className="type-body-sm text-white/50 mt-2">Structured backend architecture with verification-first delivery cadence.</p>
            </div>
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div variants={itemVariants} className="glass-telemetry rounded-xl p-6">
          <p className="type-label mb-1">Closing Scene</p>
          <h2 className="mission-header mb-2">Ready to enter the command grid.</h2>
          <p className="type-body-sm text-white/40 mb-4">Continue from credibility into active operations and run the next simulation narrative live.</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/auth/login" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent/20 border border-accent/30 text-xs font-mono font-bold text-accent hover:bg-accent/30 transition-all">Enter With OTP</Link>
            <Link href="/dashboard" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Open Dashboard</Link>
            <Link href="/expertise" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Back To Expertise</Link>
          </div>
        </motion.div>
      </motion.div>
    </LayoutShell>
  );
}
