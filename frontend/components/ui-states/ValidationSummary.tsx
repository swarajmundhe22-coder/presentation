"use client";
// ============================================================
// ValidationSummary — Inline validation summary for forms
// Shows field-level errors with auto-scroll to first invalid field
// Also displays _form errors as general messages
// ============================================================

import React from "react";

export default function ValidationSummary({
  errors,
  onFieldFocus,
  className = "",
}: {
  errors: Record<string, string>;
  onFieldFocus?: (field: string) => void;
  className?: string;
}) {
  const fieldEntries = Object.entries(errors).filter(([k]) => k !== "_form");
  const formError = errors._form;

  if (fieldEntries.length === 0 && !formError) return null;

  return (
    <div
      className={`p-4 rounded-xl bg-red-500/5 border border-red-500/10 animate-fadeIn ${className}`}
      role="alert"
      aria-live="polite"
    >
      {/* Form-level error message */}
      {formError && (
        <div className="flex items-center gap-2 mb-3 p-3 rounded-lg bg-red-500/10 border border-red-500/15">
          <svg className="w-4 h-4 text-red-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="10" /><path d="M12 8v4m0 4h.01" />
          </svg>
          <span className="text-sm text-red-300">{formError}</span>
        </div>
      )}

      {/* Field-level errors */}
      {fieldEntries.length > 0 && (
        <>
          <div className="flex items-center gap-2 mb-3">
            <svg className="w-4 h-4 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="10" /><path d="M12 8v4m0 4h.01" />
            </svg>
            <span className="text-sm font-semibold text-red-400">
              {fieldEntries.length} validation {fieldEntries.length === 1 ? "error" : "errors"} found
            </span>
          </div>
          <div className="space-y-1.5">
            {fieldEntries.map(([field, message]) => (
              <button
                key={field}
                onClick={() => onFieldFocus?.(field)}
                className="w-full flex items-center gap-2 text-left text-sm hover:bg-red-500/5 rounded-lg px-2 py-1 transition-colors"
              >
                <span className="text-xs font-mono text-red-400/80 min-w-[80px]">{field}</span>
                <span className="text-white/60 dark:text-white/50">{message}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
