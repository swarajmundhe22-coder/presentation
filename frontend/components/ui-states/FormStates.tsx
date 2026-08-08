"use client";
// ============================================================
// FormStates — Visual form state feedback component
// Shows inline validation, submitting spinner, success/failure,
// unsaved changes indicator, disabled/read-only overlays
// ============================================================

import React, { useEffect, useState } from "react";

export type FormStateType = "idle" | "typing" | "validating" | "submitting" | "success" | "failed" | "disabled" | "readonly";

interface FieldError {
  field: string;
  message: string;
}

export default function FormStates({
  formState = "idle",
  errors = [],
  successMessage = "Changes saved successfully",
  errorMessage = "",
  isDirty = false,
  onRetry,
  onDismissSuccess,
  className = "",
}: {
  formState?: FormStateType;
  errors?: FieldError[];
  successMessage?: string;
  errorMessage?: string;
  isDirty?: boolean;
  onRetry?: () => void;
  onDismissSuccess?: () => void;
  className?: string;
}) {
  const [autoDismissed, setAutoDismissed] = useState(false);

  // Auto-dismiss success after 5s if no onDismissSuccess provided
  useEffect(() => {
    if (formState === "success" && !onDismissSuccess) {
      setAutoDismissed(false);
      const t = setTimeout(() => setAutoDismissed(true), 5000);
      return () => clearTimeout(t);
    }
    setAutoDismissed(false);
  }, [formState, onDismissSuccess]);

  if (autoDismissed) return null;

  // --- Unsaved changes indicator ---
  const unsavedBanner = isDirty && formState !== "submitting" && formState !== "success" && formState !== "failed";

  // --- Submitting overlay ---
  if (formState === "submitting") {
    return (
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl bg-blue-500/5 border border-blue-500/10 animate-fadeIn ${className}`} role="status" aria-live="polite">
        <svg className="animate-spin h-5 w-5 text-blue-400" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity="0.2" />
          <path d="M12 2a10 10 0 0110 10" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
        <span className="text-sm text-blue-300 font-medium">Submitting…</span>
      </div>
    );
  }

  // --- Validation errors ---
  if (formState === "failed" && errors.length > 0) {
    return (
      <div className={`space-y-2 animate-fadeIn ${className}`} role="alert" aria-live="assertive">
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-500/5 border border-red-500/10">
          <svg className="w-4 h-4 text-red-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" /><path d="M12 8v4m0 4h.01" />
          </svg>
          <span className="text-sm text-red-300 font-medium">
            {errors.length === 1 ? "1 validation error" : `${errors.length} validation errors`} found
          </span>
        </div>
        {errors.map((err, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-2 ml-4 rounded-lg bg-red-500/5 border border-red-500/5 text-sm">
            <span className="text-red-400/80 font-mono text-xs min-w-[80px]">{err.field}</span>
            <span className="text-white/50">{err.message}</span>
          </div>
        ))}
        {errorMessage && (
          <div className="px-4 py-2 ml-4 rounded-lg bg-red-500/10 text-sm text-red-300">
            {errorMessage}
          </div>
        )}
        {onRetry && (
          <button onClick={onRetry} className="ml-4 mt-1 px-4 py-2 rounded-xl bg-red-500/10 text-red-400 text-sm font-medium hover:bg-red-500/20 transition-all">
            Try Again
          </button>
        )}
      </div>
    );
  }

  // --- Failed with generic error ---
  if (formState === "failed") {
    return (
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/5 border border-red-500/10 animate-fadeIn ${className}`} role="alert" aria-live="assertive">
        <svg className="w-4 h-4 text-red-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" /><path d="M12 8v4m0 4h.01" />
        </svg>
        <span className="text-sm text-red-300 flex-1">{errorMessage || "Submission failed. Please try again."}</span>
        {onRetry && (
          <button onClick={onRetry} className="px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 text-xs font-medium hover:bg-red-500/20 transition-all">
            Retry
          </button>
        )}
      </div>
    );
  }

  // --- Success ---
  if (formState === "success") {
    return (
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10 animate-fadeIn ${className}`} role="status" aria-live="polite">
        <svg className="w-5 h-5 text-emerald-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" />
        </svg>
        <span className="text-sm text-emerald-300 font-medium flex-1">{successMessage}</span>
        {onDismissSuccess && (
          <button onClick={onDismissSuccess} className="text-emerald-400/60 hover:text-emerald-400 transition-colors" aria-label="Dismiss">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
          </button>
        )}
      </div>
    );
  }

  // --- Validating spinner ---
  if (formState === "validating") {
    return (
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl bg-blue-500/5 border border-blue-500/10 animate-fadeIn ${className}`} role="status" aria-live="polite">
        <svg className="animate-spin h-4 w-4 text-blue-400" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity="0.2" />
          <path d="M12 2a10 10 0 0110 10" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
        <span className="text-sm text-blue-300">Validating…</span>
      </div>
    );
  }

  // --- Disabled / Read-only ---
  if (formState === "disabled" || formState === "readonly") {
    return (
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.06] animate-fadeIn ${className}`} role="status">
        <svg className="w-4 h-4 text-white/30 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0110 0v4" />
        </svg>
        <span className="text-sm text-white/40">
          {formState === "disabled" ? "This form is currently disabled" : "This form is read-only"}
        </span>
      </div>
    );
  }

  // --- Unsaved changes banner ---
  if (unsavedBanner) {
    return (
      <div className={`flex items-center gap-3 px-4 py-2.5 rounded-xl bg-amber-500/5 border border-amber-500/10 animate-fadeIn ${className}`} role="status" aria-live="polite">
        <svg className="w-4 h-4 text-amber-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
        </svg>
        <span className="text-sm text-amber-300">You have unsaved changes</span>
      </div>
    );
  }

  // --- Idle / Typing — no visual output (form handles this natively) ---
  return null;
}
