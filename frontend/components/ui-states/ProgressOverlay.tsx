"use client";
// ============================================================
// ProgressOverlay — Full-screen or inline progress for long tasks
// Shows current step, estimated time, cancel option
// ============================================================

import React from "react";

export default function ProgressOverlay({
  show,
  title,
  message,
  progress,
  currentStep,
  estimatedRemaining,
  onCancel,
  className = "",
}: {
  show: boolean;
  title: string;
  message?: string;
  progress?: number;
  currentStep?: string;
  estimatedRemaining?: string;
  onCancel?: () => void;
  className?: string;
}) {
  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[9997] flex items-center justify-center bg-black/50 backdrop-blur-sm" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={title}>
      <div className={`w-full max-w-md bg-white dark:bg-[#1a1a2e] rounded-2xl shadow-2xl border border-gray-200/20 dark:border-white/10 p-8 text-center animate-scaleIn ${className}`}>
        {/* Animated spinner */}
        <div className="w-16 h-16 mx-auto mb-6 relative">
          <svg className="w-full h-full animate-spin" viewBox="0 0 50 50">
            <circle cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4" opacity="0.1" />
            <path d="M25 5 A20 20 0 0 1 45 25" fill="none" stroke="var(--color-accent, #c9a227)" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </div>

        <h3 className="text-lg font-bold mb-2">{title}</h3>
        {message && <p className="text-sm text-gray-500 dark:text-white/40 mb-4">{message}</p>}

        {/* Progress bar */}
        {progress !== undefined && (
          <div className="mb-4">
            <div className="h-2 bg-gray-200/50 dark:bg-white/5 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[var(--color-accent,#c9a227)] to-[var(--color-accent-light,#d4af37)] rounded-full transition-all duration-500 ease-out"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
            <p className="text-xs text-gray-400 dark:text-white/30 mt-1.5 font-mono">{Math.round(progress)}%</p>
          </div>
        )}

        {/* Current step */}
        {currentStep && (
          <p className="text-xs text-gray-500 dark:text-white/40 mb-1">
            Current step: <span className="text-[var(--color-accent,#c9a227)] font-medium">{currentStep}</span>
          </p>
        )}

        {/* Estimated remaining */}
        {estimatedRemaining && (
          <p className="text-xs text-gray-400 dark:text-white/30 mb-4">
            Estimated time remaining: {estimatedRemaining}
          </p>
        )}

        {onCancel && (
          <button onClick={onCancel} className="px-5 py-2 rounded-xl border border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/50 text-sm font-medium hover:bg-gray-50 dark:hover:bg-white/5 transition-all mt-2">
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}

// --- LongRunningTask — Inline progress for background tasks ---
export function LongRunningTask({
  title,
  steps,
  currentStep,
  progress,
  estimatedRemaining,
  onCancel,
  className = "",
}: {
  title: string;
  steps: string[];
  currentStep: number;
  progress?: number;
  estimatedRemaining?: string;
  onCancel?: () => void;
  className?: string;
}) {
  return (
    <div className={`p-6 rounded-2xl border border-gray-200/40 dark:border-white/[0.06] bg-white/50 dark:bg-white/[0.03] ${className}`} role="status">
      <div className="flex items-center gap-3 mb-4">
        <svg className="w-5 h-5 text-[var(--color-accent,#c9a227)] animate-spin flex-shrink-0" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.2" />
          <path d="M12 2a10 10 0 0110 10" stroke="currentColor" strokeWidth="2" fill="none" />
        </svg>
        <h4 className="text-sm font-semibold">{title}</h4>
        {estimatedRemaining && <span className="text-xs text-gray-400 ml-auto font-mono">{estimatedRemaining}</span>}
      </div>

      {/* Progress bar */}
      {progress !== undefined && (
        <div className="h-1.5 bg-gray-200/50 dark:bg-white/5 rounded-full overflow-hidden mb-4">
          <div className="h-full bg-[var(--color-accent,#c9a227)] rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
      )}

      {/* Steps */}
      <div className="space-y-2">
        {steps.map((step, i) => (
          <div key={i} className="flex items-center gap-2.5 text-xs">
            {i < currentStep ? (
              <svg className="w-4 h-4 text-emerald-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
            ) : i === currentStep ? (
              <svg className="w-4 h-4 text-[var(--color-accent,#c9a227)] animate-pulse flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" fill="currentColor" /></svg>
            ) : (
              <svg className="w-4 h-4 text-gray-300 dark:text-white/10 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /></svg>
            )}
            <span className={i <= currentStep ? "text-gray-700 dark:text-white/70" : "text-gray-400 dark:text-white/25"}>
              {step}
            </span>
          </div>
        ))}
      </div>

      {onCancel && (
        <button onClick={onCancel} className="mt-4 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-white/50 underline transition-colors">
          Cancel task
        </button>
      )}
    </div>
  );
}
