import { motion } from "framer-motion";
import Link from "next/link";
import {
  LayoutDashboard, Activity, Database, Building2, Globe2, FileText,
  FolderKanban, Layers, Cpu, Zap, Shield, MapPin, Hexagon, BarChart3,
  Compass, Scale, Lock, Eye, Cookie, AlertTriangle, RefreshCw,
  ChevronRight, Home, Users, FlaskConical
} from "lucide-react";
import { LayoutShell } from "../components/LayoutShell";

const smoothEase: [number, number, number, number] = [0.16, 1, 0.3, 1];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06, ease: smoothEase } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: smoothEase } },
};

interface SiteNode {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

interface SiteCategory {
  title: string;
  color: string;
  description: string;
  pages: SiteNode[];
}

const categories: SiteCategory[] = [
  {
    title: "Core Platform",
    color: "#6b9eff",
    description: "Primary navigation and analytics",
    pages: [
      { label: "Home", href: "/", icon: Compass, description: "Landing page with platform overview" },
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, description: "Analytics and KPI overview" },
      { label: "About", href: "/about", icon: Users, description: "Team and platform information" },
    ],
  },
  {
    title: "Engineering Modules",
    color: "#8b5cf6",
    description: "Simulation, materials, and infrastructure",
    pages: [
      { label: "Simulations", href: "/simulations", icon: Activity, description: "Run and manage corrosion simulations" },
      { label: "Compare Scenarios", href: "/simulations/compare", icon: Layers, description: "Side-by-side simulation comparison" },
      { label: "Materials Registry", href: "/materials", icon: Database, description: "Material properties and classifications" },
      { label: "Infrastructure Assets", href: "/infrastructure", icon: Building2, description: "Asset management and tracking" },
      { label: "Environment Profiles", href: "/environments", icon: Globe2, description: "Environmental parameter profiles" },
    ],
  },
  {
    title: "Intelligence & Analysis",
    color: "#d946ef",
    description: "AI copilot, atlas, and intelligence",
    pages: [
      { label: "Asset Intelligence Hub", href: "/intelligence", icon: Cpu, description: "IoT, satellite, and sensor data" },
      { label: "PCM Intelligence Hub", href: "/copilot", icon: Zap, description: "AI-powered corrosion analysis assistant" },
      { label: "Corrosion Atlas", href: "/corrosion-atlas", icon: MapPin, description: "City-level corrosion severity data" },
    ],
  },
  {
    title: "Documents & Reports",
    color: "#22c55e",
    description: "Reports, projects, and compliance",
    pages: [
      { label: "Reports", href: "/reports", icon: FileText, description: "Generated engineering reports" },
      { label: "Projects", href: "/projects", icon: FolderKanban, description: "Project workspace management" },
      { label: "Dossier Generation", href: "/dossier", icon: FlaskConical, description: "Compliance dossier builder" },
    ],
  },
  {
    title: "Operations & Collaboration",
    color: "#f97316",
    description: "Consortium, ops, and visualization",
    pages: [
      { label: "Consortium Operations", href: "/consortium", icon: Shield, description: "Multi-party collaboration" },
      { label: "Operations", href: "/ops", icon: BarChart3, description: "Operational monitoring" },
      { label: "Mission Control", href: "/visualization/mission-control", icon: BarChart3, description: "3D visualization dashboard" },
      { label: "Global Risk Atlas", href: "/visualization/global-risk-atlas", icon: MapPin, description: "Global corrosion risk mapping" },
    ],
  },
  {
    title: "Account & Settings",
    color: "#0ea5e9",
    description: "Billing, admin, and profile",
    pages: [
      { label: "Billing", href: "/billing", icon: BarChart3, description: "Subscription and payment management" },
      { label: "Admin — Governance", href: "/admin/governance", icon: Shield, description: "RBAC and policy management" },
      { label: "Admin — Integrations", href: "/admin/integrations", icon: Zap, description: "API and webhook configuration" },
    ],
  },
  {
    title: "Expertise & Standards",
    color: "#ec4899",
    description: "Methodologies and credibility",
    pages: [
      { label: "Expertise & Methodologies", href: "/expertise", icon: Hexagon, description: "GIFIP engine methodology" },
      { label: "Credibility & Standards", href: "/credibility", icon: Shield, description: "ISO compliance and certifications" },
    ],
  },
  {
    title: "Legal & Compliance",
    color: "#94a3b8",
    description: "Terms, privacy, and policies",
    pages: [
      { label: "Terms of Service", href: "/terms-of-service", icon: Scale, description: "Platform usage terms" },
      { label: "Privacy Policy", href: "/privacy-policy", icon: Lock, description: "Data protection and GDPR" },
      { label: "IP Policy", href: "/ip-policy", icon: Shield, description: "Patent and copyright protections" },
      { label: "Cookie Policy", href: "/cookie-policy", icon: Cookie, description: "Cookie and tracking practices" },
      { label: "Acceptable Use", href: "/acceptable-use", icon: AlertTriangle, description: "Usage restrictions" },
      { label: "Accessibility", href: "/accessibility", icon: Eye, description: "WCAG 2.1 compliance" },
      { label: "Refund Policy", href: "/refund-policy", icon: RefreshCw, description: "Subscription refunds" },
      { label: "Security Policy", href: "/security", icon: Lock, description: "Data protection practices" },
    ],
  },
];

