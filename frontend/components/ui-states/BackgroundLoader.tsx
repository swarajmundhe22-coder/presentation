"use client";
// ============================================================
// BackgroundLoader — Non-blocking refresh indicator
// Keeps previous data visible while loading new data
// ============================================================

import React from "react";

export default function BackgroundLoader({
  show = false,
  message = "Refreshing…",
  className = "",
}: {
  show?: boolean;
  message?: string;
  className?: string;
}) {
  if (!show) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/60 dark:bg-white/[0.06] backdrop-blur-sm border border-gray-200/40 dark:border-white/[0.06] text-xs text-gray-500 dark:text-white/40 animate-fadeIn ${className}`}
    >
      <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" opacity="0.2" />
        <path d="M12 2a10 10 0 0110 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span>{message}</span>
    </div>
  );
}
