import { Building2, Layers, Thermometer, CheckCircle2, FileText } from "lucide-react";
import type { WorkflowStep } from "./SimulationTypes";

export const STEPS = [
  { key: "select-asset" as WorkflowStep, label: "Select Asset", icon: Building2 },
  { key: "verify-materials" as WorkflowStep, label: "Materials", icon: Layers },
  { key: "verify-environment" as WorkflowStep, label: "Environment", icon: Thermometer },
  { key: "final-review" as WorkflowStep, label: "Review", icon: CheckCircle2 },
  { key: "results" as WorkflowStep, label: "Report", icon: FileText },
];

export function SimulationProgressBar({
  steps,
  currentStepIndex,
  onStepClick,
}: {
  steps: typeof STEPS;
  currentStepIndex: number;
  onStepClick: (step: WorkflowStep) => void;
}) {
  return (
    <div className="glass-telemetry p-4 relative overflow-hidden">
      <div
        className="absolute -top-16 -right-16 w-36 h-36 rounded-full opacity-[0.07] blur-3xl pointer-events-none"
        style={{ background: "radial-gradient(circle, var(--route-support, #5fd3ff), transparent)" }}
      />
      <div
        className="absolute -bottom-8 -left-8 w-24 h-24 rounded-full opacity-[0.05] blur-3xl pointer-events-none"
        style={{ background: "radial-gradient(circle, var(--route-highlight, #ffd071), transparent)" }}
      />
      <div className="relative flex items-center justify-center gap-1">
        {steps.map((s, i) => (
          <div key={s.key} className="flex items-center gap-0">
            <button
              onClick={() => {
                if (i <= currentStepIndex) onStepClick(s.key);
              }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all text-sm font-bold uppercase tracking-wider ${
                i === currentStepIndex
                  ? "bg-gradient-to-b from-white/[0.06] to-transparent border border-white/[0.12] text-white shadow-[0_0_0_1px_rgba(95,211,255,0.25),0_0_16px_rgba(95,211,255,0.10)]"
                  : i < currentStepIndex
                    ? "bg-emerald-500/8 border border-emerald-500/18 text-emerald-400/90 hover:bg-emerald-500/12 hover:border-emerald-500/25"
                    : "bg-white/[0.015] border border-white/[0.04] text-white/25 hover:bg-white/[0.03] hover:border-white/[0.07] hover:text-white/40"
              }`}
            >
              <s.icon className="w-3 h-3" />
              <span className="hidden sm:inline">{s.label}</span>
              {i < currentStepIndex && (
                <svg className="w-2.5 h-2.5 text-emerald-400/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              )}
            </button>
            {i < steps.length - 1 && (
              <div className={`w-4 sm:w-8 h-px mx-1 ${i < currentStepIndex ? "bg-gradient-to-r from-emerald-500/40 to-emerald-500/10" : "bg-white/[0.05]"}`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
