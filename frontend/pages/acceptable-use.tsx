import { motion } from "framer-motion";
import Link from "next/link";
import { Shield, AlertTriangle, Ban, Scale, FileWarning, UserCheck } from "lucide-react";
import { LayoutShell } from "../components/LayoutShell";

const smoothEase: [number, number, number, number] = [0.16, 1, 0.3, 1];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08, ease: smoothEase } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: smoothEase } },
};

const sections = [
  {
    icon: UserCheck,
    title: "Acceptance of Policy",
    content: "By accessing or using the Predictive Corrosion Modeling platform, you agree to comply with this Acceptable Use Policy. This policy supplements our Terms of Service and governs all use of the platform, its APIs, simulation engines, data exports, and associated services. Violations may result in suspension or termination of your account.",
  },
  {
    icon: Shield,
    title: "Permitted Use",
    content: "The platform is designed for legitimate engineering, infrastructure assessment, corrosion analysis, and academic research purposes. You may use the platform to run corrosion simulations, generate engineering reports, manage infrastructure projects, and collaborate with consortium members. All outputs are intended for professional engineering use and must be validated against site-specific conditions.",
  },
  {
    icon: Ban,
    title: "Prohibited Activities",
    content: "You shall not: (a) attempt to reverse-engineer, decompile, or extract proprietary algorithms or models; (b) use the platform to develop competing products or services; (c) share authentication credentials or access tokens; (d) circumvent rate limits, usage quotas, or security controls; (e) use automated scripts or bots to interact with the platform without written authorization; (f) upload malicious code or attempt to compromise system integrity.",
  },
  {
    icon: FileWarning,
    title: "Data Integrity & Accuracy",
    content: "While our AI models are trained on validated engineering datasets and ISO standards, all simulation outputs must be reviewed by qualified engineers. Users are responsible for verifying that input parameters reflect actual site conditions. The platform provides confidence indicators and source citations for all data — users must not misrepresent simulation outputs as certified engineering analyses without appropriate professional review.",
  },
  {
    icon: Scale,
    title: "Intellectual Property",
    content: "All platform content, including algorithms, models, UI design, documentation, and generated reports, is protected by patent-pending technology, copyrights, and trade secrets. Users retain ownership of their input data and may export their generated reports. However, the platform's analytical methods, corrosion prediction models, and proprietary reasoning engines remain the exclusive intellectual property of Predictive Corrosion Modeling.",
  },
  {
    icon: AlertTriangle,
    title: "Enforcement & Violations",
    content: "We reserve the right to investigate and take appropriate action against any user who violates this policy, including: temporary suspension, permanent account termination, reporting to relevant authorities, and pursuing legal remedies. Repeat violations or severe breaches (such as unauthorized data extraction or system compromise attempts) will result in immediate account termination without prior notice.",
  },
];

export default function AcceptableUsePage() {
  return (
    <LayoutShell title="Acceptable Use Policy" subtitle="Platform usage guidelines and restrictions">
      <div className="max-w-3xl mx-auto py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: smoothEase }}
          className="glass-illuminated rounded-2xl p-8 mb-8"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/25 flex items-center justify-center">
              <Shield className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h1 className="type-h4 font-bold text-white/90">Acceptable Use Policy</h1>
              <p className="type-small text-white/40">Last updated: July 16, 2026</p>
            </div>
          </div>
          <p className="type-body-sm text-white/50 leading-relaxed">
            This Acceptable Use Policy defines the rules and restrictions for using the Predictive Corrosion Modeling platform. It is designed to protect the integrity of our patented technology, ensure fair usage, 
            and maintain compliance with applicable laws and regulations.
          </p>
        </motion.div>

        {/* Sections */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-4"
        >
          {sections.map((section, i) => (
            <motion.div
              key={section.title}
              variants={itemVariants}
              className="glass-md rounded-xl p-6 border border-white/[0.06] card-lift"
            >
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/[0.06] flex items-center justify-center shrink-0 mt-0.5">
                  <section.icon className="w-4 h-4 text-red-400/70" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="type-meta text-white/20 font-mono">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="type-body font-semibold text-white/85">{section.title}</h3>
                  </div>
                  <p className="type-body-sm text-white/50 leading-relaxed">{section.content}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Footer CTA */}
        <motion.div
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          className="mt-8 glass-md rounded-xl p-6 border border-white/[0.06] text-center"
        >
          <p className="type-body-sm text-white/40 mb-4">
            Questions about acceptable use? Contact our compliance team.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link href="/terms-of-service" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Terms of Service
            </Link>
            <Link href="/privacy-policy" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Privacy Policy
            </Link>
            <Link href="/ip-policy" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              IP Policy
            </Link>
          </div>
        </motion.div>

        <div className="mt-8 text-center">
          <p className="type-small text-white/20">
            © 2026 Predictive Corrosion Modeling. All rights reserved.
          </p>
        </div>
      </div>
    </LayoutShell>
  );
}
