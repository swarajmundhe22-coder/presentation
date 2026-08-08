import { motion } from "framer-motion";
import Link from "next/link";
import { RefreshCw, CreditCard, Clock, AlertTriangle, Mail, CheckCircle } from "lucide-react";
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
    icon: CreditCard,
    title: "Subscription Plans",
    content: "We offer tiered subscription plans for the Predictive Corrosion Modeling platform, including Free, Professional, and Enterprise tiers. Each plan includes specific simulation quotas, report generation limits, and consortium collaboration features. Pricing is displayed on our billing page and in your account dashboard. All prices are in USD unless otherwise noted.",
  },
  {
    icon: RefreshCw,
    title: "Refund Eligibility",
    content: "Monthly subscriptions: Full refund requested within 7 days of initial purchase or annual renewal. After 7 days, no refund for the current billing period. Annual subscriptions: Pro-rated refund within 30 days of purchase. After 30 days, no refund but service continues until the end of the annual period. Enterprise agreements are governed by individual contract terms. Free tier and trial accounts are not eligible for refunds.",
  },
  {
    icon: Clock,
    title: "Cancellation Process",
    content: "You may cancel your subscription at any time through your Account Settings page. Cancellation takes effect at the end of the current billing period — you retain access until then. No partial-month refunds for mid-period cancellations. After cancellation, your data is retained for 90 days during which you can export all generated reports, simulation results, and project data.",
  },
  {
    icon: AlertTriangle,
    title: "Exceptions & Special Circumstances",
    content: "Refund exceptions may apply for: (a) platform outages exceeding 48 cumulative hours in a billing month, (b) critical bugs in the simulation engine affecting output accuracy (documented with evidence), (c) billing errors or duplicate charges. In such cases, contact our support team with relevant documentation. Enterprise customers should refer to their Service Level Agreement (SLA) for specific remedies.",
  },
  {
    icon: Mail,
    title: "How to Request a Refund",
    content: "To request a refund, email billing@predictivecorrosion.com with your account email, subscription plan, purchase date, and reason for the refund request. Refund requests are reviewed within 5 business days. Approved refunds are processed within 10 business days and credited to the original payment method. You will receive email confirmation of the refund status.",
  },
  {
    icon: CheckCircle,
    title: "Data After Cancellation",
    content: "After cancellation, your account enters a 90-day grace period during which all data remains accessible and exportable. After 90 days, simulation data and project records are archived for 1 year, then permanently deleted. Generated PDF reports you have downloaded are yours permanently. We recommend exporting all data before cancellation to ensure uninterrupted access.",
  },
];

export default function RefundPolicyPage() {
  return (
    <LayoutShell title="Refund & Cancellation Policy" subtitle="Subscription management and refund terms">
      <div className="max-w-3xl mx-auto py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: smoothEase }}
          className="glass-illuminated rounded-2xl p-8 mb-8"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-green-500/15 border border-green-500/25 flex items-center justify-center">
              <RefreshCw className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <h1 className="type-h4 font-bold text-white/90">Refund &amp; Cancellation Policy</h1>
              <p className="type-small text-white/40">Last updated: July 16, 2026</p>
            </div>
          </div>
          <p className="type-body-sm text-white/50 leading-relaxed">
            We stand behind the quality of our Predictive Corrosion Modeling platform. This policy outlines 
            our refund and cancellation terms for all subscription tiers.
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
                  <section.icon className="w-4 h-4 text-green-400/70" />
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
            For billing inquiries, contact <span className="text-accent font-mono">billing@predictivecorrosion.com</span>
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link href="/billing" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Billing
            </Link>
            <Link href="/terms-of-service" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Terms of Service
            </Link>
            <Link href="/privacy-policy" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
              Privacy Policy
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
