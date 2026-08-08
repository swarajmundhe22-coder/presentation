import { motion } from "framer-motion";
import Link from "next/link";
import { Shield, Cookie, BarChart3, Settings, Eye, Database, AlertTriangle } from "lucide-react";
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
    icon: Cookie,
    title: "What Are Cookies",
    content: "Cookies are small text files placed on your device when you visit our platform. They help us understand how you interact with the Predictive Corrosion Modeling platform and improve your experience. We use cookies and similar technologies in accordance with applicable data protection laws including GDPR, CCPA, and ePrivacy Directive.",
  },
  {
    icon: Settings,
    title: "Essential Cookies",
    content: "These cookies are strictly necessary for the platform to function. They enable core features such as authentication, session management, and security. Without these cookies, services you have requested — such as corrosion simulations, report generation, and project management — cannot be provided. These cookies do not require consent under applicable law.",
  },
  {
    icon: BarChart3,
    title: "Analytics & Performance Cookies",
    content: "We use analytics cookies to understand how users interact with the platform, including which simulation modules are most frequently used, how navigation flows through the engineering dashboard, and where errors occur. This data is aggregated and anonymized. We use Google Analytics 4 and internally-built telemetry systems compliant with ISO 27001 information security standards.",
  },
  {
    icon: Eye,
    title: "Functional Cookies",
    content: "Functional cookies remember your preferences — such as UI theme selection, dashboard layout, simulation parameter defaults, and language settings — to provide a personalized experience. These cookies enhance usability but are not strictly necessary for core platform operation.",
  },
  {
    icon: Database,
    title: "Third-Party Cookies",
    content: "Certain third-party services integrated into our platform may set cookies. These include cloud infrastructure providers (for CDN and security), payment processors (for subscription management), and embedded analytics tools. Each third-party cookie is subject to the respective provider's privacy policy. We maintain a comprehensive Data Processing Agreement (DPA) with all third-party processors.",
  },
  {
    icon: AlertTriangle,
    title: "Managing Your Cookies",
    content: "You can control cookie preferences through your browser settings and our cookie consent banner. Disabling essential cookies may impair platform functionality. You may opt out of analytics and functional cookies at any time. For EU users, cookie consent is managed in compliance with the ePrivacy Directive. For California residents, cookie data is treated as personal information under CCPA.",
  },
];

export default function CookiePolicyPage() {
  return (
    <LayoutShell title="Cookie Policy" subtitle="How we use cookies and tracking technologies">
      <div className="max-w-3xl mx-auto py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: smoothEase }}
          className="glass-illuminated rounded-2xl p-8 mb-8"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center">
              <Cookie className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h1 className="type-h4 font-bold text-white/90">Cookie Policy</h1>
              <p className="type-small text-white/40">Last updated: July 16, 2026</p>
            </div>
          </div>
          <p className="type-body-sm text-white/50 leading-relaxed">
            The Predictive Corrosion Modeling platform uses cookies and similar tracking technologies 
            to enhance your experience, analyze platform usage, and provide personalized functionality. This policy 
            describes our cookie practices in compliance with GDPR, CCPA, ePrivacy Directive, and other applicable regulations.
          </p>
        </motion.div>

        {/* Cookie Notice Banner */}
        <motion.div
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          className="glass-md rounded-xl p-5 mb-8 border border-amber-500/15"
        >
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-4 h-4 text-amber-400" />
            <span className="type-label text-amber-300/80 font-semibold">Cookie Consent</span>
          </div>
          <p className="type-body-sm text-white/50">
            We respect your privacy choices. Our cookie consent banner allows you to accept or reject non-essential 
            cookies before they are placed on your device. Essential cookies cannot be disabled as they are required 
            for core platform functionality.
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
                  <section.icon className="w-4 h-4 text-amber-400/70" />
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
            Questions about our cookie practices? Contact our Data Protection Officer.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link href="/privacy-policy" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Privacy Policy
            </Link>
            <Link href="/terms-of-service" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Terms of Service
            </Link>
            <Link href="/ip-policy" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              IP Policy
            </Link>
          </div>
        </motion.div>

        {/* Copyright */}
        <div className="mt-8 text-center">
          <p className="type-small text-white/20">
            © 2026 Predictive Corrosion Modeling. All rights reserved. This Cookie Policy is subject to change.
          </p>
        </div>
      </div>
    </LayoutShell>
  );
}
