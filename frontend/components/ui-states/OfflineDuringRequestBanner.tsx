"use client";
// ============================================================
// OfflineDuringRequestBanner — State #18
// Detects when a request starts online but network disconnects
// mid-request. Pauses request, resumes on reconnect, notifies.
// ============================================================

import React, { useState, useEffect, useRef, useCallback } from "react";

export default function OfflineDuringRequestBanner({
  active = false,
  requestName = "request",
  onResume,
  onCancel,
  className = "",
}: {
  /** Whether a request is currently in-flight */
  active?: boolean;
  /** Human-readable name of the in-flight request */
  requestName?: string;
  /** Called when network recovers and request should resume */
  onResume?: () => void;
  /** Called when user cancels the request */
  onCancel?: () => void;
  className?: string;
}) {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [reconnected, setReconnected] = useState(false);
  const wasOfflineRef = useRef(false);
  const onResumeRef = useRef(onResume);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep onResume ref current without re-creating event listeners
  useEffect(() => {
    onResumeRef.current = onResume;
  }, [onResume]);

  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
      wasOfflineRef.current = true;
    };

    const handleOnline = () => {
      setIsOffline(false);
      if (wasOfflineRef.current && active) {
        setReconnected(true);
        wasOfflineRef.current = false;
        // Auto-dismiss reconnection notice after 3s
        if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = setTimeout(() => setReconnected(false), 3000);
        onResumeRef.current?.();
      }
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    setIsOffline(!navigator.onLine);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    };
  }, [active]);

  // Don't show if no request is active and not offline
  if (!active && !reconnected) return null;

  // --- Reconnected banner (brief flash) ---
  if (reconnected) {
    return (
      <div
        className={`flex items-center gap-3 px-4 py-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl animate-fadeIn ${className}`}
        role="status"
        aria-live="polite"
      >
        <svg className="w-4 h-4 text-emerald-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" />
        </svg>
        <span className="text-sm text-emerald-300 font-medium flex-1">
          Connection restored — resuming {requestName}
        </span>
      </div>
    );
  }

  // --- Offline during request ---
  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 bg-amber-500/5 border border-amber-500/10 rounded-xl animate-fadeIn ${className}`}
      role="alert"
      aria-live="assertive"
    >
      {/* Pulsing indicator */}
      <span className="relative flex h-3 w-3 flex-shrink-0" aria-hidden="true">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400" />
      </span>

      <div className="flex-1 min-w-0">
        <p className="text-sm text-amber-300 font-medium">
          {isOffline ? "Connection lost" : "Reconnecting…"}
        </p>
        <p className="text-xs text-white/40 mt-0.5 truncate">
          {requestName} is paused — it will resume automatically when your connection is restored.
        </p>
      </div>

      {onCancel && (
        <button
          onClick={onCancel}
          className="px-3 py-1.5 rounded-lg border border-amber-500/10 text-amber-400/70 text-xs font-medium hover:bg-amber-500/10 transition-all flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
        >
          Cancel
        </button>
      )}
    </div>
  );
}
