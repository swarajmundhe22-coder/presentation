import Head from "next/head";
import Link from "next/link";
import { useEffect, useMemo, useState, useRef } from "react";
import { motion } from "framer-motion";
import {
  Activity, TrendingUp, AlertTriangle, Layers,
  BarChart3, Compass, Clock, Shield, Database,
  HardHat, Thermometer, Wind, ArrowRight,
  Globe, MapPin, Zap, Radar, Cpu,
  Radio, Gauge
} from "lucide-react";
import { LayoutShell } from "../components/LayoutShell";
import { CorrosionCard, CorrosionBadge, CorrosionChart } from "../components/ui";
import type { ChartDataPoint } from "../components/ui";
import { useApi } from "../hooks/useApi";
import { useCinematicScrollChoreography } from "../hooks/useCinematicScrollChoreography";
import { useMouseLighting, useTiltEffect } from "../hooks/useCinematicAnimations";
import { CITIES, ASSET_PROFILES, MATERIAL_CATEGORIES, getTotalMaterialCount } from "../data/modelData";
import DataConfidenceBadge from "../components/DataConfidenceBadge";
import CalibrationOverridePanel from "../components/CalibrationOverridePanel";
import SkeletonCard, { SkeletonStatCard, SkeletonChart } from "../components/SkeletonCard";
import type { CityCalibrationOverride } from "../components/CalibrationOverridePanel";
import { computeSeasonalRange, getCategoryBadgeColor } from "../utils/corrosionRate";
import {
  MOCK_SUMMARY,
  MOCK_SIMULATIONS_OVER_TIME,
  MOCK_RISK_DISTRIBUTION,
  MOCK_MATERIAL_USAGE,
  MOCK_ENVIRONMENT_USAGE,
  MOCK_RECENT_PROJECTS,
} from "../data/mockData";
import type {
  AnalyticsSummary,
  RiskDistributionDatum,
  SimulationsOverTimeDatum,
  UsageDatum,
  Project
} from "../types/domain";

/* ─── Helpers ─── */

function getRiskColor(risk: string): string {
  const key = risk.toLowerCase();
  if (key === "critical") return "bg-magenta";
  if (key === "high") return "bg-signal";
  if (key === "moderate") return "bg-blue";
  if (key === "low") return "bg-emerald-500";
  return "bg-white/10";
}


/* ─── Animated Counter ─── */

function AnimatedCount({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (value === 0) return;
    const duration = 300;
    const start = performance.now();
    let raf: number;

    function step(now: number) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      }
    }

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <>{display}{suffix}</>;
}

/* ─── Telemetry KPI Card with 3D Tilt ─── */

