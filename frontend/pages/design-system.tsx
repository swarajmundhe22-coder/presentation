import { useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  FlaskConical, ArrowRight, CheckCircle2,
  AlertOctagon, Palette, Box, Type, Layers,
  Zap, Activity, Shield, Database,
  Thermometer, Droplets, Clock
, Inbox, Loader } from "lucide-react";
import { LayoutShell } from "../components/LayoutShell";
import { EmptyState, SkeletonCard } from "../components/ui-states";
import {
  CorrosionButton,
  CorrosionCard,
  CorrosionInput,
  CorrosionModal,
  CorrosionTable,
  CorrosionBadge,
  CorrosionSkeleton,
  CorrosionToast,
  CorrosionTimeline,
  CorrosionChart,
  CorrosionMolecule,
  CorrosionSidebar,
  CorrosionLayout,
  CorrosionHeader,
  type ColumnDef,
} from "../components/ui";

/* ─── Demo Data ─── */

const sampleData = [
  { id: "1", name: "Mumbai Coastal Bridge", city: "Mumbai", risk: "High", rate: 0.0847, lifespan: 17.7, status: "Completed" },
  { id: "2", name: "Delhi Metro Viaduct", city: "Delhi", risk: "Moderate", rate: 0.0412, lifespan: 36.4, status: "Completed" },
  { id: "3", name: "Chennai Port Terminal", city: "Chennai", risk: "Critical", rate: 0.1523, lifespan: 9.8, status: "Completed" },
  { id: "4", name: "Kolkata Flyover", city: "Kolkata", risk: "Low", rate: 0.0198, lifespan: 75.8, status: "Completed" },
  { id: "5", name: "Bangalore IT Park", city: "Bangalore", risk: "Negligible", rate: 0.0089, lifespan: 168.5, status: "Completed" },
];

const tableColumns: ColumnDef<typeof sampleData[0]>[] = [
  { key: "name", header: "Asset Name", sortable: true },
  { key: "city", header: "City", sortable: true },
  {
    key: "risk",
    header: "Risk Level",
    sortable: true,
    render: (row) => (
      <CorrosionBadge
        variant={
          row.risk === "Critical" ? "active" :
          row.risk === "High" ? "pitting" :
          row.risk === "Moderate" ? "transient" : "passive"
        }
        size="sm"
      >
        {row.risk}
      </CorrosionBadge>
    ),
  },
  { key: "rate", header: "Rate (mm/yr)", align: "right" as const },
  { key: "lifespan", header: "Lifespan (yr)", align: "right" as const },
  { key: "status", header: "Status" },
];

/* ─── Section Wrapper ─── */

function Section({ title, subtitle, icon: Icon, children }: {
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-accent/10 border border-accent/20">
          <Icon className="w-5 h-5 text-accent" />
        </div>
        <div>
          <h2 className="text-xl font-black !mb-0 tracking-tight">{title}</h2>
          <p className="text-sm text-tertiary font-mono mt-0.5">{subtitle}</p>
        </div>
      </div>
      <div className="space-y-6">{children}</div>
    </motion.section>
  );
}

/* ─── Page ─── */

