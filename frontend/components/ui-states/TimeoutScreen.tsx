"use client";
// ============================================================
// TimeoutScreen — Dedicated UI for request timeout
// State #19 from the enterprise UX brief
// Shows retry, cancel, and diagnostics options
// ============================================================

import React from "react";

export default function TimeoutScreen({
  elapsed,
  endpoint,
  onRetry,
  onCancel,
  onDiagnostics,
  className = "",
}: {
  /** Time elapsed in ms */
  elapsed: number;
  /** Optional endpoint that timed out */
  endpoint?: string;
  /** Retry the failed request */
  onRetry?: () => void;
  /** Cancel and go back */
  onCancel?: () => void;
  /** Show diagnostics / network info */
  onDiagnostics?: () => void;
  className?: string;
}) {
  const elapsedSec = Math.round(elapsed / 1000);

  return (
    <div
      className={`flex flex-col items-center justify-center min-h-[60vh] px-6 text-center animate-fadeIn ${className}`}
      role="alert"
      aria-live="assertive"
    >
      {/* Icon — hourglass with motion */}
      <div className="w-28 h-28 mb-6 text-amber-400/50 relative">
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-full h-full">
          <rect x="28" y="15" width="44" height="10" rx="3" opacity="0.2" />
          <rect x="28" y="75" width="44" height="10" rx="3" opacity="0.2" />
          <path d="M30 25 L30 50 Q50 60 70 50 L70 25" opacity="0.15" strokeWidth="1.5" />
          <path d="M30 75 L30 50 Q50 40 70 50 L70 75" opacity="0.15" strokeWidth="1.5" />
          {/* Sand particles */}
          <circle cx="45" cy="42" r="1.5" fill="currentColor" opacity="0.3" className="animate-pulseGlow" />
          <circle cx="55" cy="58" r="1.5" fill="currentColor" opacity="0.3" className="animate-pulseGlow" style={{ animationDelay: "0.3s" }} />
          <circle cx="50" cy="50" r="1.5" fill="currentColor" opacity="0.3" className="animate-pulseGlow" style={{ animationDelay: "0.6s" }} />
        </svg>
      </div>

      <h2 className="text-2xl font-bold mb-2">Request Timed Out</h2>
      <p className="text-sm text-white/50 max-w-md mb-2">
        The server didn&apos;t respond within the expected time.
      </p>

      {/* Elapsed time display */}
      <div className="flex items-center gap-4 mb-6 mt-3">
        <div className="px-4 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06]">
          <span className="text-xs text-white/30 block mb-0.5">Elapsed</span>
          <span className="text-lg font-mono font-bold text-amber-400">{elapsedSec}s</span>
        </div>
        {endpoint && (
          <div className="px-4 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06] max-w-[200px]">
            <span className="text-xs text-white/30 block mb-0.5">Endpoint</span>
            <span className="text-xs font-mono text-white/50 truncate block">{endpoint}</span>
          </div>
        )}
      </div>

      {/* Status hint */}
      <p className="text-xs text-white/30 mb-6 max-w-sm">
        This could be due to a slow network, server overload, or a temporary outage. The request has been cancelled.
      </p>

      {/* Action buttons */}
      <div className="flex gap-3">
        {onCancel && (
          <button
            onClick={onCancel}
            className="px-6 py-2.5 rounded-xl border border-white/10 text-white/70 font-medium text-sm hover:bg-white/5 transition-all focus:outline-none focus:ring-2 focus:ring-white/20"
          >
            Go Back
          </button>
        )}
        {onDiagnostics && (
          <button
            onClick={onDiagnostics}
            className="px-6 py-2.5 rounded-xl border border-white/10 text-white/70 font-medium text-sm hover:bg-white/5 transition-all focus:outline-none focus:ring-2 focus:ring-white/20"
          >
            Diagnostics
          </button>
        )}
        {onRetry && (
          <button
            onClick={onRetry}
            className="px-6 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all focus:outline-none focus:ring-2 focus:ring-[var(--color-accent,#c9a227)]/50"
          >
            Retry Request
          </button>
        )}
      </div>
    </div>
  );
}
