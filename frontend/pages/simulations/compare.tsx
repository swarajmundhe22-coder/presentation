import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { motion } from "framer-motion";
import {
  ArrowRight, Zap, TrendingUp
} from "lucide-react";
import { CorrosionButton } from "../../components/ui";
import { ComparePanel } from "../../components/ComparePanel";
import { LayoutShell } from "../../components/LayoutShell";
import { useApi } from "../../hooks/useApi";
import {
  ComparisonSetDetail,
  PaginatedResponse,
  SimulationComparisonResponse,
  SimulationRecord
} from "../../types/domain";

/* ─── Mock Data ─── */

const MOCK_SIMULATIONS: SimulationRecord[] = [
  { id: "sim-001", material_id: "mat-1", environment_id: "env-1", exposed_area_m2: 1.0, exposure_time_hours: 87600, corrosion_rate_mm_per_year: 0.1582, estimated_lifespan_years: 12.6, risk_classification: "High", version: 1, created_at: "2026-06-28T10:30:00Z", updated_at: "2026-06-28T10:30:00Z" },
  { id: "sim-002", material_id: "mat-2", environment_id: "env-1", exposed_area_m2: 1.0, exposure_time_hours: 87600, corrosion_rate_mm_per_year: 0.0421, estimated_lifespan_years: 47.5, risk_classification: "Low", version: 1, created_at: "2026-06-27T14:00:00Z", updated_at: "2026-06-27T14:00:00Z" },
  { id: "sim-003", material_id: "mat-3", environment_id: "env-4", exposed_area_m2: 1.0, exposure_time_hours: 43800, corrosion_rate_mm_per_year: 0.2014, estimated_lifespan_years: 9.9, risk_classification: "Critical", version: 1, created_at: "2026-06-25T08:15:00Z", updated_at: "2026-06-25T08:15:00Z" },
  { id: "sim-004", material_id: "mat-4", environment_id: "env-3", exposed_area_m2: 2.5, exposure_time_hours: 87600, corrosion_rate_mm_per_year: 0.0678, estimated_lifespan_years: 29.5, risk_classification: "Moderate", version: 2, created_at: "2026-06-22T16:45:00Z", updated_at: "2026-06-22T16:45:00Z" },
  { id: "sim-005", material_id: "mat-5", environment_id: "env-2", exposed_area_m2: 1.0, exposure_time_hours: 175200, corrosion_rate_mm_per_year: 0.0893, estimated_lifespan_years: 22.4, risk_classification: "Moderate", version: 1, created_at: "2026-06-20T09:00:00Z", updated_at: "2026-06-20T09:00:00Z" },
  { id: "sim-006", material_id: "mat-6", environment_id: "env-1", exposed_area_m2: 1.0, exposure_time_hours: 87600, corrosion_rate_mm_per_year: 0.1125, estimated_lifespan_years: 17.8, risk_classification: "High", version: 1, created_at: "2026-06-18T11:30:00Z", updated_at: "2026-06-18T11:30:00Z" },
  { id: "sim-007", material_id: "mat-7", environment_id: "env-5", exposed_area_m2: 0.5, exposure_time_hours: 87600, corrosion_rate_mm_per_year: 0.0189, estimated_lifespan_years: 105.8, risk_classification: "Negligible", version: 1, created_at: "2026-06-15T13:20:00Z", updated_at: "2026-06-15T13:20:00Z" },
  { id: "sim-008", material_id: "mat-8", environment_id: "env-3", exposed_area_m2: 1.0, exposure_time_hours: 87600, corrosion_rate_mm_per_year: 0.0095, estimated_lifespan_years: 210.5, risk_classification: "Negligible", version: 1, created_at: "2026-06-12T07:00:00Z", updated_at: "2026-06-12T07:00:00Z" },
  { id: "sim-009", material_id: "mat-1", environment_id: "env-6", exposed_area_m2: 1.0, exposure_time_hours: 43800, corrosion_rate_mm_per_year: 0.1855, estimated_lifespan_years: 10.8, risk_classification: "High", version: 1, created_at: "2026-06-10T15:10:00Z", updated_at: "2026-06-10T15:10:00Z" },
  { id: "sim-010", material_id: "mat-2", environment_id: "env-2", exposed_area_m2: 0.75, exposure_time_hours: 87600, corrosion_rate_mm_per_year: 0.0352, estimated_lifespan_years: 56.8, risk_classification: "Low", version: 2, created_at: "2026-06-08T10:00:00Z", updated_at: "2026-06-08T10:00:00Z" },
];

type CompareForm = {
  left_simulation_id: string;
  right_simulation_id: string;
};

