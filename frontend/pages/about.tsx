import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { useState } from "react";

import { LayoutShell } from "../components/LayoutShell";

export default function AboutPage() {
  const [photoMissing, setPhotoMissing] = useState(false);
  const founderPhoto = "/brand/1000878256.jpg";
  const founderQuote = "Predictive intelligence should not feel abstract. It should feel precise, immersive, and decisive.";
  const quoteWords = founderQuote.split(" ");

  return (
    <LayoutShell
      title="About Predictive Corrosion Modeling"
      subtitle="Who we are, what we are building, and the mission behind predictive infrastructure intelligence."
    >
      {/* Founder Story + Photo */}
      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr] mb-6">
        <div className="glass-illuminated rounded-xl p-6 md:p-7">
          <p className="type-label">Founder Story</p>
          <h2 className="mission-header mt-2 mb-3">Built from engineering discipline and cinematic product vision.</h2>
          <p className="type-body-sm text-white/50 leading-relaxed">
            Predictive Corrosion Modeling began as a focused idea: predictive infrastructure intelligence should be technically rigorous and deeply understandable for decision-makers.
            Founded by Swaraj Mundhe, a Mechanical Engineering student at PCCOE Pune, the platform is being shaped as a mission-control environment where complex risk data becomes clear, actionable foresight.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Founder-Led</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Predictive Systems</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Cinematic UX</span>
          </div>
        </div>

        <div className="glass-md relative overflow-hidden rounded-xl border border-white/[0.06] p-5 md:p-6">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -left-6 top-5 h-20 w-40 rounded-full bg-accent/20 blur-2xl" />
            <div className="absolute right-4 top-3 h-16 w-16 rounded-full bg-purple-400/20 blur-2xl" />
          </div>
          <div className="relative z-10 flex items-start justify-between gap-3">
            <p className="type-label">Founder's Note</p>
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-accent font-mono text-xs font-bold">SM</span>
          </div>

          <div className="relative z-10 mt-3 grid gap-3 sm:grid-cols-[0.72fr_1fr] sm:items-start">
            <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-white/[0.06] bg-white/[0.02]">
              {!photoMissing ? (
                <Image src={founderPhoto}
                  alt="Founder portrait of Swaraj Mundhe"
                  fill
                  priority
                  className="object-cover"
                  onError={() => setPhotoMissing(true)}
                  sizes="(max-width: 768px) 100vw, 300px" />
              ) : (
                <div className="grid h-full w-full place-items-center type-label uppercase tracking-[0.14em] text-white/50">
                  Founder Photo Slot
                </div>
              )}
            </div>

            <blockquote className="border-l-2 border-accent/60 pl-4 text-sm italic leading-relaxed text-white/70">
              <span aria-hidden="true">"</span>
              {quoteWords.map((word, index) => (
                <motion.span key={`${word}-${index}`}
                  className="inline-block pr-[0.32rem]"
                  initial={{ opacity: 0, y: 7 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.55 }}
                  transition={{ duration: 0.3, delay: index * 0.02, ease: [0.2, 1, 0.24, 1] }}>
                  {word}
                </motion.span>
              ))}
              <span aria-hidden="true">"</span>
            </blockquote>
          </div>
        </div>
      </div>

      {/* Mission + Identity */}
      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr] mb-6">
        <div className="glass-illuminated rounded-xl p-6">
          <p className="type-label">Founder</p>
          <h2 className="mission-header mt-1 mb-2">Swaraj Mundhe</h2>
          <p className="type-body-sm text-white/50 mb-4">
            Founder of Predictive Corrosion Modeling and a Mechanical Engineering student at PCCOE Pune, leading the vision and execution of a predictive infrastructure intelligence platform.
          </p>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Role: Founder</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Background: Mechanical Engineering, PCCOE Pune</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Status: Vision And Execution In Progress</span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="glass-md rounded-xl border border-white/[0.06] p-5">
            <p className="type-label">Mission</p>
            <h3 className="mission-header text-lg mt-1 mb-2">Predictive infrastructure intelligence with precision, clarity, and immersive design.</h3>
            <p className="type-body-sm text-white/50">Predictive Corrosion Modeling exists to transform complex engineering data into cinematic, mission-control experiences that help organizations anticipate risk, make informed decisions, and operate with confidence.</p>
          </div>
          <div className="glass-md rounded-xl border border-white/[0.06] p-5">
            <p className="type-label">Identity</p>
            <h3 className="mission-header text-lg mt-1 mb-2">Scientifically rigorous. Visually compelling.</h3>
            <p className="type-body-sm text-white/50">We combine technical correctness with a clean, futuristic interface language so high-stakes intelligence is both trustworthy and immediately actionable.</p>
          </div>
        </div>
      </div>

      {/* Product Pillars */}
      <div className="glass-illuminated rounded-xl p-6 mb-6">
        <p className="type-label mb-1">Product Pillars</p>
        <div className="grid gap-3 md:grid-cols-3 mt-3">
          <div className="glass-sm rounded-xl border border-blue-500/20 p-4">
            <p className="type-label text-blue-300">Predictive</p>
            <p className="mission-value text-blue-300 mt-1">Forecast</p>
            <p className="type-body-sm text-white/50 mt-2">Simulation-led corrosion forecasting and risk stratification.</p>
          </div>
          <div className="glass-sm rounded-xl border border-purple-500/20 p-4">
            <p className="type-label text-purple-300">Decision-Ready</p>
            <p className="mission-value text-purple-300 mt-1">Align</p>
            <p className="type-body-sm text-white/50 mt-2">Reports, governance, and comparisons for cross-team alignment.</p>
          </div>
          <div className="glass-sm rounded-xl border border-orange-500/20 p-4">
            <p className="type-label text-orange-300">Portfolio-Aware</p>
            <p className="mission-value text-orange-300 mt-1">Visualize</p>
            <p className="type-body-sm text-white/50 mt-2">Atlas-style visibility into risk concentration and priority.</p>
          </div>
        </div>
      </div>

      {/* Timeline + Values */}
      <div className="grid gap-4 md:grid-cols-2 mb-6">
        <div className="glass-md rounded-xl border border-white/[0.06] p-6">
          <p className="type-label">Timeline</p>
          <h3 className="mission-header text-lg mt-1 mb-3">Company Timeline</h3>
          <ul className="space-y-3">
            <li className="rounded-lg border border-accent/30 bg-accent/5 p-3">
              <span className="type-label text-accent">2026</span>
              <p className="type-body-sm text-white/50 mt-1">Conceptualized Predictive Corrosion Modeling as a predictive intelligence cockpit.</p>
            </li>
          </ul>
        </div>

        <div className="glass-md rounded-xl border border-white/[0.06] p-6">
          <p className="type-label">Values</p>
          <h3 className="mission-header text-lg mt-1 mb-3">Values And Operating Principles</h3>
          <ul className="space-y-2 type-body-sm text-white/50">
            <li><span className="text-white font-semibold">Precision:</span> Every model and interface must be scientifically correct.</li>
            <li><span className="text-white font-semibold">Clarity:</span> Intelligence should be presented cleanly and decisively.</li>
            <li><span className="text-white font-semibold">Immersion:</span> Interfaces should feel cinematic, not transactional.</li>
            <li><span className="text-white font-semibold">Discipline:</span> Every decision is validated, uncompromising, and professional.</li>
            <li><span className="text-white font-semibold">Integrity:</span> Built to withstand scrutiny and deliver trust.</li>
          </ul>
        </div>
      </div>

      {/* CTA */}
      <div className="glass-telemetry rounded-xl p-6">
        <p className="type-label mb-1">Call To Action</p>
        <h2 className="mission-header mb-2">Join us in shaping the future of predictive intelligence.</h2>
        <p className="type-body-sm text-white/40 mb-4">Step into the Command Grid and experience foresight like never before.</p>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent/20 border border-accent/30 text-xs font-mono font-bold text-accent hover:bg-accent/30 transition-all">Enter Command Grid</Link>
          <Link href="/simulations" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Run Simulation Ops</Link>
          <Link href="/reports" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Open Intelligence Reports</Link>
        </div>
      </div>
    </LayoutShell>
  );
}
