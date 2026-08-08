"use client";
// ============================================================
// EmptyState Component — Polished empty data state with illustration
// Answers: What happened? Why? What should the user do next?
// ============================================================

import React from "react";
import type { EmptyStateProps } from "./types";

const illustrations: Record<string, React.ReactNode> = {
  reports: (
    <svg viewBox="0 0 200 200" className="w-full h-full" fill="none">
      <rect x="40" y="30" width="120" height="150" rx="12" stroke="currentColor" strokeWidth="2" opacity="0.15" />
      <rect x="55" y="55" width="60" height="4" rx="2" fill="currentColor" opacity="0.2" />
      <rect x="55" y="70" width="90" height="3" rx="1.5" fill="currentColor" opacity="0.12" />
      <rect x="55" y="82" width="80" height="3" rx="1.5" fill="currentColor" opacity="0.12" />
      <rect x="55" y="94" width="90" height="3" rx="1.5" fill="currentColor" opacity="0.12" />
      <rect x="55" y="106" width="70" height="3" rx="1.5" fill="currentColor" opacity="0.12" />
      <circle cx="140" cy="140" r="35" stroke="currentColor" strokeWidth="2" strokeDasharray="6 4" opacity="0.2" />
      <path d="M130 140 L140 150 L155 130" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.3" />
    </svg>
  ),
  projects: (
    <svg viewBox="0 0 200 200" className="w-full h-full" fill="none">
      <rect x="25" y="50" width="65" height="50" rx="8" stroke="currentColor" strokeWidth="2" opacity="0.15" />
      <rect x="110" y="50" width="65" height="50" rx="8" stroke="currentColor" strokeWidth="2" opacity="0.15" />
      <rect x="25" y="115" width="150" height="45" rx="8" stroke="currentColor" strokeWidth="2" strokeDasharray="6 4" opacity="0.15" />
      <path d="M90 125 L100 115 L110 125" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.25" />
      <line x1="100" y1="115" x2="100" y2="150" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.25" />
    </svg>
  ),
  simulations: (
    <svg viewBox="0 0 200 200" className="w-full h-full" fill="none">
      <circle cx="100" cy="100" r="60" stroke="currentColor" strokeWidth="2" opacity="0.12" />
      <circle cx="100" cy="100" r="40" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.15" />
      <circle cx="100" cy="100" r="20" stroke="currentColor" strokeWidth="1.5" opacity="0.18" />
      <line x1="100" y1="40" x2="100" y2="60" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.2" />
      <line x1="100" y1="140" x2="100" y2="160" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.2" />
      <line x1="40" y1="100" x2="60" y2="100" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.2" />
      <line x1="140" y1="100" x2="160" y2="100" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.2" />
      <circle cx="100" cy="100" r="4" fill="currentColor" opacity="0.3" />
    </svg>
  ),
  materials: (
    <svg viewBox="0 0 200 200" className="w-full h-full" fill="none">
      <polygon points="100,30 170,75 170,125 100,170 30,125 30,75" stroke="currentColor" strokeWidth="2" opacity="0.15" />
      <polygon points="100,50 150,82 150,118 100,150 50,118 50,82" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.18" />
      <circle cx="100" cy="100" r="6" fill="currentColor" opacity="0.25" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 200 200" className="w-full h-full" fill="none">
      <circle cx="85" cy="85" r="45" stroke="currentColor" strokeWidth="2.5" opacity="0.15" />
      <line x1="118" y1="118" x2="160" y2="160" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity="0.2" />
      <line x1="70" y1="85" x2="100" y2="85" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.15" />
      <line x1="85" y1="70" x2="85" y2="100" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.15" />
    </svg>
  ),
  notifications: (
    <svg viewBox="0 0 200 200" className="w-full h-full" fill="none">
      <path d="M100 40 C65 40 45 65 45 95 L45 125 L35 140 L165 140 L155 125 L155 95 C155 65 135 40 100 40Z" stroke="currentColor" strokeWidth="2" opacity="0.15" />
      <path d="M85 140 C85 155 92 165 100 165 C108 165 115 155 115 140" stroke="currentColor" strokeWidth="1.5" opacity="0.15" />
      <circle cx="130" cy="60" r="12" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.12" />
      <line x1="126" y1="60" x2="134" y2="60" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.15" />
    </svg>
  ),
  data: (
    <svg viewBox="0 0 200 200" className="w-full h-full" fill="none">
      <rect x="30" y="60" width="140" height="100" rx="6" stroke="currentColor" strokeWidth="2" opacity="0.12" />
      <line x1="30" y1="85" x2="170" y2="85" stroke="currentColor" strokeWidth="1" opacity="0.1" />
      <line x1="30" y1="110" x2="170" y2="110" stroke="currentColor" strokeWidth="1" opacity="0.1" />
      <line x1="30" y1="135" x2="170" y2="135" stroke="currentColor" strokeWidth="1" opacity="0.1" />
      <line x1="70" y1="60" x2="70" y2="160" stroke="currentColor" strokeWidth="1" opacity="0.1" />
      <line x1="130" y1="60" x2="130" y2="160" stroke="currentColor" strokeWidth="1" opacity="0.1" />
      <path d="M90 100 L100 85 L115 105 L130 90" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.2" />
    </svg>
  ),
  default: (
    <svg viewBox="0 0 200 200" className="w-full h-full" fill="none">
      <circle cx="100" cy="100" r="60" stroke="currentColor" strokeWidth="2" opacity="0.12" />
      <circle cx="100" cy="100" r="30" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.15" />
      <circle cx="100" cy="100" r="5" fill="currentColor" opacity="0.25" />
    </svg>
  ),
};

export default function EmptyState({
  icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  illustration = "default",
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center py-16 px-6 text-center animate-fadeIn ${className}`}
      role="status"
      aria-label={title}
    >
      {/* Illustration */}
      <div className="w-40 h-40 mb-8 text-[var(--color-primary, #1a1a2e)] animate-scaleIn">
        {icon || illustrations[illustration] || illustrations.default}
      </div>

      {/* Title */}
      <h3 className="text-xl font-semibold mb-2 text-[var(--color-text, #1a1a2e)] dark:text-white/90">
        {title}
      </h3>

      {/* Description */}
      <p className="text-sm max-w-md mb-8 text-[var(--color-text-muted, #6c757d)] leading-relaxed">
        {description}
      </p>

      {/* Actions */}
      <div className="flex items-center gap-3">
        {primaryAction && (
          <button
            onClick={primaryAction.onClick}
            className="px-6 py-2.5 rounded-xl bg-[var(--color-accent, #c9a227)] text-[var(--color-primary, #1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent, #c9a227)] focus:ring-offset-2"
            aria-label={primaryAction.label}
          >
            {primaryAction.label}
          </button>
        )}
        {secondaryAction && (
          <button
            onClick={secondaryAction.onClick}
            className="px-6 py-2.5 rounded-xl border border-[var(--color-border, #e2e8f0)] dark:border-white/10 text-[var(--color-text, #1a1a2e)] dark:text-white/70 font-medium text-sm hover:bg-[var(--color-bg-hover, #f8f9fa)] dark:hover:bg-white/5 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2"
            aria-label={secondaryAction.label}
          >
            {secondaryAction.label}
          </button>
        )}
      </div>
    </div>
  );
}