export default function DesignSystemPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [inputWithUnit, setInputWithUnit] = useState("45");
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState<Array<{ id: string; type: "passivation" | "depassivation" | "failure" | "info"; title: string; message?: string }>>([]);
  const [timelineYear, setTimelineYear] = useState(10);

  const showToast = (type: "passivation" | "depassivation" | "failure" | "info", title: string, message?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts(prev => [...prev, { id, type, title, message }]);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const timelineMilestones = [
    { year: 0, label: "Installation", state: "passive" as const, value: 0.0000, description: "Structure installed. Passive oxide layer intact. No corrosion activity detected." },
    { year: 3, label: "Initial Exposure", state: "passive" as const, value: 0.0042, description: "Early exposure phase. Minor surface oxidation within acceptable limits. Coating system fully functional." },
    { year: 7, label: "Coating Aging", state: "transient" as const, value: 0.0158, description: "Coating degradation begins. Micro-cracks form in epoxy layer. Chloride ingress accelerates at defects." },
    { year: 12, label: "Active Corrosion", state: "transient" as const, value: 0.0412, description: "Active corrosion on exposed steel. Rust staining visible. Annual inspection recommended." },
    { year: 18, label: "Pitting Onset", state: "pitting" as const, value: 0.0847, description: "Localized pitting detected on stainless steel components. Wall thickness reduction measured at 0.3mm." },
    { year: 25, label: "Advanced Decay", state: "pitting" as const, value: 0.1245, description: "Significant section loss. Structural capacity reduced by 15%. CP system recommended for submerged elements." },
    { year: 35, label: "Critical Threshold", state: "active" as const, value: 0.1890, description: "Approaching critical section loss (1.5mm). Structural reinforcement or replacement required within 5 years." },
    { year: 50, label: "End of Life", state: "active" as const, value: 0.2800, description: "Design life exceeded. Critical structural integrity risk. Full replacement or major rehabilitation mandatory." },
  ];

  const handleSimulateClick = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      showToast("passivation", "Simulation Complete", "Corrosion rate: 0.0412 mm/yr — ISO C3 category. Estimated lifespan: 36.4 years.");
    }, 2000);
  };

  return (
    <>
      <Head>
        <title>CORROSION Design System — Component Showcase</title>
        <meta name="description" content="Interactive showcase of the CORROSION Design System components for the Predictive Corrosion Modeling platform." />
      </Head>

      <LayoutShell
        title="CORROSION Design System"
        subtitle="Interactive component showcase — buttons, cards, inputs, modals, tables, badges, skeletons, and toast notifications."
      >
        <div className="space-y-12 pb-12">

          {/* ─── Hero Banner ─── */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="glass-illuminated p-8 relative overflow-hidden"
          >
            <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full opacity-[0.06] blur-3xl pointer-events-none" style={{ background: "radial-gradient(circle, #6b9eff, transparent)" }} />
            <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full opacity-[0.04] blur-3xl pointer-events-none" style={{ background: "radial-gradient(circle, #d946ef, transparent)" }} />
            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center gap-6">
              <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-accent/20 to-accent/5 border border-accent/30 shrink-0">
                <FlaskConical className="w-8 h-8 text-accent" />
              </div>
              <div className="flex-1">
                <h1 className="text-3xl md:text-4xl font-black tracking-tight !mb-2">
                  Electrochemical UI Library
                </h1>
                <p className="text-base text-tertiary max-w-2xl leading-relaxed">
                  A purpose-built design system for corrosion engineering — with cathode/anode/passive/pitting state variants,
                  cinematic animations, glassmorphism surfaces, and domain-specific formatters. Every component maps directly
                  to electrochemical concepts.
                </p>
                <div className="flex flex-wrap gap-2 mt-4">
                  {["Framer Motion", "Tailwind CSS", "TypeScript", "Glassmorphism", "Electrochemical States"].map(tag => (
                    <span key={tag} className="text-xs font-mono px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.06] text-white/40">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <Link
                href="/dashboard"
                className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent/20 border border-accent/30 text-sm font-bold text-accent hover:bg-accent/30 transition-all"
              >
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>

          {/* ─── Buttons ─── */}
          <Section title="CorrosionButton" subtitle="Electrochemical reaction buttons with ripple effects and state-based coloring" icon={Zap}>
            <div className="glass-telemetry p-6 space-y-6">
              {/* Variants */}
              <div>
                <p className="text-xs font-mono text-white/30 uppercase tracking-wider mb-3">Variants</p>
                <div className="flex flex-wrap gap-3">
                  <CorrosionButton variant="cathode" onClick={() => showToast("info", "Cathode Button", "Blue gradient — represents reduction reaction.")}>
                    Cathode
                  </CorrosionButton>
                  <CorrosionButton variant="anode" onClick={() => showToast("depassivation", "Anode Button", "Orange gradient — represents oxidation reaction.")}>
                    Anode
                  </CorrosionButton>
                  <CorrosionButton variant="passive" onClick={() => showToast("passivation", "Passive Button", "Green gradient — represents passivation state.")}>
                    Passive
                  </CorrosionButton>
                  <CorrosionButton variant="pitting" onClick={() => showToast("failure", "Pitting Button", "Purple gradient — represents localized attack.")}>
                    Pitting
                  </CorrosionButton>
                  <CorrosionButton variant="neutral">
                    Neutral
                  </CorrosionButton>
                </div>
              </div>

              {/* Sizes */}
              <div>
                <p className="text-xs font-mono text-white/30 uppercase tracking-wider mb-3">Sizes</p>
                <div className="flex flex-wrap items-center gap-3">
                  <CorrosionButton variant="cathode" size="sm">Small</CorrosionButton>
                  <CorrosionButton variant="cathode" size="md">Medium</CorrosionButton>
                  <CorrosionButton variant="cathode" size="lg">Large</CorrosionButton>
                  <CorrosionButton variant="cathode" size="xl">Extra Large</CorrosionButton>
                </div>
              </div>

              {/* States */}
              <div>
                <p className="text-xs font-mono text-white/30 uppercase tracking-wider mb-3">States</p>
                <div className="flex flex-wrap gap-3">
                  <CorrosionButton variant="cathode" icon={<Activity className="w-4 h-4" />} iconPosition="left">
                    With Icon
                  </CorrosionButton>
                  <CorrosionButton variant="cathode" icon={<ArrowRight className="w-4 h-4" />} iconPosition="right">
                    Right Icon
                  </CorrosionButton>
                  <CorrosionButton variant="cathode" loading={loading} onClick={handleSimulateClick}>
                    {loading ? "Computing..." : "Run Simulation"}
                  </CorrosionButton>
                  <CorrosionButton variant="cathode" disabled>
                    Disabled
                  </CorrosionButton>
                </div>
              </div>
            </div>
          </Section>

          {/* ─── Cards ─── */}
          <Section title="CorrosionCard" subtitle="Glassmorphism cards with electrochemical state visualization and hover effects" icon={Box}>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <CorrosionCard variant="steel" padding="md">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
                    <Shield className="w-4 h-4 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Steel Bridge Assessment</p>
                    <p className="text-xs text-tertiary font-mono">ISO C4 · Mumbai</p>
                  </div>
                </div>
                <p className="text-sm text-tertiary mb-3">
                  Carbon steel structure in marine-industrial environment. Moderate corrosion risk with seasonal variation.
                </p>
                <div className="flex gap-2">
                  <CorrosionBadge variant="transient" size="sm">Moderate</CorrosionBadge>
                  <CorrosionBadge variant="passive" size="sm">ISO C4</CorrosionBadge>
                </div>
              </CorrosionCard>

              <CorrosionCard variant="protected" padding="md" glow>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-teal-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Protected Structure</p>
                    <p className="text-xs text-tertiary font-mono">CP Active · 98.2%</p>
                  </div>
                </div>
                <p className="text-sm text-tertiary mb-3">
                  Cathodic protection system active. Structural health index within acceptable range.
                </p>
                <CorrosionBadge variant="passive" size="sm">Protected</CorrosionBadge>
              </CorrosionCard>

              <CorrosionCard variant="pitting" padding="md">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                    <AlertOctagon className="w-4 h-4 text-purple-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Critical Alert</p>
                    <p className="text-xs text-tertiary font-mono">Pitting Detected</p>
                  </div>
                </div>
                <p className="text-sm text-tertiary mb-3">
                  Localized pitting corrosion detected on stainless steel pipe. Immediate inspection required.
                </p>
                <CorrosionBadge variant="active" size="sm" pulse>Critical</CorrosionBadge>
              </CorrosionCard>
            </div>
          </Section>

          {/* ─── Inputs ─── */}
          <Section title="CorrosionInput" subtitle="Floating-label scientific inputs with unit display and error states" icon={Type}>
            <div className="glass-telemetry p-6">
              <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
                <CorrosionInput
                  label="Asset Name"
                  value={inputValue}
                  onChange={setInputValue}
                  placeholder="e.g. Mumbai Coastal Bridge"
                />
                <CorrosionInput
                  label="Corrosion Rate"
                  type="number"
                  value={inputWithUnit}
                  onChange={setInputWithUnit}
                  unit="mm/yr"
                  placeholder="0.000"
                />
                <CorrosionInput
                  label="Temperature"
                  type="number"
                  value="25"
                  onChange={() => {}}
                  unit="°C"
                  icon={<Thermometer className="w-4 h-4" />}
                />
                <CorrosionInput
                  label="Humidity"
                  type="number"
                  value="65"
                  onChange={() => {}}
                  unit="%"
                  icon={<Droplets className="w-4 h-4" />}
                />
                <CorrosionInput
                  label="With Error"
                  value=""
                  onChange={() => {}}
                  error="This field is required for simulation"
                />
                <CorrosionInput
                  label="Disabled Input"
                  value="Read-only value"
                  onChange={() => {}}
                  disabled
                />
              </div>
            </div>
          </Section>

          {/* ─── Badges ─── */}
          <Section title="CorrosionBadge" subtitle="Status indicators mapped to electrochemical corrosion states" icon={Palette}>
            <div className="glass-telemetry p-6 space-y-4">
              <div>
                <p className="text-xs font-mono text-white/30 uppercase tracking-wider mb-3">Corrosion States</p>
                <div className="flex flex-wrap gap-2">
                  <CorrosionBadge variant="passive" size="sm">Passive</CorrosionBadge>
                  <CorrosionBadge variant="active" size="sm">Active</CorrosionBadge>
                  <CorrosionBadge variant="transient" size="sm">Transient</CorrosionBadge>
                  <CorrosionBadge variant="pitting" size="sm">Pitting</CorrosionBadge>
                  <CorrosionBadge variant="crevice" size="sm">Crevice</CorrosionBadge>
                </div>
              </div>
              <div>
                <p className="text-xs font-mono text-white/30 uppercase tracking-wider mb-3">With Pulse Animation</p>
                <div className="flex flex-wrap gap-2">
                  <CorrosionBadge variant="passive" size="md" pulse>Passive (Pulsing)</CorrosionBadge>
                  <CorrosionBadge variant="active" size="md" pulse>Active (Pulsing)</CorrosionBadge>
                  <CorrosionBadge variant="pitting" size="md" pulse>Pitting (Pulsing)</CorrosionBadge>
                </div>
              </div>
              <div>
                <p className="text-xs font-mono text-white/30 uppercase tracking-wider mb-3">Sizes</p>
                <div className="flex flex-wrap items-center gap-2">
                  <CorrosionBadge variant="passive" size="sm">Small</CorrosionBadge>
                  <CorrosionBadge variant="passive" size="md">Medium</CorrosionBadge>
                  <CorrosionBadge variant="passive" size="lg">Large</CorrosionBadge>
                </div>
              </div>
            </div>
          </Section>

          {/* ─── Table ─── */}
          <Section title="CorrosionTable" subtitle="Sortable data table with pagination and corrosion state row indicators" icon={Layers}>
            <div className="glass-telemetry overflow-hidden">
              <CorrosionTable
                data={sampleData}
                columns={tableColumns}
                sortable
                pagination
                pageSize={5}
                onRowClick={(row) => showToast("info", `Selected: ${row.name}`, `City: ${row.city} · Risk: ${row.risk} · Rate: ${row.rate} mm/yr`)}
              />
            </div>
          </Section>

          {/* ─── Modal ─── */}
          <Section title="CorrosionModal" subtitle="Animated modal dialog with overlay and spring transitions" icon={Box}>
            <div className="glass-telemetry p-6">
              <div className="flex flex-wrap gap-3">
                <CorrosionButton variant="cathode" onClick={() => setModalOpen(true)}>
                  Open Modal
                </CorrosionButton>
                <CorrosionButton variant="neutral" onClick={() => showToast("info", "Info Toast", "Toast notifications appear in the bottom-right corner.")}>
                  Show Toast
                </CorrosionButton>
                <CorrosionButton variant="passive" onClick={() => showToast("passivation", "Passivation Complete", "Protective oxide layer formed. Corrosion rate reduced to negligible levels.")}>
                  Success Toast
                </CorrosionButton>
                <CorrosionButton variant="anode" onClick={() => showToast("depassivation", "Depassivation Warning", "Passive layer breakdown detected. Monitor for accelerated corrosion.")}>
                  Warning Toast
                </CorrosionButton>
                <CorrosionButton variant="pitting" onClick={() => showToast("failure", "Critical Failure", "Structural integrity below threshold. Immediate intervention required.")}>
                  Error Toast
                </CorrosionButton>
              </div>

              <CorrosionModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title="Corrosion Prediction Report"
                subtitle="ISO 9223:2012 analysis for Mumbai Coastal Bridge"
                size="lg"
                footer={
                  <div className="flex items-center gap-3">
                    <CorrosionButton variant="neutral" size="sm" onClick={() => setModalOpen(false)}>
                      Close
                    </CorrosionButton>
                    <CorrosionButton variant="cathode" size="sm" onClick={() => { setModalOpen(false); showToast("passivation", "Report Exported", "PDF report saved to your downloads folder."); }}>
                      Export PDF
                    </CorrosionButton>
                  </div>
                }
              >
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                      <p className="text-xs font-mono text-white/30 mb-1">Corrosion Rate</p>
                      <p className="text-lg font-bold text-accent">0.0847 mm/yr</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                      <p className="text-xs font-mono text-white/30 mb-1">Estimated Lifespan</p>
                      <p className="text-lg font-bold text-teal-400">17.7 years</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                      <p className="text-xs font-mono text-white/30 mb-1">Risk Classification</p>
                      <p className="text-lg font-bold text-amber-400">High</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                      <p className="text-xs font-mono text-white/30 mb-1">Confidence Score</p>
                      <p className="text-lg font-bold text-blue">85%</p>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                    <p className="text-xs font-mono text-white/30 mb-2">Recommendation</p>
                    <p className="text-sm text-tertiary leading-relaxed">
                      Apply protective coating system (ISO 12944 C4 compatible) to all exposed steel elements.
                      Schedule annual visual inspection for reinforcement bars. Consider cathodic protection
                      for submerged components.
                    </p>
                  </div>
                </div>
              </CorrosionModal>
            </div>
          </Section>

          {/* ─── Design Tokens ─── */}
          <Section title="Design Tokens" subtitle="Electrochemical color palette, animation easings, and typography scale" icon={Palette}>
            <div className="glass-telemetry p-6 space-y-6">
              {/* Color Palette */}
              <div>
                <p className="text-xs font-mono text-white/30 uppercase tracking-wider mb-3">Electrochemical State Colors</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {[
                    { name: "Cathode", color: "#03a9f4", gradient: "from-[#03a9f4] to-[#0288d1]", desc: "Reduction" },
                    { name: "Anode", color: "#ff9800", gradient: "from-[#ff9800] to-[#f57c00]", desc: "Oxidation" },
                    { name: "Passive", color: "#4caf50", gradient: "from-[#4caf50] to-[#388e3c]", desc: "Protected" },
                    { name: "Pitting", color: "#d500f9", gradient: "from-[#d500f9] to-[#aa00ff]", desc: "Localized" },
                    { name: "Neutral", color: "#9e9e9e", gradient: "from-white/[0.06] to-white/[0.04]", desc: "Default" },
                  ].map(c => (
                    <div key={c.name} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                      <div className={`w-full h-8 rounded-lg bg-gradient-to-br ${c.gradient} mb-2`} />
                      <p className="text-sm font-bold text-white/80">{c.name}</p>
                      <p className="text-xs font-mono text-white/30">{c.color}</p>
                      <p className="text-xs text-white/20 mt-0.5">{c.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Animation Easings */}
              <div>
                <p className="text-xs font-mono text-white/30 uppercase tracking-wider mb-3">Animation Easings</p>
                <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { name: "Spring", desc: "Stiffness 300, Damping 24", example: "0 0 0.2 1" },
                    { name: "Cinematic", desc: "Smooth reveal", example: "0.16 1 0.3 1" },
                    { name: "Electrochemical", desc: "Reaction kinetics", example: "0.22 1 0.36 1" },
                    { name: "Bounce", desc: "Playful feedback", example: "0.68 -0.55 0.265 1.55" },
                  ].map(e => (
                    <div key={e.name} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                      <div className="w-full h-6 rounded-lg bg-white/[0.04] mb-2 flex items-center justify-center overflow-hidden">
                        <motion.div
                          className="w-4 h-4 rounded-full bg-accent/60"
                          animate={{ x: [0, 60, 0] }}
                          transition={{ duration: 2, ease: e.example.includes("-0.55") ? [0.68, -0.55, 0.265, 1.55] : e.example.includes("0.16") ? [0.16, 1, 0.3, 1] : e.example.includes("0.22") ? [0.22, 1, 0.36, 1] : [0, 0, 0.2, 1], repeat: Infinity }}
                        />
                      </div>
                      <p className="text-sm font-bold text-white/80">{e.name}</p>
                      <p className="text-xs text-white/30 mt-0.5">{e.desc}</p>
                      <p className="text-xs font-mono text-white/20 mt-0.5">[{e.example}]</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Typography Scale */}
              <div>
                <p className="text-xs font-mono text-white/30 uppercase tracking-wider mb-3">Typography Scale</p>
                <div className="space-y-2">
                  {[
                    { size: "text-3xl", weight: "font-black", label: "Heading 1", sample: "Corrosion Rate" },
                    { size: "text-xl", weight: "font-black", label: "Heading 2", sample: "Material Properties" },
                    { size: "text-base", weight: "font-semibold", label: "Body", sample: "ISO 9223 dose-response function for carbon steel first-year corrosion rate." },
                    { size: "text-sm", weight: "font-medium", label: "Caption", sample: "Environmental parameters affect corrosion kinetics" },
                    { size: "text-xs font-mono", weight: "font-normal", label: "Code / Data", sample: "0.0847 mm/yr · ISO C4 · 17.7yr lifespan" },
                  ].map(t => (
                    <div key={t.label} className="flex items-baseline gap-4 p-2 rounded-lg hover:bg-white/[0.02]">
                      <span className="text-xs font-mono text-white/25 w-24 shrink-0">{t.label}</span>
                      <span className={`${t.size} ${t.weight} text-white/70 truncate`}>{t.sample}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Section>

          {/* ─── Combined Mockup ─── */}
          <Section title="Dashboard Mockup" subtitle="How all components combine in a real engineering dashboard context" icon={Activity}>
            <div className="glass-illuminated p-6 space-y-4">
              {/* KPI Row */}
              <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: "Corrosion Rate", value: "0.0847", unit: "mm/yr", badge: "High", badgeVariant: "pitting" as const, color: "text-amber-400" },
                  { label: "Lifespan", value: "17.7", unit: "years", badge: "Moderate", badgeVariant: "transient" as const, color: "text-blue" },
                  { label: "Risk Score", value: "72", unit: "/100", badge: "Elevated", badgeVariant: "pitting" as const, color: "text-purple-400" },
                  { label: "Health Index", value: "58", unit: "%", badge: "Fair", badgeVariant: "transient" as const, color: "text-teal-400" },
                ].map(kpi => (
                  <CorrosionCard key={kpi.label} variant="steel" padding="sm">
                    <p className="text-xs text-white/40 font-mono mb-1">{kpi.label}</p>
                    <div className="flex items-end gap-2 mb-2">
                      <span className={`text-2xl font-black ${kpi.color}`}>{kpi.value}</span>
                      <span className="text-xs text-white/30 mb-1">{kpi.unit}</span>
                    </div>
                    <CorrosionBadge variant={kpi.badgeVariant} size="sm">{kpi.badge}</CorrosionBadge>
                  </CorrosionCard>
                ))}
              </div>

              {/* Progress bars */}
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                <p className="text-xs font-mono text-white/30 mb-3">Material Degradation Progress</p>
                <div className="space-y-3">
                  {[
                    { name: "Carbon Steel", pct: 78, color: "bg-amber-500" },
                    { name: "Rebar Fe500", pct: 62, color: "bg-purple-500" },
                    { name: "Stainless 316L", pct: 12, color: "bg-emerald-500" },
                    { name: "Epoxy Coating", pct: 35, color: "bg-blue" },
                  ].map(mat => (
                    <div key={mat.name} className="flex items-center gap-3">
                      <span className="text-xs text-white/50 w-28 shrink-0 truncate">{mat.name}</span>
                      <div className="flex-1 h-2 rounded-full bg-white/[0.04] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${mat.pct}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                          className={`h-full rounded-full ${mat.color}`}
                          style={{ opacity: 0.7 + (mat.pct / 100) * 0.3 }}
                        />
                      </div>
                      <span className="text-xs font-mono text-white/40 w-10 text-right">{mat.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Timeline mockup */}
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.05] relative">
                <p className="text-xs font-mono text-white/30 mb-3">Degradation Timeline</p>
                <div className="flex items-center gap-1 relative">
                  {[
                    { year: 0, label: "Install", state: "passive", pct: 0 },
                    { year: 5, label: "Initial", state: "passive", pct: 15 },
                    { year: 10, label: "Moderate", state: "transient", pct: 35 },
                    { year: 15, label: "Advanced", state: "pitting", pct: 65 },
                    { year: 20, label: "Critical", state: "active", pct: 90 },
                  ].map((m, i) => (
                    <div key={m.year} className="flex-1 flex flex-col items-center gap-1">
                      <div className={`w-3 h-3 rounded-full ${
                        m.state === "passive" ? "bg-emerald-400" :
                        m.state === "transient" ? "bg-amber-400" :
                        m.state === "pitting" ? "bg-purple-400" : "bg-red-400"
                      }`} />
                      <span className="text-[10px] font-mono text-white/30">{m.year}yr</span>
                      <span className="text-[9px] text-white/20 text-center leading-tight">{m.label}</span>
                    </div>
                  ))}
                  {/* Connecting line */}
                  <div className="absolute left-[calc(12.5%+6px)] right-[calc(12.5%+6px)] h-[2px] -mt-[18px] bg-gradient-to-r from-emerald-400 via-amber-400 to-red-400 opacity-30" />
                </div>
              </div>
            </div>
          </Section>

          {/* ─── Timeline ─── */}
          <Section title="CorrosionTimeline" subtitle="Interactive degradation timeline with scrubber, milestone markers, and state visualization" icon={Clock}>
            <div className="glass-telemetry p-6">
              <p className="text-xs font-mono text-white/30 uppercase tracking-wider mb-4">Drag the scrubber or click milestones to explore degradation stages</p>
              <CorrosionTimeline
                currentYear={timelineYear}
                onScrub={setTimelineYear}
                milestones={timelineMilestones}
              />
            </div>
          </Section>

          {/* ─── Skeletons ─── */}
          <Section title="CorrosionSkeleton" subtitle="Loading placeholder components with shimmer animation" icon={Clock}>
            <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
              <div>
                <p className="text-xs font-mono text-white/30 uppercase tracking-wider mb-3">Card Skeletons</p>
                <div className="space-y-3">
                  <CorrosionSkeleton variant="rounded" height={120} />
                  <CorrosionSkeleton variant="rounded" height={80} />
                </div>
              </div>
              <div>
                <p className="text-xs font-mono text-white/30 uppercase tracking-wider mb-3">Text & Circular</p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <CorrosionSkeleton variant="circular" width={48} height={48} />
                    <div className="flex-1 space-y-2">
                      <CorrosionSkeleton variant="text" width="70%" />
                      <CorrosionSkeleton variant="text" width="50%" />
                    </div>
                  </div>
                  <CorrosionSkeleton variant="text" width="100%" />
                  <CorrosionSkeleton variant="text" width="85%" />
                  <CorrosionSkeleton variant="text" width="60%" />
                </div>
              </div>
            </div>
          </Section>

          {/* ─── EmptyState & UI States ─── */}
          <Section title="EmptyState" subtitle="Empty content placeholders with illustrations, titles, descriptions, and CTAs" icon={Inbox}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <EmptyState
                title="No Reports Yet"
                description="Create your first corrosion report to get started with analysis."
                illustration="reports"
                primaryAction={{ label: 'Create Report', onClick: () => {} }}
              />
              <EmptyState
                title="No Projects Found"
                description="Start a new project to track infrastructure assets and their corrosion profiles."
                illustration="projects"
              />
              <EmptyState
                title="Search Returned No Results"
                description="Try adjusting your filters or search terms to find what you're looking for."
                illustration="search"
                secondaryAction={{ label: 'Clear Filters', onClick: () => {} }}
              />
            </div>
          </Section>

          <Section title="SkeletonCard" subtitle="Animated loading placeholders for cards and content blocks" icon={Loader}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <SkeletonCard lines={3} />
              <SkeletonCard lines={4} avatar />
              <SkeletonCard lines={2} image />
            </div>
          </Section>

          {/* ─── Charts ─── */}
          <Section title="CorrosionChart" subtitle="Multi-type chart component — degradation curves, Tafel plots, bar, line, pie, and risk heatmaps" icon={Activity}>
            <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
              <CorrosionChart
                type="degradation"
                title="Degradation Curve"
                subtitle="Corrosion rate over 50-year service life"
                height={260}
                threshold={0.15}
                uncertainty
                data={[
                  { label: "0yr", value: 0.0000, uncertainty: 0.001 },
                  { label: "5yr", value: 0.0042, uncertainty: 0.003 },
                  { label: "10yr", value: 0.0158, uncertainty: 0.008 },
                  { label: "15yr", value: 0.0412, uncertainty: 0.012 },
                  { label: "20yr", value: 0.0847, uncertainty: 0.020 },
                  { label: "25yr", value: 0.1245, uncertainty: 0.028 },
                  { label: "30yr", value: 0.1580, uncertainty: 0.035 },
                  { label: "40yr", value: 0.2200, uncertainty: 0.045 },
                  { label: "50yr", value: 0.2800, uncertainty: 0.055 },
                ]}
              />
              <CorrosionChart
                type="bar"
                title="Material Comparison"
                subtitle="Corrosion rates by material type"
                height={260}
                data={[
                  { label: "Carbon Steel", value: 0.0847, color: "#C49B3D" },
                  { label: "Stainless 316L", value: 0.0042, color: "#2D8A7B" },
                  { label: "Galvanized", value: 0.0285, color: "#6B9EFF" },
                  { label: "Rebar Fe500", value: 0.0612, color: "#C94444" },
                  { label: "Epoxy Coated", value: 0.0128, color: "#4A8C6E" },
                ]}
              />
              <CorrosionChart
                type="pie"
                title="Risk Distribution"
                subtitle="Asset risk classification breakdown"
                height={260}
                data={[
                  { label: "Negligible", value: 12, color: "#2D8A7B" },
                  { label: "Low", value: 28, color: "#4A8C6E" },
                  { label: "Moderate", value: 35, color: "#D49B3D" },
                  { label: "High", value: 18, color: "#B85533" },
                  { label: "Critical", value: 7, color: "#C94444" },
                ]}
              />
              <CorrosionChart
                type="line"
                title="Monitoring Trend"
                subtitle="Monthly corrosion rate readings"
                height={260}
                data={[
                  { label: "Jan", value: 0.042 },
                  { label: "Feb", value: 0.039 },
                  { label: "Mar", value: 0.045 },
                  { label: "Apr", value: 0.052 },
                  { label: "May", value: 0.061 },
                  { label: "Jun", value: 0.078 },
                  { label: "Jul", value: 0.089 },
                  { label: "Aug", value: 0.095 },
                  { label: "Sep", value: 0.072 },
                  { label: "Oct", value: 0.055 },
                  { label: "Nov", value: 0.044 },
                  { label: "Dec", value: 0.041 },
                ]}
              />
            </div>
          </Section>

          {/* ─── Molecules ─── */}
          <Section title="CorrosionMolecule" subtitle="Animated SVG visualizations of electrochemical concepts" icon={Database}>
            <div className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <CorrosionMolecule type="electron-transfer" size={200} />
              <CorrosionMolecule type="ion-migration" size={200} />
              <CorrosionMolecule type="galvanic-couple" size={200} />
              <CorrosionMolecule type="passive-layer" size={200} />
            </div>
          </Section>

          {/* ─── Live Toast Container ─── */}
          <div className="fixed bottom-6 right-6 z-[90] flex flex-col gap-3 max-w-sm">
            <AnimatePresence>
              {toasts.map((toast) => (
                <CorrosionToast
                  key={toast.id}
                  id={toast.id}
                  type={toast.type}
                  title={toast.title}
                  message={toast.message}
                  duration={5000}
                  onClose={removeToast}
                />
              ))}
            </AnimatePresence>
          </div>

          {/* ─── Footer ─── */}
          <div className="text-center pt-8 border-t border-white/[0.04]">
            <p className="text-xs font-mono text-white/20">
              CORROSION Design System · Predictive Corrosion Modeling Platform · GIFIP v3.2
            </p>
          </div>
        </div>
      </LayoutShell>
    </>
  );
}