export default function SitemapPage() {
  return (
    <LayoutShell title="Sitemap" subtitle="Complete platform navigation and page directory">
      <div className="max-w-5xl mx-auto py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: smoothEase }}
          className="glass-illuminated rounded-2xl p-8 mb-8"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/25 flex items-center justify-center">
              <Compass className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h1 className="type-h4 font-bold text-white/90">Platform Sitemap</h1>
              <p className="type-small text-white/40">All pages and modules — {categories.reduce((acc, c) => acc + c.pages.length, 0)} pages total</p>
            </div>
          </div>
          <p className="type-body-sm text-white/50 leading-relaxed">
            Navigate the complete Predictive Corrosion Modeling platform. Each section represents a core module 
            of our patent-pending GIFIP engine and engineering intelligence system.
          </p>
        </motion.div>

        {/* Quick Navigation */}
        <motion.div
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-8"
        >
          {categories.map((cat) => (
            <a
              key={cat.title}
              href={`#${cat.title.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}
              className="glass-md rounded-lg p-3 border border-white/[0.06] text-center hover:border-white/[0.12] transition-all group"
            >
              <div className="w-2 h-2 rounded-full mx-auto mb-2" style={{ backgroundColor: cat.color }} />
              <span className="type-meta text-white/50 group-hover:text-white/80 transition-colors">{cat.title}</span>
              <span className="block type-caption text-white/25 mt-0.5">{cat.pages.length} pages</span>
            </a>
          ))}
        </motion.div>

        {/* Categories */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-6"
        >
          {categories.map((cat) => (
            <motion.section
              key={cat.title}
              id={cat.title.toLowerCase().replace(/[^a-z0-9]/g, "-")}
              variants={itemVariants}
              className="glass-md rounded-xl border border-white/[0.06] overflow-hidden"
            >
              {/* Category Header */}
              <div className="px-6 py-4 border-b border-white/[0.04] flex items-center gap-3">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                <div>
                  <h2 className="type-body font-bold text-white/85">{cat.title}</h2>
                  <p className="type-caption text-white/30">{cat.description}</p>
                </div>
                <span className="ml-auto type-meta text-white/20 font-mono">{cat.pages.length}</span>
              </div>

              {/* Pages Grid */}
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {cat.pages.map((page) => (
                  <Link
                    key={page.href}
                    href={page.href}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/[0.03] border border-transparent hover:border-white/[0.06] transition-all group"
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${cat.color}12`, border: `1px solid ${cat.color}25` }}
                    >
                      <page.icon className="w-4 h-4 opacity-80" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="type-body-sm font-semibold text-white/75 group-hover:text-white/95 truncate transition-colors">{page.label}</p>
                      <p className="type-caption text-white/30 truncate">{page.description}</p>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-white/15 group-hover:text-white/40 shrink-0 transition-all group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </div>
            </motion.section>
          ))}
        </motion.div>

        {/* Footer */}
        <motion.div
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          className="mt-8 glass-md rounded-xl p-6 border border-white/[0.06] text-center"
        >
          <p className="type-small text-white/30">
            © 2026 Predictive Corrosion Modeling Platform. All rights reserved.
          </p>
        </motion.div>
      </div>
    </LayoutShell>
  );
}