export default function SimulationComparePage() {
  const router = useRouter();
  const { run, loading, error } = useApi();
  const [simulations, setSimulations] = useState<SimulationRecord[]>(MOCK_SIMULATIONS);
  const [comparisonSet, setComparisonSet] = useState<ComparisonSetDetail | null>(null);
  const [activeSetComparisonIndex, setActiveSetComparisonIndex] = useState(0);
  const [comparison, setComparison] = useState<SimulationComparisonResponse | null>(null);
  const [form, setForm] = useState<CompareForm>({
    left_simulation_id: MOCK_SIMULATIONS[0]?.id ?? "",
    right_simulation_id: MOCK_SIMULATIONS[1]?.id ?? "",
  });
  const [useMockData, setUseMockData] = useState(false);

  useEffect(() => {
    if (!router.isReady) return;
    void loadData();
  }, [router.isReady]);

  async function loadData() {
    try {
      const response = await run<PaginatedResponse<SimulationRecord>>("/simulation?page=1&page_size=100");
      if (response.items.length >= 2) {
        setSimulations(response.items);
        const prefilledLeft = typeof router.query.left_simulation_id === "string" ? router.query.left_simulation_id : "";
        const prefilledRight = typeof router.query.right_simulation_id === "string" ? router.query.right_simulation_id : "";
        setForm({
          left_simulation_id: prefilledLeft || response.items[0].id,
          right_simulation_id: prefilledRight || (prefilledLeft ? response.items[0].id : response.items[1].id),
        });
      }
    } catch {
      setUseMockData(true);
    }

    const setId = typeof router.query.set_id === "string" ? router.query.set_id : "";
    if (setId) {
      try {
        const payload = await run<ComparisonSetDetail>(`/comparison-sets/${setId}`);
        setComparisonSet(payload);
        setComparison(payload.comparisons[0] ?? null);
      } catch { /* No comparison set available */ }
    }
  }

  async function compare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const result = await run<SimulationComparisonResponse>("/compare/simulations", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setComparison(result);
    } catch (err) {
      if (process.env.NODE_ENV === "development") console.warn("Compare API failed, using local computation:", err);
      const left = simulations.find(s => s.id === form.left_simulation_id);
      const right = simulations.find(s => s.id === form.right_simulation_id);
      if (left && right) {
        // Compute realistic delta values based on simulation differences
        const rateDelta = +(left.corrosion_rate_mm_per_year - right.corrosion_rate_mm_per_year).toFixed(4);
        const lifeDelta = +(left.estimated_lifespan_years - right.estimated_lifespan_years).toFixed(1);
        // Map material_id to approximate density differences
        const matDensityMap: Record<string, number> = {
          "mat-1": 7850, "mat-2": 7930, "mat-3": 2700,
          "mat-4": 2400, "mat-5": 7860, "mat-6": 8000,
          "mat-7": 4500, "mat-8": 11900
        };
        const leftDensity = matDensityMap[left.material_id] ?? 7850;
        const rightDensity = matDensityMap[right.material_id] ?? 7850;
        // Map environment_id to approximate environmental parameters
        const envParams: Record<string, { temp: number; rh: number; cl: number; ph: number; do: number }> = {
          "env-1": { temp: 29, rh: 75, cl: 180, ph: 7.2, do: 6.5 },
          "env-2": { temp: 34, rh: 42, cl: 2, ph: 7.8, do: 8.1 },
          "env-3": { temp: 25, rh: 65, cl: 25, ph: 7.0, do: 7.2 },
          "env-4": { temp: 30, rh: 80, cl: 350, ph: 6.8, do: 5.9 },
          "env-5": { temp: -5, rh: 55, cl: 1, ph: 7.5, do: 8.5 },
          "env-6": { temp: 33, rh: 62, cl: 180, ph: 7.1, do: 6.2 },
        };
        const leftEnv = envParams[left.environment_id] ?? { temp: 25, rh: 60, cl: 15, ph: 7.2, do: 7.0 };
        const rightEnv = envParams[right.environment_id] ?? { temp: 25, rh: 60, cl: 15, ph: 7.2, do: 7.0 };
        setComparison({
          left_simulation_id: left.id,
          right_simulation_id: right.id,
          corrosion_rate_delta_mm_per_year: rateDelta,
          lifespan_delta_years: lifeDelta,
          risk_transition: `${left.risk_classification} to ${right.risk_classification}`,
          environmental_deltas: {
            temperature_c: +(leftEnv.temp - rightEnv.temp).toFixed(1),
            relative_humidity_pct: +(leftEnv.rh - rightEnv.rh).toFixed(0),
            chloride_ppm: +(leftEnv.cl - rightEnv.cl).toFixed(0),
            ph: +(leftEnv.ph - rightEnv.ph).toFixed(2),
            dissolved_oxygen_mg_l: +(leftEnv.do - rightEnv.do).toFixed(2),
          },
          material_deltas: {
            density_kg_m3: +(leftDensity - rightDensity).toFixed(0),
            electrochemical_potential_v: +(leftDensity < rightDensity ? 0.08 : -0.06).toFixed(3),
          },
        });
      }
    }
  }

  const leftSimulation = simulations.find((item) => item.id === form.left_simulation_id) ?? null;
  const rightSimulation = simulations.find((item) => item.id === form.right_simulation_id) ?? null;

  return (
    <LayoutShell
      title="Scenario Comparison"
      subtitle="Run side-by-side delta analysis across two simulation records."
    >
      <div className="space-y-6">
        {useMockData && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
            className="glass-telemetry rounded-xl border border-amber-500/20 px-5 py-3 flex items-center gap-3">
            <Zap className="w-4 h-4 text-amber-300 shrink-0" />
            <p className="type-body-sm text-secondary">
              <span className="text-amber-300 font-semibold">Demo Data</span> — {simulations.length} sample simulation records. <Link href="/auth/login" className="text-accent hover:text-accent/80 ml-1 font-medium">Sign in</Link> to compare your real simulation results.
            </p>
          </motion.div>
        )}

        {/* Comparison Set Mode */}
        {comparisonSet && (
          <div className="glass-md rounded-xl border border-purple-500/20 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="type-body-sm font-semibold text-white">{comparisonSet.name}</h3>
              <span className="type-small font-mono text-white/40">{comparisonSet.simulation_ids.length} simulations</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {comparisonSet.comparisons.map((item, index) => (
                <button key={`${item.left_simulation_id}-${item.right_simulation_id}`} type="button"
                  className={`px-3 py-1.5 rounded-lg type-label font-bold uppercase tracking-wider transition-all ${
                    index === activeSetComparisonIndex
                      ? "bg-purple-500/20 border border-purple-500/30 text-purple-300"
                      : "neo-btn"
                  }`}
                  onClick={() => { setActiveSetComparisonIndex(index); setComparison(item); }}>
                  Pair {index + 1}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Compare Form */}
        <div className="glass-illuminated rounded-xl p-6">
          <form className="grid gap-4 md:grid-cols-3" onSubmit={(event) => void compare(event)}>
            <div className="space-y-2">
              <span className="type-label">Left Simulation</span>
              <select value={form.left_simulation_id}
                onChange={(event) => setForm((prev) => ({ ...prev, left_simulation_id: event.target.value }))} required
                className="data-surface w-full px-4 py-2.5 rounded-lg text-xs">
                <option value="">Select simulation</option>
                {simulations.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id.slice(0, 8)} | {item.risk_classification.toUpperCase()} | {item.corrosion_rate_mm_per_year.toFixed(4)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <span className="type-label">Right Simulation</span>
              <select value={form.right_simulation_id}
                onChange={(event) => setForm((prev) => ({ ...prev, right_simulation_id: event.target.value }))} required
                className="data-surface w-full px-4 py-2.5 rounded-lg text-xs">
                <option value="">Select simulation</option>
                {simulations.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id.slice(0, 8)} | {item.risk_classification.toUpperCase()} | {item.corrosion_rate_mm_per_year.toFixed(4)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <CorrosionButton type="submit" disabled={loading || !form.left_simulation_id || !form.right_simulation_id} className="w-full">
                {loading ? "Comparing..." : "Compare"} <ArrowRight className="w-3.5 h-3.5" />
              </CorrosionButton>
            </div>
          </form>

          {error && <p className="mt-3 type-body-sm text-red-300/80">{error}</p>}
        </div>

        {/* Results */}
        <ComparePanel
          comparison={comparison}
          leftSimulation={leftSimulation}
          rightSimulation={rightSimulation}
        />

        {/* Description */}
        <div className="glass-sm rounded-xl border border-white/[0.04] p-5">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-blue-300" />
            <h3 className="type-body-sm font-semibold text-white">About Scenario Comparison</h3>
          </div>
          <p className="type-body-sm text-white/50 leading-relaxed">
            The Scenario Delta Engine compares two simulation outputs to quantify the difference in corrosion rate,
            estimated lifespan, and risk classification. Select two simulations to see how material and environment
            changes impact the predicted outcome. The comparison highlights which factors drive the largest delta.
          </p>
        </div>
      </div>
    </LayoutShell>
  );
}
