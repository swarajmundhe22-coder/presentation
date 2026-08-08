"use client";
// ============================================================
// PermissionDenied — Browser permission request UI
// ============================================================

import React from "react";

const permissionLabels: Record<string, { icon: string; desc: string }> = {
  camera: { icon: "📷", desc: "Camera access is required for this feature. Please allow camera access in your browser settings." },
  location: { icon: "📍", desc: "Location access is required for geo-based analysis. Please allow location access in your browser settings." },
  notifications: { icon: "🔔", desc: "Notifications are needed to alert you when background tasks complete." },
  clipboard: { icon: "📋", desc: "Clipboard access is required to paste data into the application." },
  microphone: { icon: "🎤", desc: "Microphone access is required for voice commands." },
  storage: { icon: "💾", desc: "Storage access is required to save your preferences locally." },
};

export default function PermissionDenied({
  permission,
  onRetry,
  onSettings,
  className = "",
}: {
  permission: "camera" | "location" | "notifications" | "clipboard" | "microphone" | "storage";
  onRetry?: () => void;
  onSettings?: () => void;
  className?: string;
}) {
  const info = permissionLabels[permission] || { icon: "🔒", desc: "Permission is required." };

  return (
    <div className={`flex flex-col items-center justify-center py-12 px-6 text-center animate-fadeIn ${className}`} role="alert">
      <div className="text-4xl mb-4">{info.icon}</div>
      <h3 className="text-lg font-bold mb-2">Permission Required</h3>
      <p className="text-sm text-white/50 max-w-sm mb-6">{info.desc}</p>
      <div className="flex gap-3">
        {onRetry && (
          <button onClick={onRetry} className="px-5 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">
            Try Again
          </button>
        )}
        {onSettings && (
          <button onClick={onSettings} className="px-5 py-2.5 rounded-xl border border-white/10 text-white/60 text-sm font-medium hover:bg-white/5 transition-all">
            Open Settings
          </button>
        )}
      </div>
    </div>
  );
}
