"use client";
// ============================================================
// RetryButton — Reusable retry button with countdown and loading
// ============================================================

import React, { useState, useEffect } from "react";

export default function RetryButton({
  onRetry,
  countdown = 0,
  loading = false,
  label = "Retry",
  className = "",
}: {
  onRetry: () => void;
  countdown?: number;
  loading?: boolean;
  label?: string;
  className?: string;
}) {
  const [remaining, setRemaining] = useState(countdown);

  useEffect(() => {
    setRemaining(countdown);
  }, [countdown]);

  useEffect(() => {
    if (remaining <= 0) return;
    const t = setInterval(() => setRemaining((r) => r - 1), 1000);
    return () => clearInterval(t);
  }, [remaining]);

  const disabled = loading || remaining > 0;

  return (
    <button
      onClick={onRetry}
      disabled={disabled}
      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      aria-label={remaining > 0 ? `${label} in ${remaining}s` : label}
    >
      {loading ? (
        <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.3" />
          <path d="M12 2a10 10 0 0110 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      ) : (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="23 4 23 10 17 10" />
          <path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" />
        </svg>
      )}
      {remaining > 0 ? `${label} in ${remaining}s` : loading ? "Retrying…" : label}
    </button>
  );
}
