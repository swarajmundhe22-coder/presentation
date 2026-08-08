"use client";
// ============================================================
// SessionExpiredModal — Auth session expired with work preservation
// ============================================================

import React, { useEffect } from "react";

export default function SessionExpiredModal({
  open,
  onRefresh,
  onSignIn,
  preserveFormData = true,
  className = "",
}: {
  open: boolean;
  onRefresh?: () => void;
  onSignIn?: () => void;
  preserveFormData?: boolean;
  className?: string;
}) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="session-expired-title">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fadeIn" onClick={onSignIn} />
      <div className={`relative w-full max-w-sm bg-white dark:bg-[#1a1a2e] rounded-2xl shadow-2xl border border-gray-200/20 dark:border-white/10 p-6 text-center animate-scaleIn ${className}`}>
        <div className="w-14 h-14 rounded-xl bg-amber-500/10 flex items-center justify-center mx-auto mb-4">
          <svg className="w-7 h-7 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
          </svg>
        </div>
        <h3 id="session-expired-title" className="text-lg font-bold mb-2">Session Expired</h3>
        <p className="text-sm text-gray-500 dark:text-white/50 mb-1">Your authentication session has timed out.</p>
        {preserveFormData && (
          <p className="text-xs text-emerald-400/80 mb-5">Your unsaved work has been preserved locally.</p>
        )}
        {!preserveFormData && <div className="mb-5" />}
        <div className="flex gap-3 justify-center">
          {onRefresh && (
            <button onClick={onRefresh} className="px-5 py-2.5 rounded-xl border border-gray-200 dark:border-white/10 text-gray-600 dark:text-white/70 text-sm font-medium hover:bg-gray-50 dark:hover:bg-white/5 transition-all">
              Refresh Token
            </button>
          )}
          {onSignIn && (
            <button onClick={onSignIn} className="px-5 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">
              Sign In Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
