"use client";
// ============================================================
// OfflineBanner — Persistent banner when user is offline
// Auto-hides on reconnect, disables destructive actions
// ============================================================

import React, { useState, useEffect, useRef } from "react";
import { useUIState } from "./UIStateProvider";

export default function OfflineBanner({ className = "" }: { className?: string }) {
  const { isOffline } = useUIState();
  const [visible, setVisible] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const wasOffline = useRef(false);

  useEffect(() => {
    if (isOffline) {
      setVisible(true);
      setReconnecting(false);
      wasOffline.current = true;
    } else if (wasOffline.current) {
      // We just came back online
      setReconnecting(true);
      const timer = setTimeout(() => {
        setVisible(false);
        setReconnecting(false);
        wasOffline.current = false;
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isOffline]);

  if (!visible && !reconnecting) return null;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`fixed top-0 left-0 right-0 z-[9999] transition-all duration-300 ${
        reconnecting
          ? "bg-emerald-500/90 text-white"
          : "bg-amber-500/90 text-white"
      } backdrop-blur-md shadow-lg ${className}`}
    >
      <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-center gap-3 text-sm font-medium">
        {reconnecting ? (
          <>
            <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.3" />
              <path d="M12 2a10 10 0 0110 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <span>Reconnected! Resuming normal operation.</span>
          </>
        ) : (
          <>
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="1" y1="1" x2="23" y2="23" />
              <path d="M16.72 11.06A10.94 10.94 0 0119 12.55" />
              <path d="M5 12.55a10.94 10.94 0 015.17-2.39" />
              <path d="M10.71 5.05A16 16 0 0122.56 9" />
              <path d="M1.42 9a15.91 15.91 0 014.7-2.88" />
              <path d="M8.53 16.11a6 6 0 016.95 0" />
              <line x1="12" y1="20" x2="12.01" y2="20" />
            </svg>
            <span>You are currently offline. Some features may be unavailable.</span>
            <span className="text-amber-100 text-xs">·</span>
            <span className="text-amber-100 text-xs">Actions will queue automatically</span>
          </>
        )}
      </div>
    </div>
  );
}