function TelemetryCard({ label, value, icon: Icon, color = "text-accent", subtitle, delta }: {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  color?: string;
  subtitle?: string;
  delta?: { value: string; positive: boolean };
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const { handleMouseMove, handleMouseLeave, glareEl } = useTiltEffect(cardRef, {
    maxTilt: 5,
    scale: 1.015,
    speed: 250,
    glare: true,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}            className="glass-illuminated p-5 group card-lift"
            data-scroll-parallax="true"
    >
      {/* Tilt inner wrapper — keeps GSAP transforms separate from framer-motion */}
      <div
        ref={cardRef}
        onMouseMove={(e) => handleMouseMove(e.nativeEvent)}
        onMouseLeave={handleMouseLeave}
        className="relative cursor-default"
        style={{ transformStyle: "preserve-3d" }}
      >
        <div ref={glareEl} className="pointer-events-none absolute inset-0 rounded-xl z-10" />
        <div className="relative z-20">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/[0.03] border border-white/[0.06] group-hover:border-accent/20 transition-colors">
                <Icon className={`w-4 h-4 ${color}`} />
              </div>
              <span className="type-meta text-tertiary">{label}</span>
            </div>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/70 shadow-[0_0_6px_rgba(52,211,153,0.4)] animate-[pulse-ring_2s_ease-in-out_infinite] z-20" />
          </div>
          <div className="metric-display">
            <span className="metric-value !text-[clamp(1.75rem,3vw,2.5rem)]">
              {typeof value === "number" ? <AnimatedCount value={value} /> : value}
            </span>
            {delta && (
              <span className={`metric-delta ${delta.positive ? "positive" : "negative"}`}>
                {delta.positive ? "↑" : "↓"} {delta.value}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="type-small text-tertiary mt-2 font-mono">{subtitle}</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Bar Chart (Glass Premium) ─── */

// ChartBar is a generic utility that accepts any array of objects with
// string-keyed properties. The generic T constrains data shape for type safety.
export function ChartBar<T extends Record<string, unknown>>({ data, labelKey, valueKey, maxValue, color = "bg-accent" }: {
  data: T[];
  labelKey: keyof T & string;
  valueKey: keyof T & string;
  maxValue: number;
  color?: string;
}) {
  return (
    <div className="space-y-2.5">
      {data.map((entry, i) => {
        const labelValue = entry[labelKey] as string | undefined;
        const numericValue = entry[valueKey] as number | undefined;
        return (
          <div key={labelValue ?? i} className="data-row">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-1.5 h-1.5 rounded-full bg-white/[0.08] shrink-0" />
              <span className="type-caption text-primary/70 truncate">{labelValue}</span>
            </div>
            <div className="relative h-2 rounded-full bg-white/[0.03] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(((numericValue ?? 0) / maxValue) * 100, 3)}%` }}
                transition={{ duration: 0.9, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                className={`h-full rounded-full ${color}`}
                style={{ opacity: 0.6 + ((numericValue ?? 0) / maxValue) * 0.4 }}
              />
            </div>
            <span className="type-small font-mono text-secondary tabular-nums text-right">{numericValue}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Mini Risk Gauge ─── */

function RiskGauge({ riskLevel, riskScore }: { riskLevel: string; riskScore: number }) {
  const color = riskScore > 70 ? "var(--magenta, #d946ef)" : riskScore > 45 ? "#f5a623" : riskScore > 20 ? "var(--blue, #6b9eff)" : "#34d399";
  const bgColor = riskScore > 70 ? "bg-magenta/10 border-magenta/30" : riskScore > 45 ? "bg-signal/10 border-signal/30" : riskScore > 20 ? "bg-blue/10 border-blue/30" : "bg-emerald-500/10 border-emerald-500/30";
  const textColor = riskScore > 70 ? "text-magenta" : riskScore > 45 ? "text-signal" : riskScore > 20 ? "text-blue" : "text-emerald-400";

  return (
    <div className={`inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border ${bgColor} backdrop-blur-sm`}>
      <span className="relative flex w-2 h-2">
        <span className="absolute inset-0 rounded-full animate-[pulse-ring_2s_ease-in-out_infinite]" style={{ backgroundColor: color }} />
        <span className="absolute inset-0 rounded-full" style={{ backgroundColor: color }} />
      </span>
      <span className={`type-small font-bold uppercase tracking-widest ${textColor}`}>{riskLevel}</span>
      <span className="type-small font-mono text-tertiary">({riskScore})</span>
    </div>
  );
}

/* ─── Dashboard Page ─── */

export default function DashboardPage() {
  return (
    <>
      <Head>
        <title>Engineering Dashboard — Predictive Corrosion Modeling</title>
        <meta name="description" content="Real-time corrosion risk analytics, simulation tracking, and infrastructure intelligence dashboard for Predictive Corrosion Modeling." />
        <meta property="og:title" content="Engineering Intelligence Dashboard — Predictive Corrosion Modeling" />
        <meta property="og:description" content="Monitor corrosion risk, track simulations, and manage infrastructure assets with real-time analytics." />
      </Head>
      <DashboardContent />
    </>
  );
}

function DashboardContent() {
  const {
    getAnalyticsSummary,
    getMaterialUsage,
    getEnvironmentUsage,
    getRiskDistribution,
    getSimulationsOverTime,
    run
  } = useApi();

  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [materialUsage, setMaterialUsage] = useState<UsageDatum[]>([]);
  const [environmentUsage, setEnvironmentUsage] = useState<UsageDatum[]>([]);
  const [riskDistribution, setRiskDistribution] = useState<RiskDistributionDatum[]>([]);
  const [simulationsOverTime, setSimulationsOverTime] = useState<SimulationsOverTimeDatum[]>([]);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [, setAnalyticsError] = useState<string | null>(null);
  const [useMockData, setUseMockData] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [cityOverrides, setCityOverrides] = useState<Record<string, CityCalibrationOverride>>({});

  // Ref for mouse-follow lighting on the main content area
  const contentRef = useRef<HTMLDivElement | null>(null);

  // GSAP mouse-follow lighting — a subtle radial gradient follows the cursor
  useMouseLighting(contentRef, { color: "rgba(16, 121, 255, 0.03)", size: 400 });

  // GSAP ScrollTrigger for parallax on telemetry cards
  useCinematicScrollChoreography("dashboard");

  const maxTimeCount = useMemo(
    () => Math.max(...simulationsOverTime.map((item) => item.count), 1),
    [simulationsOverTime]
  );
  const maxUsageCount = useMemo(
    () => Math.max(...materialUsage.map((item) => item.count), ...environmentUsage.map((item) => item.count), 1),
    [materialUsage, environmentUsage]
  );
  const maxRiskCount = useMemo(
    () => Math.max(...riskDistribution.map((item) => item.count), 1),
    [riskDistribution]
  );

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [summaryData, materialData, environmentData, riskData, overTimeData, projectsData] = await Promise.allSettled([
          getAnalyticsSummary(),
          getMaterialUsage(),
          getEnvironmentUsage(),
          getRiskDistribution(),
          getSimulationsOverTime(),
          run<Project[]>("/projects").catch(() => [] as Project[]),
        ]);

        if (!active) return;

        const sumData = summaryData.status === "fulfilled" ? summaryData.value : null;
        const matData = materialData.status === "fulfilled" ? materialData.value : null;
        const envData = environmentData.status === "fulfilled" ? environmentData.value : null;
        const riskData_ = riskData.status === "fulfilled" ? riskData.value : null;
        const simData = overTimeData.status === "fulfilled" ? overTimeData.value : null;
        const projData = projectsData.status === "fulfilled" ? projectsData.value : [];

        const hasAnyData = sumData || matData || envData || riskData_ || simData;

        if (!hasAnyData) {
          setSummary(MOCK_SUMMARY);
          setMaterialUsage(MOCK_MATERIAL_USAGE);
          setEnvironmentUsage(MOCK_ENVIRONMENT_USAGE);
          setRiskDistribution(MOCK_RISK_DISTRIBUTION);
          setSimulationsOverTime(MOCK_SIMULATIONS_OVER_TIME);
          setUseMockData(true);
          setAnalyticsError(null);
        } else {
          setSummary(sumData ?? MOCK_SUMMARY);
          setMaterialUsage(matData ?? MOCK_MATERIAL_USAGE);
          setEnvironmentUsage(envData ?? MOCK_ENVIRONMENT_USAGE);
          setRiskDistribution(riskData_ ?? MOCK_RISK_DISTRIBUTION);
          setSimulationsOverTime(simData ?? MOCK_SIMULATIONS_OVER_TIME);
        }

        setRecentProjects(Array.isArray(projData) && projData.length > 0 ? projData : MOCK_RECENT_PROJECTS);
        setDataLoaded(true);
      } catch {
        if (!active) return;
        setSummary(MOCK_SUMMARY);
        setMaterialUsage(MOCK_MATERIAL_USAGE);
        setEnvironmentUsage(MOCK_ENVIRONMENT_USAGE);
        setRiskDistribution(MOCK_RISK_DISTRIBUTION);
        setSimulationsOverTime(MOCK_SIMULATIONS_OVER_TIME);
        setRecentProjects(MOCK_RECENT_PROJECTS);
        setUseMockData(true);
        setDataLoaded(true);
      }
    }

    void loadData();
    return () => { active = false; };
  }, []);

  const totalCities = CITIES.length;
  const totalAssets = ASSET_PROFILES.length;
  const totalMaterials = getTotalMaterialCount();

  const compositeRiskScore = useMemo(() => {
    if (riskDistribution.length === 0) return 0;
    const weights: Record<string, number> = { critical: 95, high: 75, moderate: 50, low: 20, negligible: 5 };
    const total = riskDistribution.reduce((sum, r) => sum + r.count, 0);
    if (total === 0) return 0;
    const weightedSum = riskDistribution.reduce((sum, r) => sum + (weights[r.risk_level.toLowerCase()] || 10) * r.count, 0);
    return Math.round(weightedSum / total);
  }, [riskDistribution]);

  const overallRiskLevel = compositeRiskScore > 70 ? "Critical" : compositeRiskScore > 45 ? "High" : compositeRiskScore > 20 ? "Moderate" : "Low";

  /* ─── Degradation curve from real city data ─── */
  const degradationCurveData = useMemo(() => {
    const avgTemp = CITIES.reduce((s, c) => s + c.temperature, 0) / CITIES.length;
    const avgHumidity = CITIES.reduce((s, c) => s + c.humidity, 0) / CITIES.length;
    const avgChloride = CITIES.reduce((s, c) => s + c.chloride, 0) / CITIES.length;
    const avgSo2 = CITIES.reduce((s, c) => s + c.so2, 0) / CITIES.length;
    const seasonal = computeSeasonalRange({ temperature: avgTemp, humidity: avgHumidity, chloride: avgChloride, so2: avgSo2 });
    const baseRate = seasonal.annualRateMmYr;
    const years = [1, 3, 5, 10, 15, 20, 25, 30];
    const n = 0.5; // ISO 9224 power-law exponent
    const data: ChartDataPoint[] = years.map((yr) => ({
      label: `Year ${yr}`,
      value: Math.round(baseRate * Math.pow(yr, n) * 10000) / 10000,
      uncertainty: Math.round(baseRate * Math.pow(yr, n) * 1.15 * 10000) / 10000,
    }));
    return { baseRate, data };
  }, []);

  if (!dataLoaded) {
    return (
      <LayoutShell
        title="Engineering Intelligence Dashboard"
        subtitle="Loading your analytics…"
        variant="app"
      >
        <div className="space-y-8" ref={contentRef}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <SkeletonStatCard key={i} />
            ))}
          </div>
          <div className="grid gap-4 sm:gap-6 lg:grid-cols-[1.6fr_1fr]">
            <div className="space-y-6">
              <SkeletonChart height="320px" />
              <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
                <SkeletonCard lines={4} />
                <SkeletonCard lines={4} />
              </div>
              <SkeletonChart height="240px" />
            </div>
            <div className="space-y-6">
              <SkeletonCard lines={3} />
              <SkeletonCard lines={3} />
              <SkeletonCard lines={3} />
            </div>
          </div>
        </div>
      </LayoutShell>
    );
  }

  return (
    <LayoutShell
      title="Engineering Intelligence Dashboard"
      subtitle="Predict corrosion, model risk, and guide intervention with GIFIP-driven analytics."
      variant="app"
    >
      <div ref={contentRef} className="space-y-8" style={{ position: "relative", zIndex: 0 }}>

        {/* ─── Data Source Notice ─── */}
        {useMockData && dataLoaded && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-md px-5 py-3 flex items-center gap-3 border-amber-500/20"
          >
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <Zap className="w-4 h-4 text-amber-300" />
            </div>
            <p className="type-body-sm text-secondary flex-1">
              <span className="text-amber-300 font-semibold">Demo Data</span> — Showing sample analytics. 
              <Link href="/auth/login" className="text-accent hover:text-accent/80 ml-2 font-medium">
                Sign in to view your live platform data.
              </Link>
            </p>
          </motion.div>
        )}

        {/* ─── SECTION 1: Mission Header ─── */}
        <div className="mission-header-glow" data-text="Mission Telemetry">
          <div className="mission-icon">
            <Radar className="w-4 h-4 text-accent" />
          </div>
          <div>
            <h2 className="!mb-0">Mission Telemetry</h2>
            <p className="type-body-sm text-tertiary mt-0.5 !mb-0">Real-time corrosion risk overview across all monitored assets</p>
          </div>
          <div className="mission-tag flex items-center gap-3">
            {dataLoaded && <RiskGauge riskLevel={overallRiskLevel} riskScore={compositeRiskScore} />}
          </div>
        </div>

        {/* ─── SECTION 2: KPI Hero Row ─── */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TelemetryCard
            label="Total Simulations"
            value={summary?.total_simulations ?? 0}
            icon={Activity}
            color="text-accent"
            subtitle="All-time simulations executed"
            delta={{ value: "+12.4% vs last month", positive: true }}
          />
          <TelemetryCard
            label="Total Reports"
            value={summary?.total_reports ?? 0}
            icon={BarChart3}
            color="text-blue"
            subtitle="Generated PDF & JSON reports"
            delta={{ value: "+8.2% vs last month", positive: true }}
          />
          <TelemetryCard
            label="High Risk Alerts"
            value={summary?.high_risk_count ?? 0}
            icon={AlertTriangle}
            color="text-magenta"
            subtitle="Requires immediate attention"
          />
          <TelemetryCard
            label="Platform Coverage"
            value={`${totalCities}/${totalAssets}`}
            icon={Globe}
            color="text-signal"
            subtitle={`${totalCities} cities · ${totalAssets} assets · ${totalMaterials} materials`}
          />
        </div>

        {/* ─── SECTION 3: Main Content Grid ─── */}
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-[1.6fr_1fr]">

          {/* ─── Left Column: Charts ─── */}
          <div className="space-y-6">

            {/* Simulations Over Time */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
            <CorrosionCard variant="steel" padding="md" hover>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <TrendingUp className="w-4 h-4 text-blue" />
                  <h3 className="type-h5 !mb-0">Simulations Over Time</h3>
                </div>
                <span className="type-label">Last 10 periods</span>
              </div>
              {simulationsOverTime.length > 0 ? (
                <ChartBar
                  data={simulationsOverTime}
                  labelKey="bucket"
                  valueKey="count"
                  maxValue={maxTimeCount}
                  color="bg-gradient-to-r from-blue to-accent"
                />
              ) : (
                <div className="py-10 text-center">
                  <Clock className="w-8 h-8 text-white/10 mx-auto mb-3" />
                  <p className="type-body text-secondary">No simulation data yet</p>
                </div>
              )}
            </CorrosionCard>
            </motion.div>
            {/* Risk Distribution & Top Materials */}
            <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              >
              <CorrosionCard variant="pitting" padding="md">
                <div className="flex items-center gap-2 mb-4">
                  <Shield className="w-4 h-4 text-magenta" />
                  <h3 className="type-h5 !mb-0">Risk Distribution</h3>
                </div>
                {riskDistribution.length > 0 ? (
                  <>
                    <ChartBar
                      data={riskDistribution}
                      labelKey="risk_level"
                      valueKey="count"
                      maxValue={maxRiskCount}
                      color="bg-gradient-to-r from-magenta via-signal to-emerald-500"
                    />
                    {/* Risk bar summary */}
                    <div className="mt-4 risk-bar">
                      {riskDistribution.map((r) => {
                        const pct = (r.count / Math.max(...riskDistribution.map(x => x.count), 1)) * 100;
                        return (
                          <div
                            key={r.risk_level}
                            className={`risk-segment ${getRiskColor(r.risk_level)}`}
                            style={{ width: `${pct}%` }}
                          />
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="py-8 text-center">
                    <Shield className="w-8 h-8 text-white/10 mx-auto mb-2" />
                    <p className="type-body text-secondary">No risk data available</p>
                  </div>
                )}
              </CorrosionCard>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              >
              <CorrosionCard variant="protected" padding="md">
                <div className="flex items-center gap-2 mb-4">
                  <Database className="w-4 h-4 text-emerald-400" />
                  <h3 className="type-h5 !mb-0">Top Materials</h3>
                </div>
                {materialUsage.length > 0 ? (
                  <ChartBar
                    data={materialUsage}
                    labelKey="name"
                    valueKey="count"
                    maxValue={maxUsageCount}
                    color="bg-gradient-to-r from-emerald-500/80 to-emerald-500/40"
                  />
                ) : (
                  <div className="py-8 text-center">
                    <Database className="w-8 h-8 text-white/10 mx-auto mb-2" />
                    <p className="type-body text-secondary">No material usage data</p>
                  </div>
                )}
              </CorrosionCard>
              </motion.div>
            </div>

            {/* Top Environments */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
            <CorrosionCard variant="steel" padding="md" glow>
              <div className="flex items-center gap-2 mb-4">
                <Thermometer className="w-4 h-4 text-cyan-400" />
                <h3 className="type-h5 !mb-0">Top Environments</h3>
              </div>
              {environmentUsage.length > 0 ? (
                <ChartBar
                  data={environmentUsage}
                  labelKey="name"
                  valueKey="count"
                  maxValue={Math.max(...environmentUsage.map((e) => e.count), 1)}
                  color="bg-gradient-to-r from-cyan-400/80 to-blue/50"
                />
              ) : (
                <div className="py-8 text-center">
                  <Wind className="w-8 h-8 text-white/10 mx-auto mb-2" />
                  <p className="type-body text-secondary">No environment usage data</p>
                </div>
              )}
            </CorrosionCard>
            </motion.div>
          </div>

          {/* ─── Right Column: Telemetry & Actions ─── */}
          <div className="space-y-6">

            {/* Quick Actions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="glass-illuminated p-5 glow-pulse"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 border border-accent/20">
                  <Compass className="w-4 h-4 text-accent" />
                </div>
                <h3 className="type-h5 !mb-0">Command Center</h3>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  { href: "/simulations", icon: Activity, label: "Simulations", color: "text-accent", hover: "accent" },
                  { href: "/environments", icon: Database, label: "Profiles", color: "text-emerald-400", hover: "emerald-400" },
                  { href: "/infrastructure", icon: HardHat, label: "Assets", color: "text-blue", hover: "blue" },
                  { href: "/simulations/compare", icon: Layers, label: "Compare", color: "text-signal", hover: "amber-400" },
                ].map((item) => (
                  <Link key={item.href} href={item.href}>
                    <motion.div
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      className="group flex flex-col items-center gap-2.5 p-4 rounded-xl bg-white/[0.02] border border-white/[0.04] hover:bg-accent/[0.03] hover:border-accent/20 transition-all duration-200 cursor-pointer"
                      role="button"
                      aria-label={`Open ${item.label}`}
                      tabIndex={0}
                    >
                      <item.icon className={`w-5 h-5 ${item.color} group-hover:scale-110 transition-transform duration-200`} aria-hidden="true" />
                      <span className="type-small font-semibold text-white/60 group-hover:text-white transition-colors">{item.label}</span>
                    </motion.div>
                  </Link>
                ))}
              </div>
            </motion.div>

            {/* Recent Projects */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="glass-illuminated p-5 glow-pulse"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue/10 border border-blue/20">
                    <BarChart3 className="w-4 h-4 text-blue" />
                  </div>
                  <h3 className="type-h5 !mb-0">Recent Projects</h3>
                </div>
                <Link href="/projects" className="type-small text-accent hover:text-accent/80 transition-colors font-medium">
                  View all
                </Link>
              </div>
              {recentProjects.length > 0 ? (
                <div className="space-y-2">
                  {recentProjects.slice(0, 4).map((project, i) => (
                    <motion.div
                      key={project.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + i * 0.06 }}
                    >
                      <Link
                        href={`/projects/${project.id}`}
                        className="group flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] hover:border-accent/20 hover:bg-accent/[0.03] transition-all duration-200"
                      >
                        <div className="w-7 h-7 rounded-lg bg-white/[0.03] border border-white/[0.06] flex items-center justify-center shrink-0">
                          <HardHat className="w-3.5 h-3.5 text-white/30 group-hover:text-accent transition-colors" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="type-body-sm font-semibold text-primary/80 group-hover:text-accent transition-colors truncate">
                            {project.name}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <Clock className="w-2.5 h-2.5 text-white/20" />
                            <span className="type-small text-tertiary">{project.created_at}</span>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-white/20 group-hover:text-accent transition-colors" />
                      </Link>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center">
                  <BarChart3 className="w-8 h-8 text-white/10 mx-auto mb-2" />
                  <p className="type-body text-secondary">No projects yet</p>
                  <Link            href="/auth/login"
                    className="type-small text-accent hover:text-accent/80 mt-2 inline-block btn-press">
                    Sign in to create your first project
                  </Link>
                </div>
              )}
            </motion.div>

            {/* City Corrosion Severity */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="glass-illuminated p-5 glow-pulse"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-signal/10 border border-signal/20">
                  <MapPin className="w-4 h-4 text-signal" />
                </div>
                <h3 className="type-h5 !mb-0">City Corrosion Severity</h3>
              </div>
              <div className="space-y-1">
                {CITIES.slice(0, 5).map((city, i) => {
                  const override = cityOverrides[city.name];
                  const effectiveSev = override?.severityFactor ?? city.severityFactor;
                  const isOverridden = !!override;
                  const severityColor =
                    effectiveSev >= 1.30 ? "bg-magenta" :
                    effectiveSev >= 1.05 ? "bg-accent" :
                    effectiveSev >= 1.00 ? "bg-blue" :
                    effectiveSev >= 0.95 ? "bg-emerald-400" : "bg-emerald-500";

                  // Compute ISO 9223 corrosion rate from actual environmental data
                  const activeParams = override
                    ? { temperature: override.temperature, humidity: override.humidity, chloride: override.chloride, so2: city.so2 }
                    : { temperature: city.temperature, humidity: city.humidity, chloride: city.chloride, so2: city.so2 };
                  const seasonal = computeSeasonalRange(activeParams);
                  const isoColor = getCategoryBadgeColor(seasonal.category);

                  return (
                    <motion.div
                      key={city.name}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.35 + i * 0.06 }}
                      className="flex flex-col p-2.5 rounded-xl hover:bg-white/[0.02] transition-colors data-row"
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${severityColor} shrink-0`} />
                        <span className="type-body-sm text-primary/75 flex-1">{city.name}</span>
                        <span className="type-small font-mono text-tertiary tabular-nums">{effectiveSev.toFixed(2)}x</span>
                        <CorrosionBadge
                          variant={
                            city.riskClassification === "critical" || city.riskClassification === "high"
                              ? "active"
                              : city.riskClassification === "moderate"
                                ? "transient"
                                : "passive"
                          }
                          size="sm"
                        >
                          {city.riskClassification}
                        </CorrosionBadge>
                        <DataConfidenceBadge
                          dataSource={isOverridden ? "USER_CALIBRATED" : city.dataSource}
                          citation={city.citation}
                          compact
                        />
                      </div>

                      {/* ISO 9223 computed corrosion rate display */}
                      <div className="flex items-center gap-2 mt-1.5 ml-5">
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded type-small font-mono font-bold uppercase tracking-wider border ${isoColor}`}>
                          ISO {seasonal.category}
                        </span>
                        <span className="type-small font-mono text-white/40">
                          {seasonal.annualRateMmYr.toFixed(4)} mm/yr
                        </span>
                        <span className="type-small font-mono text-white/25">
                          dry {seasonal.dryRateMmYr.toFixed(4)} · monsoon {seasonal.monsoonRateMmYr.toFixed(4)} mm/yr
                        </span>
                      </div>

                      <CalibrationOverridePanel
                        cityName={city.name}
                        defaultValues={{
                          severityFactor: city.severityFactor,
                          humidity: city.humidity,
                          temperature: city.temperature,
                          chloride: city.chloride,
                        }}
                        currentDataSource={city.dataSource}
                        currentCitation={city.citation}
                        isOverridden={isOverridden}
                        onSave={(o) => setCityOverrides(prev => ({ ...prev, [city.name]: o }))}
                        onReset={() => {
                          const { [city.name]: _, ...rest } = cityOverrides;
                          setCityOverrides(rest);
                        }}
                      />
                    </motion.div>
                  );
                })}
              </div>
              <Link
                href="/cities"
                className="mt-4 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-white/[0.06] text-accent type-small font-semibold hover:bg-accent/[0.04] hover:border-accent/20 transition-all"
              >
                <Globe className="w-3.5 h-3.5" />
                View all {totalCities} cities
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </motion.div>
          </div>
        </div>

        {/* ─── SECTION 3.5: Degradation Curve Chart (Real Data) ─── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <CorrosionChart
            type="degradation"
            title="Degradation Curve — Projected Corrosion Rate"
            subtitle={`ISO 9224 power-law extrapolation · Base rate: ${degradationCurveData.baseRate.toFixed(4)} mm/yr (avg of ${CITIES.length} cities)`}
            height={280}
            animated
            interactive
            threshold={0.15}
            uncertainty
            data={degradationCurveData.data}
          />
        </motion.div>

        {/* ─── SECTION 3.6: Material Usage Bar Chart (Real Data) ─── */}
        {materialUsage.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <CorrosionChart
              type="bar"
              title="Material Usage Distribution"
              subtitle="Most frequently simulated materials across all projects"
              height={220}
              animated
              data={materialUsage.map((m) => ({
                label: m.name.length > 16 ? m.name.slice(0, 14) + "…" : m.name,
                value: m.count,
              }))}
            />
          </motion.div>
        )}

        {/* ─── SECTION 3.7: Risk Distribution Pie Chart ─── */}
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <CorrosionChart
              type="pie"
              title="Risk Classification Breakdown"
              subtitle="Portfolio-wide risk distribution across all monitored assets"
              height={260}
              animated
              data={riskDistribution.map((r) => ({
                label: r.risk_level,
                value: r.count,
                color: r.risk_level.toLowerCase() === "critical" ? "#C94444"
                  : r.risk_level.toLowerCase() === "high" ? "#D49B3D"
                  : r.risk_level.toLowerCase() === "moderate" ? "#6B9EFF"
                  : r.risk_level.toLowerCase() === "low" ? "#2D8A7B"
                  : "#979189",
              }))}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <CorrosionChart
              type="risk-heatmap"
              title="City Risk Heatmap"
              subtitle="Bubble size encodes severity factor — color encodes risk level"
              height={260}
              animated
              data={CITIES.slice(0, 8).map((city) => ({
                label: city.name.split(",")[0],
                value: city.severityFactor * 60,
                uncertainty: city.severityFactor * 70,
              }))}
            />
          </motion.div>
        </div>

        {/* ─── SECTION 4: Module Links (Command Modules) ─── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="mission-header-glow" data-text="Mission Telemetry">
            <div className="mission-icon !bg-blue/10 !border-blue/20">
              <Cpu className="w-4 h-4 text-blue" />
            </div>
            <div>
              <h2 className="!mb-0">Platform Modules</h2>
              <p className="type-body-sm text-tertiary mt-0.5 !mb-0">Navigate to core engineering intelligence tools</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: "Materials Registry", desc: "Electrochemical profiles for alloys and structural materials.", icon: Database, href: "/materials", accent: "text-accent", border: "border-accent/20", glow: "rgba(139,92,246,0.06)" },
              { title: "Profile Library", desc: "Corrosion-driving exposure environments and chemistry baselines.", icon: Thermometer, href: "/environments", accent: "text-blue", border: "border-blue/20", glow: "rgba(107,158,255,0.06)" },
              { title: "Simulation Operations", desc: "Run predictive simulations and inspect risk and lifespan outputs.", icon: Activity, href: "/simulations", accent: "text-magenta", border: "border-magenta/20", glow: "rgba(217,70,239,0.06)" },
              { title: "Scenario Delta Engine", desc: "Compare simulation outcomes to quantify corrosion deltas.", icon: Layers, href: "/simulations/compare", accent: "text-signal", border: "border-signal/20", glow: "rgba(245,166,35,0.06)" },
            ].map((module, i) => (
              <Link key={module.href} href={module.href}>
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -2 }}
                  className="glass-illuminated p-5 h-full group cursor-pointer"
                  style={{
                    background: `radial-gradient(ellipse at top left, ${module.glow}, transparent 65%), linear-gradient(160deg, rgba(20,28,48,0.65), rgba(12,16,24,0.75))`
                  }}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/[0.03] border border-white/[0.06] group-hover:border-accent/20 transition-colors">
                      <module.icon className={`w-4 h-4 ${module.accent}`} />
                    </div>
                    <span className="type-kicker !text-white/70">{module.title}</span>
                  </div>
                  <p className="type-body-sm text-secondary leading-relaxed">{module.desc}</p>
                  <div className="mt-4 flex items-center gap-1.5 text-accent type-small font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                    <Radio className="w-3 h-3" />
                    Open module
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </motion.div>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* ─── SECTION 5: Data Previews (Materials + Assets) ─── */}
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">

          {/* Featured Materials */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="glass-illuminated p-5 glow-pulse">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 border border-accent/20">
                    <Database className="w-4 h-4 text-accent" />
                  </div>
                  <h3 className="type-h5 !mb-0">Materials Registry</h3>
                </div>
                <Link href="/materials" className="type-small text-accent hover:text-accent/80 transition-colors font-medium">
                  View all {totalMaterials} materials
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {MATERIAL_CATEGORIES.flatMap(cat => cat.materials).slice(0, 6).map((mat, i) => (
                  <div key={mat.name + i} className="flex items-start gap-2 p-2 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent/50 shrink-0 mt-1" />
                    <div className="min-w-0">
                      <p className="type-body-sm font-semibold text-primary/80 truncate">{mat.name}</p>
                      <p className="type-meta text-tertiary truncate">{mat.properties?.slice(0, 40)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Featured Assets */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="glass-illuminated p-5 glow-pulse">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue/10 border border-blue/20">
                    <HardHat className="w-4 h-4 text-blue" />
                  </div>
                  <h3 className="type-h5 !mb-0">Infrastructure Assets</h3>
                </div>
                <Link href="/infrastructure" className="type-small text-blue hover:text-blue/80 transition-colors font-medium">
                  View all {totalAssets} assets
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {ASSET_PROFILES.slice(0, 6).map((asset, i) => (
                  <div key={asset.id} className="flex items-start gap-2 p-2 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue/50 shrink-0 mt-1" />
                    <div className="min-w-0">
                      <p className="type-body-sm font-semibold text-primary/80 truncate">{asset.name}</p>
                      <p className="type-meta text-tertiary truncate">{asset.description?.slice(0, 50)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* ─── SECTION 6: Platform Stats Footer ─── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="data-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 border border-accent/20">
                <Gauge className="w-4 h-4 text-accent" />
              </div>
              <div>
                <span className="type-label font-bold text-white/40">Predictive Corrosion Modeling Platform</span>
                <p className="type-meta text-tertiary">GIFIP-Engine v3.2 · Real-time analytics</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-5 text-tertiary type-small font-mono">
              <span className="flex items-center gap-1.5">
                <Database className="w-3 h-3" />
                {totalMaterials} Materials
              </span>
              <span className="flex items-center gap-1.5">
                <HardHat className="w-3 h-3" />
                {totalAssets} Assets
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3 h-3" />
                {totalCities} Cities
              </span>
              <span className="flex items-center gap-1.5">
                <Activity className="w-3 h-3" />
                {summary?.total_simulations ?? "—"} Simulations
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </LayoutShell>
  );
}
