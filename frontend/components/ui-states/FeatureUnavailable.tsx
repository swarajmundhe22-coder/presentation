"use client";
// ============================================================
// FeatureUnavailable — For disabled or future functionality
// ============================================================

import React from "react";

export default function FeatureUnavailable({
  featureName,
  alternative,
  estimatedAvailability,
  className = "",
}: {
  featureName: string;
  alternative?: { label: string; onClick: () => void };
  estimatedAvailability?: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center justify-center py-12 px-6 text-center animate-fadeIn ${className}`} role="status">
      <div className="w-16 h-16 mb-5 text-gray-400/40">
        <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="12" y="8" width="40" height="48" rx="6" opacity="0.2" />
          <line x1="24" y1="24" x2="40" y2="40" strokeWidth="2" strokeLinecap="round" opacity="0.3" />
          <line x1="40" y1="24" x2="24" y2="40" strokeWidth="2" strokeLinecap="round" opacity="0.3" />
        </svg>
      </div>
      <h3 className="text-lg font-bold mb-2">{featureName}</h3>
      <p className="text-sm text-white/50 max-w-sm mb-1">
        This feature is not yet available. We&apos;re working hard to bring it to you.
      </p>
      {estimatedAvailability && (
        <p className="text-xs text-[var(--color-accent,#c9a227)]/70 font-mono mb-5">
          Estimated availability: {estimatedAvailability}
        </p>
      )}
      {!estimatedAvailability && <div className="mb-5" />}
      {alternative && (
        <button onClick={alternative.onClick} className="px-5 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">
          {alternative.label}
        </button>
      )}
    </div>
  );
}
