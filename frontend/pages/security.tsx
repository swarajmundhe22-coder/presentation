import { motion } from "framer-motion";
import Link from "next/link";
import { Lock, Shield, Server, Key, Eye, AlertTriangle } from "lucide-react";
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
    icon: Shield,
    title: "Security Overview",
    content: "We take security seriously. Our Predictive Corrosion Modeling platform is built with security-first architecture, employing defense-in-depth strategies across all layers. We undergo regular third-party security audits, penetration testing, and maintain compliance with SOC 2 Type II and ISO 27001 information security management standards.",
  },
  {
    icon: Lock,
    title: "Data Encryption",
    content: "All data is encrypted in transit using TLS 1.3 (minimum TLS 1.2). Data at rest is encrypted using AES-256 encryption. Database backups are encrypted with separate keys managed through AWS KMS or equivalent HSM solutions. Simulation data, engineering reports, and user credentials are all encrypted. We implement envelope encryption for large-scale data protection.",
  },
  {
    icon: Key,
    title: "Authentication & Access Control",
    content: "We support OAuth 2.0, SAML 2.0, and multi-factor authentication (MFA). Role-based access control (RBAC) ensures users only access data relevant to their permissions. Enterprise accounts support SSO integration with major identity providers. Session tokens are short-lived and rotation is enforced. API keys are hashed at rest and can be revoked instantly.",
  },
  {
    icon: Server,
    title: "Infrastructure Security",
    content: "Our platform runs on SOC 2 compliant cloud infrastructure with automated security monitoring, intrusion detection systems (IDS), and DDoS protection. We implement network segmentation, firewall rules, and VPC isolation. Infrastructure is managed through Infrastructure-as-Code (IaC) with security scanning integrated into the CI/CD pipeline.",
  },
  {
    icon: Eye,
    title: "Monitoring & Incident Response",
    content: "We maintain 24/7 security monitoring with automated alerting for suspicious activities. Our incident response plan is tested quarterly through tabletop exercises. In the event of a security incident, affected users are notified within 72 hours in compliance with GDPR Article 33. We maintain a bug bounty program for responsible disclosure of vulnerabilities.",
  },
  {
    icon: AlertTriangle,
    title: "Reporting Security Issues",
    content: "If you discover a security vulnerability, please report it responsibly to security@predictivecorrosion.com. We commit to acknowledging reports within 48 hours and providing resolution timelines. We do not pursue legal action against security researchers acting in good faith and following responsible disclosure practices.",
  },
];

export default function SecurityPage() {
  return (
    <LayoutShell title="Security Policy" subtitle="Data protection and security practices">
      <div className="max-w-3xl mx-auto py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: smoothEase }}
          className="glass-illuminated rounded-2xl p-8 mb-8"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center">
              <Lock className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="type-h4 font-bold text-white/90">Security Policy</h1>
              <p className="type-small text-white/40">Last updated: July 16, 2026</p>
            </div>
          </div>
          <p className="type-body-sm text-white/50 leading-relaxed">
            Security is foundational to our platform. This policy describes the measures we take to protect 
            your data, infrastructure, and the integrity of our patented corrosion prediction technology.
          </p>
        </motion.div>

        {/* Compliance Badges */}
        <motion.div
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          className="grid sm:grid-cols-3 gap-3 mb-8"
        >
          {["SOC 2 Type II", "ISO 27001", "GDPR"].map((badge) => (
            <div key={badge} className="glass-md rounded-xl p-4 border border-white/[0.06] text-center">
              <Shield className="w-5 h-5 text-emerald-400/70 mx-auto mb-2" />
              <p className="type-meta text-white/50 font-semibold">{badge}</p>
            </div>
          ))}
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
                  <section.icon className="w-4 h-4 text-emerald-400/70" />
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

        {/* Footer */}
        <motion.div
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          className="mt-8 glass-md rounded-xl p-6 border border-white/[0.06] text-center"
        >
          <p className="type-body-sm text-white/40 mb-4">
            Report security issues to <span className="text-accent font-mono">security@predictivecorrosion.com</span>
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link href="/privacy-policy" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Privacy Policy
            </Link>
            <Link href="/terms-of-service" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Terms of Service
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
