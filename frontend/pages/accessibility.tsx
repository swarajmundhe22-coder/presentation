import { motion } from "framer-motion";
import Link from "next/link";
import { Eye, Monitor, Keyboard, MousePointer, Volume2, Palette } from "lucide-react";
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
    icon: Eye,
    title: "Our Commitment",
    content: "We are committed to ensuring digital accessibility for all users, including those with disabilities. We continuously work to improve the accessibility of our Predictive Corrosion Modeling platform and conform to WCAG 2.1 Level AA guidelines. Our accessibility program is overseen by our engineering team and reviewed quarterly against industry standards.",
  },
  {
    icon: Monitor,
    title: "Conformance Status",
    content: "We aim to conform to the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA. This covers perceivable content (text alternatives, captions, color contrast), operable interface (keyboard navigation, no seizure-inducing content), understandable information (readable text, consistent navigation), and robust markup (compatible with assistive technologies).",
  },
  {
    icon: Keyboard,
    title: "Keyboard Navigation",
    content: "All platform features are accessible via keyboard navigation. The simulation creation wizard, dashboard panels, data tables, and report viewers support full keyboard interaction. Tab order follows logical reading order. Focus indicators are visible on all interactive elements. Custom keyboard shortcuts (Ctrl+K for search, Escape to close modals) are documented and discoverable.",
  },
  {
    icon: Volume2,
    title: "Screen Reader Support",
    content: "Our platform uses semantic HTML, ARIA landmarks, and meaningful labels to ensure compatibility with screen readers including JAWS, NVDA, and VoiceOver. Dynamic content updates are announced via ARIA live regions. Data visualizations include text-based alternatives. Form fields have associated labels and error messages are programmatically associated.",
  },
  {
    icon: Palette,
    title: "Color & Visual Design",
    content: "We maintain a minimum color contrast ratio of 4.5:1 for normal text and 3:1 for large text against backgrounds. The platform supports both dark and light themes. Color is never used as the sole means of conveying information — corrosion severity levels use both color coding and text labels. Interactive elements have distinct visual states beyond color changes.",
  },
  {
    icon: MousePointer,
    title: "Assistive Technology Compatibility",
    content: "We test our platform with major assistive technologies including screen readers (JAWS, NVDA, VoiceOver), screen magnifiers (ZoomText), speech recognition (Dragon NaturallySpeaking), and alternative input devices. We participate in accessibility audits conducted by independent third-party evaluators on a semi-annual basis.",
  },
];

export default function AccessibilityPage() {
  return (
    <LayoutShell title="Accessibility Statement" subtitle="WCAG 2.1 compliance and accessibility commitment">
      <div className="max-w-3xl mx-auto py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: smoothEase }}
          className="glass-illuminated rounded-2xl p-8 mb-8"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/25 flex items-center justify-center">
              <Eye className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h1 className="type-h4 font-bold text-white/90">Accessibility Statement</h1>
              <p className="type-small text-white/40">Last updated: July 16, 2026</p>
            </div>
          </div>
          <p className="type-body-sm text-white/50 leading-relaxed">
            We believe the Predictive Corrosion Modeling platform should be usable by everyone. 
            This statement outlines our accessibility efforts, conformance goals, and how to report issues.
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
                  <section.icon className="w-4 h-4 text-cyan-400/70" />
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

        {/* Feedback */}
        <motion.div
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          className="mt-8 glass-md rounded-xl p-6 border border-cyan-500/15"
        >
          <h3 className="type-body font-semibold text-white/85 mb-2">Accessibility Feedback</h3>
          <p className="type-body-sm text-white/50">
            If you encounter any accessibility barriers while using our platform, please contact us at{' '}
            <span className="text-accent font-mono">accessibility@predictivecorrosion.com</span>. 
            We aim to respond to accessibility feedback within 5 business days and resolve issues within 30 days.
          </p>
        </motion.div>

        {/* Footer */}
        <motion.div
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          className="mt-8 glass-md rounded-xl p-6 border border-white/[0.06] text-center"
        >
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
