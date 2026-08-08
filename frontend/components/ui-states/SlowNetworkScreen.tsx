"use client";
// ============================================================
// SlowNetworkScreen — Progressive disclosure for slow connections
// Shows escalating messages based on elapsed time
// ============================================================

import React from "react";

export default function SlowNetworkScreen({
  elapsed,
  onRetry,
  onContinue,
  className = "",
}: {
  elapsed: number;
  onRetry?: () => void;
  onContinue?: () => void;
  className?: string;
}) {
  const level = elapsed > 10000 ? "severe" : elapsed > 5000 ? "moderate" : "mild";

  const messages = {
    mild: { title: "Taking longer than usual", desc: "The server is responding slowly. You can continue waiting or try again." },
    moderate: { title: "Slow connection detected", desc: "Your network appears slow. This may affect the quality of your experience." },
    severe: { title: "Connection timeout imminent", desc: "The request has been running for a long time. The server may be unavailable." },
  };
  const { title, desc } = messages[level];

  return (
    <div className={`flex flex-col items-center justify-center py-12 px-6 text-center animate-fadeIn ${className}`} role="alert">
      {/* Animated signal icon */}
      <div className="w-16 h-16 mb-5 text-[var(--color-accent,#c9a227)]">
        <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" className="animate-pulse">
          <circle cx="32" cy="32" r="6" opacity="0.4" />
          <path d="M22 22 a14 14 0 010 20" opacity="0.3" strokeLinecap="round" />
          <path d="M42 22 a14 14 0 000 20" opacity="0.3" strokeLinecap="round" />
          {level !== "mild" && <path d="M16 16 a22 22 0 000 32" opacity="0.2" strokeLinecap="round" />}
          {level === "severe" && <path d="M48 16 a22 22 0 010 32" opacity="0.15" strokeLinecap="round" />}
        </svg>
      </div>

      <h3 className="text-lg font-bold mb-2">{title}</h3>
      <p className="text-sm text-white/50 max-w-sm mb-1">{desc}</p>
      <p className="text-xs text-white/30 font-mono mb-6">
        {Math.round(elapsed / 1000)}s elapsed
      </p>

      <div className="flex gap-3">
        {onContinue && (
          <button onClick={onContinue} className="px-5 py-2 rounded-xl border border-white/10 text-white/60 text-sm font-medium hover:bg-white/5 transition-all">
            Continue Waiting
          </button>
        )}
        {onRetry && (
          <button onClick={onRetry} className="px-5 py-2 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
