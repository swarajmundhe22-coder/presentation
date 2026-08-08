import Head from "next/head";
import Link from "next/link";
import { motion } from "framer-motion";
import { LayoutShell } from "../components/LayoutShell";
import { Shield, FileText, Lock, Zap, AlertTriangle, Globe } from "lucide-react";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 16, filter: "blur(3px)" },
  visible: {
    opacity: 1, y: 0, filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }
  }
};

const ipSections = [
  {
    icon: Shield,
    title: "Patent-Pending Technology",
    items: [
      "The GIFIP (Generative Infrastructure Forecasting and Intelligence Platform) Engine embodies patent-pending inventions in predictive corrosion modeling.",
      "Core innovations include deterministic physics-based corrosion rate estimation using ISO 9223/9224 dose-response functions, regional environmental calibration systems, and real-time risk classification algorithms.",
      "The Platform's method for translating multi-factor environmental data (temperature, humidity, chloride deposition, SO₂ concentration) into standardized corrosivity categories represents novel technical subject matter.",
      "Systems and methods for generating engineering-grade corrosion assessment reports with risk-responsive maintenance schedules and cost-benefit analyses are protected under applicable patent law.",
      "Unauthorized reproduction, implementation, or commercial exploitation of these patented methods is prohibited.",
    ],
  },
  {
    icon: FileText,
    title: "Copyright Protections",
    items: [
      "All source code, software architecture, user interface designs, visual assets, documentation, and report templates are protected by copyright law.",
      "The Platform's cinematic user experience design, including scroll-driven narrative systems, route-aware storytelling choreography, and glassmorphism-based visual language, constitutes original creative works.",
      "Engineering report templates, corrosion assessment visualizations, risk intensity profiles, and data presentation methodologies are proprietary creative works.",
      "The deterministic algorithm implementations, environmental calibration databases, and regional multipliers are protected as trade secrets and copyrighted works.",
      "Any reproduction, distribution, or creation of derivative works without explicit written permission is strictly prohibited.",
    ],
  },
  {
    icon: Lock,
    title: "Trade Secrets",
    items: [
      "Regional environmental calibration data derived from published field studies and official climatological records constitute valuable trade secrets.",
      "The specific implementation of ISO 9223 dose-response functions, including custom regional multipliers and correction factors, represents proprietary know-how.",
      "The deterministic corrosion rate calculation pipeline, including data normalization, environmental factor weighting, and service life extrapolation methods, is protected trade secret information.",
      "User interface design patterns, animation choreography systems, and visual interaction models are proprietary trade secrets.",
      "All algorithm parameters, calibration coefficients, and model configurations are treated as confidential trade secrets.",
    ],
  },
  {
    icon: Zap,
    title: "Technical Documentation",
    items: [
      "The Platform maintains comprehensive technical documentation describing its deterministic corrosion prediction methodology.",
      "Documentation includes ISO 9223/9224 implementation details, environmental parameter processing workflows, and risk classification decision trees.",
      "Engineering methodology notes, calculation validation procedures, and cross-standard compliance verification processes are documented as part of the patent specification.",
      "All documentation is version-controlled and maintained as part of the intellectual property portfolio.",
    ],
  },
  {
    icon: Globe,
    title: "Open Standards Compliance",
    items: [
      "The Platform implements and complies with the following international standards: ISO 9223:2012, ISO 9224:2012, ISO 12944:2018, EN 1993-1-9, ASTM G1/G31, NACE SP0169, API 579-1/ASME FFS-1, IS 456:2000, and IRC:112.",
      "While the Platform implements these open standards, its specific implementation methods, calibration techniques, and user experience innovations are proprietary.",
      "The deterministic engine applies regionally calibrated environmental multipliers derived from published field data and official climatological records.",
      "Cross-standard validation reports compare Platform outputs against multiple international engineering standards simultaneously.",
    ],
  },
  {
    icon: AlertTriangle,
    title: "Enforcement",
    items: [
      "The Company actively monitors for unauthorized use, reproduction, or implementation of its patented and proprietary technology.",
      "Violations of intellectual property rights may result in legal action, including claims for damages, injunctive relief, and recovery of attorney fees.",
      "Report suspected IP violations to legal@predictivecorrosionmodeling.com.",
      "The Company cooperates with law enforcement agencies in investigating and prosecuting intellectual property theft.",
    ],
  },
];

