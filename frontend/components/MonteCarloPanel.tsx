import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BarChart3, Info, ChevronDown, ChevronUp, Activity } from "lucide-react";
import { runMonteCarlo, getCategoryFromRate, type MonteCarloResult } from "../utils/corrosionRate";



type MonteCarloPanelProps = {
  params: {
    temperature: number;
    humidity: number;
    chloride: number;
    so2: number;
  };
  };

export function MonteCarloPanel({ params }: MonteCarloPanelProps) {
  const [result, setResult] = useState<MonteCarloResult | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  const runSimulation = () => {
    setIsRunning(true);
    // Simulate async computation
    setTimeout(() => {
      const mcResult = runMonteCarlo(params, 1000);
      setResult(mcResult);

      setIsRunning(false);
    }, 300);
  };

  // No auto-run on mount - user clicks "Run Analysis" button

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-md rounded-xl border border-blue-500/20 p-4"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-blue-500/10">
            <BarChart3 className="w-4 h-4 text-blue-400" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white">Monte Carlo Uncertainty</h4>
            <p className="text-xs text-slate-400">1,000 random samples</p>
          </div>
        </div>
        <button
          onClick={runSimulation}
          disabled={isRunning}
          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-all disabled:opacity-50"
        >
          {isRunning ? "Running..." : "Run Analysis"}
        </button>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                <p className="text-xs text-slate-400 mb-1">Mean Rate</p>
                <p className="text-lg font-bold text-white">{result.mean.toFixed(2)}</p>
                <p className="text-xs text-slate-500">μm/yr</p>
              </div>
              <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                <p className="text-xs text-slate-400 mb-1">Std Deviation</p>
                <p className="text-lg font-bold text-yellow-400">{result.stdDev.toFixed(2)}</p>
                <p className="text-xs text-slate-500">μm/yr</p>
              </div>
              <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                <p className="text-xs text-slate-400 mb-1">ISO Category</p>
                <p className="text-lg font-bold text-orange-400">
                  {getCategoryFromRate(result.mean).category}
                </p>
                <p className="text-xs text-slate-500">{getCategoryFromRate(result.mean).description}</p>
              </div>
            </div>

            {/* Confidence Intervals */}
            <div className="space-y-2 mb-4">
              <h5 className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Confidence Intervals</h5>
              <div className="space-y-1.5">
                {[
                  { level: "50%", data: result.ci50, color: "bg-emerald-500" },
                  { level: "90%", data: result.ci90, color: "bg-blue-500" },
                  { level: "95%", data: result.ci95, color: "bg-purple-500" },
                  { level: "99%", data: result.ci99, color: "bg-orange-500" },
                ].map(({ level, data, color }) => (
                  <div key={level} className="flex items-center gap-3 text-xs">
                    <span className="w-10 text-slate-400">{level}</span>
                    <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${color} opacity-60 rounded-full`}
                        style={{
                          marginLeft: `${(data.lower / (result.ci99.upper * 1.1)) * 100}%`,
                          width: `${((data.upper - data.lower) / (result.ci99.upper * 1.1)) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="w-24 text-right font-mono text-slate-300">
                      {data.lower.toFixed(1)} – {data.upper.toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Expand for details */}
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors"
            >
              {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              {expanded ? "Hide" : "Show"} Sensitivity & Distribution
            </button>

            <AnimatePresence>
              {expanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  {/* Sensitivity Analysis */}
                  <div className="mt-4 space-y-2">
                    <h5 className="text-xs font-semibold text-slate-300 uppercase tracking-wide">
                      <Activity className="w-3 h-3 inline mr-1" />
                      Sensitivity Analysis
                    </h5>
                    <div className="space-y-2">
                      {result.sensitivityAnalysis.map((factor: { parameter: string; correlation: number; impact: string }) => (
                        <div key={factor.parameter} className="flex items-center gap-3">
                          <span className="text-xs text-slate-400 w-32 truncate">{factor.parameter}</span>
                          <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                factor.impact === "High" ? "bg-red-500" :
                                factor.impact === "Moderate" ? "bg-yellow-500" : "bg-green-500"
                              }`}
                              style={{ width: `${factor.correlation * 100}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-300 w-16 text-right">
                            {(factor.correlation * 100).toFixed(0)}%
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded ${
                            factor.impact === "High" ? "bg-red-500/20 text-red-400" :
                            factor.impact === "Moderate" ? "bg-yellow-500/20 text-yellow-400" :
                            "bg-green-500/20 text-green-400"
                          }`}>
                            {factor.impact}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Distribution Histogram */}
                  <div className="mt-4 space-y-2">
                    <h5 className="text-xs font-semibold text-slate-300 uppercase tracking-wide">
                      Distribution ({result.samples} samples)
                    </h5>
                    <div className="flex items-end gap-0.5 h-20">
                      {result.histogram.map((bin: { range: string; count: number; percentage: number }, i: number) => (
                        <div
                          key={i}
                          className="flex-1 bg-blue-500/40 hover:bg-blue-500/60 transition-colors rounded-t"
                          style={{ height: `${bin.percentage}%` }}
                          title={`${bin.range}: ${bin.count} (${bin.percentage}%)`}
                        />
                      ))}
                    </div>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>{result.histogram[0]?.range.split("–")[0]}μm/yr</span>
                      <span>{result.histogram[result.histogram.length - 1]?.range.split("–")[1]}μm/yr</span>
                    </div>
                  </div>

                  {/* Methodology Note */}
                  <div className="mt-4 p-3 rounded-lg bg-slate-800/50 border border-slate-700">
                    <div className="flex items-start gap-2">
                      <Info className="w-3 h-3 text-blue-400 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Monte Carlo simulation with {result.samples} samples using Latin Hypercube Sampling.
                        Each parameter varied within ±10% of nominal value. ISO 9223 dose-response function applied per sample.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default MonteCarloPanel;
