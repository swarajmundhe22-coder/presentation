"use client";
// ============================================================
// MaintenanceScreen — Dedicated branded maintenance page
// ============================================================

import React from "react";

export default function MaintenanceScreen({
  estimatedDowntime,
  statusPageUrl,
  onRefresh,
  className = "",
}: {
  estimatedDowntime?: string;
  statusPageUrl?: string;
  onRefresh?: () => void;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center justify-center min-h-[70vh] px-6 text-center animate-fadeIn ${className}`} role="alert">
      {/* Gear icon */}
      <div className="w-24 h-24 mb-6 text-[var(--color-accent,#c9a227)]/40">
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5" className="animate-spin" style={{ animationDuration: "8s" }}>
          <circle cx="50" cy="50" r="20" opacity="0.2" />
          <circle cx="50" cy="50" r="8" opacity="0.3" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
            const rad = (angle * Math.PI) / 180;
            return (
              <line key={angle} x1={50 + 22 * Math.cos(rad)} y1={50 + 22 * Math.sin(rad)} x2={50 + 32 * Math.cos(rad)} y2={50 + 32 * Math.sin(rad)} strokeWidth="4" strokeLinecap="round" opacity="0.2" />
            );
          })}
        </svg>
      </div>
      <h2 className="text-2xl font-bold mb-3">Scheduled Maintenance</h2>
      <p className="text-sm text-white/50 max-w-md mb-2">
        We&apos;re performing system upgrades to improve your experience. Please check back shortly.
      </p>
      {estimatedDowntime && (
        <p className="text-xs text-[var(--color-accent,#c9a227)] font-mono mb-6">
          Estimated downtime: {estimatedDowntime}
        </p>
      )}
      <div className="flex gap-3">
        {statusPageUrl && (
          <a href={statusPageUrl} target="_blank" rel="noopener noreferrer" className="px-5 py-2.5 rounded-xl border border-white/10 text-white/60 text-sm font-medium hover:bg-white/5 transition-all">
            Status Page →
          </a>
        )}
        {onRefresh && (
          <button onClick={onRefresh} className="px-5 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">
            Refresh
          </button>
        )}
      </div>
    </div>
  );
}