export default function IPPolicyPage() {
  return (
    <LayoutShell
      title="Intellectual Property Policy"
      subtitle="Patent protections, copyright notices, and proprietary technology safeguards for the Predictive Corrosion Modeling platform."
    >
      <Head>
        <title>Intellectual Property Policy — Predictive Corrosion Modeling</title>
        <meta name="description" content="Intellectual property protections for the Predictive Corrosion Modeling platform, including patent-pending technology, copyright, and trade secret protections." />
        <meta property="og:title" content="Intellectual Property Policy — Predictive Corrosion Modeling" />
        <meta property="og:description" content="Patent protections and proprietary technology safeguards for our predictive corrosion intelligence platform." />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://predictive-corrosion-modeling.vercel.app/ip-policy" />
      </Head>

      <motion.div variants={containerVariants} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}>
        {/* Header Banner */}
        <motion.div variants={itemVariants} className="glass-illuminated rounded-xl p-6 mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center">
              <Shield className="w-4 h-4 text-accent" />
            </div>
            <p className="type-label text-accent/60">Patent-Pending Technology</p>
          </div>
          <h2 className="mission-header text-lg mt-2 mb-3">Intellectual Property & Patent Protections</h2>
          <p className="type-body-sm text-white/50 leading-relaxed max-w-3xl">
            The Predictive Corrosion Modeling platform embodies patent-pending inventions in deterministic
            corrosion prediction, infrastructure risk intelligence, and engineering report generation.
            This policy describes the intellectual property protections applicable to the Platform.
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              <Shield className="w-3 h-3 text-emerald-400" /> Patent-Pending
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              <Lock className="w-3 h-3 text-blue-400" /> Trade Secrets
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              <FileText className="w-3 h-3 text-purple-400" /> Copyright Protected
            </span>
          </div>
        </motion.div>

        {/* IP Sections */}
        <div className="space-y-4">
          {ipSections.map((section, index) => (
            <motion.div
              key={section.title}
              variants={itemVariants}
              className="glass-md rounded-xl border border-white/[0.06] p-6 card-lift transition-all duration-300 hover:border-accent/15"
            >
              <h3 className="mission-header text-lg mb-3 flex items-center gap-3">
                <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-accent/10 border border-accent/20 text-accent text-xs font-mono font-bold">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <section.icon className="w-4 h-4 text-accent/60" />
                {section.title}
              </h3>
              <ul className="space-y-2">
                {section.items.map((item, i) => (
                  <li key={i} className="type-body-sm text-white/50 pl-4 border-l border-white/[0.06] leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        {/* Patent Notice */}
        <motion.div variants={itemVariants} className="mt-6 glass-md rounded-xl border border-accent/20 p-6">
          <h3 className="type-label text-accent mb-2 flex items-center gap-2">
            <Shield className="w-3.5 h-3.5" /> Patent Notice
          </h3>
          <p className="type-body-sm text-white/50 leading-relaxed">
            The Predictive Corrosion Modeling platform incorporates patent-pending technology. This document
            contains information proprietary to Predictive Corrosion Modeling. Unauthorized use,
            reproduction, or distribution of this information is strictly prohibited. All rights reserved.
            © 2026 Predictive Corrosion Modeling. Patent applications pending in the United States and
            internationally.
          </p>
        </motion.div>

        {/* Footer CTA */}
        <motion.div variants={itemVariants} className="glass-telemetry rounded-xl p-6 mt-6">
          <h2 className="mission-header mb-2">Protecting Innovation</h2>
          <p className="type-body-sm text-white/40 mb-4">
            We are committed to protecting our intellectual property while delivering world-class predictive intelligence.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/terms-of-service" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Terms of Service
            </Link>
            <Link href="/privacy-policy" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Privacy Policy
            </Link>
            <Link href="/about" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent/20 border border-accent/30 text-xs font-mono font-bold text-accent hover:bg-accent/30 transition-all">
              About Us
            </Link>
          </div>
        </motion.div>
      </motion.div>
    </LayoutShell>
  );
}
