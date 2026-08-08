import { motion } from "framer-motion";
import { Shield, AlertTriangle, Info } from "lucide-react";
import { computePittingAssessment, computeCreviceAssessment, PittingAssessment, CreviceAssessment } from "../utils/corrosionRate";

export type PittingResult = {
  uniformRateMmYr: number;
  pittingFactor: number;
  maxPitDepthMm: number;
  pittingRateMmYr: number;
  riskLevel: string;
  description: string;
};

export type CreviceResult = {
  uniformRateMmYr: number;
  creviceFactor: number;
  creviceDepthMm: number;
  creviceRateMmYr: number;
  riskLevel: string;
  description: string;
};

type PittingCrevicePanelProps = {
  uniformRateMmYr: number;
  chlorideMgM2Day: number;
  temperatureC: number;
  materialType?: string;
  creviceWidthMm?: number;
};

function RiskBadge({ level }: { level: string }) {
  const colors: Record<string, string> = {
    LOW: "bg-green-500/15 text-green-400 border-green-500/30",
    MODERATE: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
    HIGH: "bg-orange-500/15 text-orange-400 border-orange-500/30",
    CRITICAL: "bg-red-500/15 text-red-400 border-red-500/30",
  };
  return (
    <span className={`px-2 py-0.5 text-xs font-semibold rounded border ${colors[level] || colors.LOW}`}>
      {level}
    </span>
  );
}

function MetricCard({ label, value, unit, sublabel }: { label: string; value: string; unit: string; sublabel?: string }) {
  return (
    <div className="bg-slate-800/50 rounded-lg p-3">
      <p className="text-xs text-slate-400 mb-1">{label}</p>
      <div className="flex items-baseline gap-1">
        <span className="text-lg font-bold text-white">{value}</span>
        <span className="text-xs text-slate-500">{unit}</span>
      </div>
      {sublabel && <p className="text-xs text-slate-500 mt-1">{sublabel}</p>}
    </div>
  );
}

export function PittingCrevicePanel({
  uniformRateMmYr,
  chlorideMgM2Day,
  temperatureC,
  materialType = "carbon_steel",
  creviceWidthMm = 0.05,
}: PittingCrevicePanelProps) {
  const pitting = computePittingAssessment(uniformRateMmYr, chlorideMgM2Day, temperatureC, materialType);
  const crevice = computeCreviceAssessment(uniformRateMmYr, temperatureC, creviceWidthMm);


  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-md rounded-xl border border-orange-500/20 p-4"
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 rounded-lg bg-orange-500/10">
          <Shield className="w-4 h-4 text-orange-400" />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white">Localized Corrosion Assessment</h4>
          <p className="text-xs text-slate-400">Pitting & Crevice Analysis per ASTM G48 / Fontana Model</p>
        </div>
      </div>

      {/* Pitting Section */}
      <div className="mb-4 p-3 rounded-lg bg-slate-800/30 border border-slate-700">
        <div className="flex items-center justify-between mb-3">
          <h5 className="text-xs font-semibold text-slate-300 uppercase tracking-wide flex items-center gap-2">
            <AlertTriangle className="w-3 h-3 text-orange-400" />
            Pitting Corrosion
          </h5>
          <RiskBadge level={pitting.riskLevel} />
        </div>
        <div className="grid grid-cols-4 gap-2">
          <MetricCard label="Pitting Factor" value={pitting.pittingFactor.toFixed(1)} unit="x" />
          <MetricCard label="Pitting Rate" value={(pitting.pittingRateMmYr * 1000).toFixed(1)} unit="μm/yr" />
          <MetricCard label="Max Pit Depth" value={pitting.maxPitDepthMm.toFixed(2)} unit="mm" sublabel="20-year projection" />
          <MetricCard label="Uniform Rate" value={(pitting.uniformRateMmYr * 1000).toFixed(1)} unit="μm/yr" />
        </div>
        <p className="text-xs text-slate-400 mt-3 leading-relaxed">{pitting.description}</p>
      </div>

      {/* Crevice Section */}
      <div className="p-3 rounded-lg bg-slate-800/30 border border-slate-700">
        <div className="flex items-center justify-between mb-3">
          <h5 className="text-xs font-semibold text-slate-300 uppercase tracking-wide flex items-center gap-2">
            <AlertTriangle className="w-3 h-3 text-yellow-400" />
            Crevice Corrosion
          </h5>
          <RiskBadge level={crevice.riskLevel} />
        </div>
        <div className="grid grid-cols-4 gap-2">
          <MetricCard label="Crevice Factor" value={crevice.creviceFactor.toFixed(1)} unit="x" />
          <MetricCard label="Crevice Rate" value={(crevice.creviceRateMmYr * 1000).toFixed(1)} unit="μm/yr" />
          <MetricCard label="Crevice Depth" value={crevice.creviceDepthMm.toFixed(2)} unit="mm" sublabel="20-year projection" />
          <MetricCard label="Gap Width" value={(creviceWidthMm * 1000).toFixed(0)} unit="μm" />
        </div>
        <p className="text-xs text-slate-400 mt-3 leading-relaxed">{crevice.description}</p>
      </div>

      {/* Methodology Note */}
      <div className="mt-4 p-3 rounded-lg bg-slate-800/50 border border-slate-700">
        <div className="flex items-start gap-2">
          <Info className="w-3 h-3 text-blue-400 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-slate-400 leading-relaxed">
            <strong>Pitting:</strong> ASTM G48 Method A based. Factor = base_pf × chloride_accel × temperature_accel.
            <strong> Crevice:</strong> Fontana model — factor depends on gap width (&lt;0.1mm = 10x, &lt;0.3mm = 5x, &gt;0.3mm = 2x) and temperature.
          </p>
        </div>
      </div>
    </motion.div>
  );
}

export default PittingCrevicePanel;
