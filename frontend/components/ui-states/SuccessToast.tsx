"use client";
// ============================================================
// SuccessToast — Polished success confirmation with undo support
// Auto-dismisses, slide-in animation, accessible
// ============================================================

import React, { useEffect, useState } from "react";

export default function SuccessToast({
  show,
  title,
  message,
  undoAction,
  autoDismissMs = 5000,
  onDismiss,
}: {
  show: boolean;
  title: string;
  message?: string;
  undoAction?: () => void;
  autoDismissMs?: number;
  onDismiss?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (show) {
      setVisible(true);
      setExiting(false);
    } else if (visible) {
      setExiting(true);
      const t = setTimeout(() => { setVisible(false); setExiting(false); }, 300);
      return () => clearTimeout(t);
    }
  }, [show]);

  useEffect(() => {
    if (!show || autoDismissMs === 0) return;
    const t = setTimeout(() => {
      setExiting(true);
      setTimeout(() => { setVisible(false); setExiting(false); onDismiss?.(); }, 300);
    }, autoDismissMs);
    return () => clearTimeout(t);
  }, [show, autoDismissMs, onDismiss]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 right-6 z-[9999] max-w-sm w-full bg-white dark:bg-[#1a1a2e] rounded-2xl shadow-2xl border border-gray-200/40 dark:border-white/10 p-4 transition-all duration-300 ${
        exiting ? "translate-x-full opacity-0" : "translate-x-0 opacity-100 animate-slideInRight"
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Checkmark icon */}
        <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
          <svg className="w-4 h-4 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          {message && <p className="text-xs text-gray-500 dark:text-white/40 mt-0.5 truncate">{message}</p>}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {undoAction && (
            <button onClick={undoAction} className="text-xs font-medium text-[var(--color-accent,#c9a227)] hover:underline">
              Undo
            </button>
          )}
          <button
            onClick={() => { setExiting(true); setTimeout(() => { setVisible(false); onDismiss?.(); }, 300); }}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-white/60 transition-colors"
            aria-label="Dismiss"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
