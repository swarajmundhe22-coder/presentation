"use client";
// ============================================================
// SkeletonLoader — Animated placeholder matching final content layout
// Supports cards, tables, forms, charts, and custom layouts
// ============================================================

import React from "react";

function SkeletonPulse({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-gradient-to-r from-gray-200/60 via-gray-200/30 to-gray-200/60 dark:from-white/[0.06] dark:via-white/[0.03] dark:to-white/[0.06] bg-[length:200%_100%] ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
}

export function SkeletonText({ lines = 3, className = "" }: { lines?: number; className?: string }) {
  return (
    <div className={`space-y-2.5 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonPulse
          key={i}
          className={`h-3.5 ${i === lines - 1 ? "w-3/5" : "w-full"}`}
        />
      ))}
    </div>
  );
}

export function SkeletonCard({ lines = 3, avatar = false, image = false, className = "" }: {
  lines?: number;
  avatar?: boolean;
  image?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`p-5 rounded-2xl border border-gray-200/40 dark:border-white/[0.06] bg-white/50 dark:bg-white/[0.03] backdrop-blur-sm ${className}`}
      aria-hidden="true"
    >
      {image && <SkeletonPulse className="w-full h-32 rounded-xl mb-4" />}
      {avatar && (
        <div className="flex items-center gap-3 mb-4">
          <SkeletonPulse className="w-10 h-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <SkeletonPulse className="h-4 w-1/3" />
            <SkeletonPulse className="h-3 w-1/4" />
          </div>
        </div>
      )}
      <SkeletonText lines={lines} />
    </div>
  );
}

export function SkeletonTable({ rows = 5, columns = 4, className = "" }: {
  rows?: number;
  columns?: number;
  className?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-2xl border border-gray-200/40 dark:border-white/[0.06] ${className}`} aria-hidden="true">
      <div className="flex gap-4 p-4 bg-gray-100/50 dark:bg-white/[0.03]">
        {Array.from({ length: columns }).map((_, i) => (
          <SkeletonPulse key={i} className="h-4 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, ri) => (
        <div key={ri} className="flex gap-4 p-4 border-t border-gray-100/40 dark:border-white/[0.04]">
          {Array.from({ length: columns }).map((_, ci) => (
            <SkeletonPulse key={ci} className="h-3.5 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonChart({ className = "" }: { className?: string }) {
  const barHeights = [40, 65, 50, 80, 35, 70, 55, 90, 45, 75, 60, 85];
  return (
    <div className={`p-5 rounded-2xl border border-gray-200/40 dark:border-white/[0.06] ${className}`} aria-hidden="true">
      <SkeletonPulse className="h-4 w-1/4 mb-4" />
      <div className="flex items-end gap-2 h-40">
        {barHeights.map((h, i) => (
          <SkeletonPulse key={i} className="flex-1 rounded-t" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}

export function SkeletonForm({ fields = 4, className = "" }: { fields?: number; className?: string }) {
  return (
    <div className={`space-y-5 ${className}`} aria-hidden="true">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-2">
          <SkeletonPulse className="h-3.5 w-1/4" />
          <SkeletonPulse className="h-11 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonStatCard({ className = "" }: { className?: string }) {
  return (
    <div className={`p-5 rounded-2xl border border-gray-200/40 dark:border-white/[0.06] bg-white/50 dark:bg-white/[0.03] ${className}`} aria-hidden="true">
      <SkeletonPulse className="h-3 w-1/3 mb-3" />
      <SkeletonPulse className="h-8 w-1/2 mb-2" />
      <SkeletonPulse className="h-3 w-2/5" />
    </div>
  );
}

export function SkeletonGrid({ count = 6, columns = 3, className = "" }: {
  count?: number;
  columns?: number;
  className?: string;
}) {
  const gridCols = columns === 2 ? "grid-cols-1 sm:grid-cols-2" :
    columns === 4 ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" :
    "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
  return (
    <div className={`grid ${gridCols} gap-4 ${className}`} aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} lines={2} />
      ))}
    </div>
  );
}

// --- Inline Loading Spinner (simple variant) ---
export function LoadingSpinner({ size = "md", className = "" }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const sizes = { sm: "w-4 h-4", md: "w-6 h-6", lg: "w-10 h-10" };
  return (
    <div className={`flex items-center justify-center ${className}`} role="status" aria-label="Loading">
      <svg className={`${sizes[size]} animate-spin text-[var(--color-accent,#c9a227)]`} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2.5" opacity="0.2" />
        <path d="M12 2a10 10 0 0110 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

// --- Loading State (combines spinner + message) ---
export function LoadingState({
  variant = "spinner",
  size = "md",
  message,
  fullScreen = false,
  className = "",
}: {
  variant?: "spinner" | "skeleton" | "pulse" | "progress";
  size?: "sm" | "md" | "lg";
  message?: string;
  fullScreen?: boolean;
  className?: string;
}) {
  if (variant === "skeleton") {
    return <SkeletonCard className={className} />;
  }

  const content = (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`} role="status">
      {variant === "pulse" ? (
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="w-2.5 h-2.5 rounded-full bg-[var(--color-accent,#c9a227)] animate-pulseGlow" style={{ animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>
      ) : (
        <LoadingSpinner size={size} />
      )}
      {message && <p className="text-sm text-gray-500 dark:text-white/40">{message}</p>}
    </div>
  );

  if (fullScreen) {
    return <div className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/20 backdrop-blur-sm">{content}</div>;
  }
  return content;
}

export default function SkeletonLoader({
  variant = "card",
  lines = 3,
  className = "",
}: {
  variant?: "card" | "table" | "form" | "chart" | "stat" | "grid" | "text";
  lines?: number;
  className?: string;
}) {
  const srOnly = <span className="sr-only" role="status">Loading content…</span>;

  switch (variant) {
    case "table": return <>{srOnly}<SkeletonTable className={className} /></>;
    case "form": return <>{srOnly}<SkeletonForm className={className} /></>;
    case "chart": return <>{srOnly}<SkeletonChart className={className} /></>;
    case "stat": return <>{srOnly}<SkeletonStatCard className={className} /></>;
    case "grid": return <>{srOnly}<SkeletonGrid className={className} /></>;
    case "text": return <>{srOnly}<SkeletonText lines={lines} className={className} /></>;
    default: return <>{srOnly}<SkeletonCard lines={lines} className={className} /></>;
  }
}
