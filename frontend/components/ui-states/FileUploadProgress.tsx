"use client";
// ============================================================
// FileUploadProgress — Full upload lifecycle with progress bars
// ============================================================

import React from "react";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const statusConfig = {
  queued: { color: "bg-gray-400", label: "Queued", icon: "⏳" },
  uploading: { color: "bg-[var(--color-accent,#c9a227)]", label: "Uploading", icon: "⬆️" },
  processing: { color: "bg-blue-400", label: "Processing", icon: "⚙️" },
  paused: { color: "bg-amber-400", label: "Paused", icon: "⏸️" },
  cancelled: { color: "bg-gray-400", label: "Cancelled", icon: "🚫" },
  completed: { color: "bg-emerald-400", label: "Completed", icon: "✅" },
  failed: { color: "bg-red-400", label: "Failed", icon: "❌" },
};

export default function FileUploadProgress({
  files,
  onCancel,
  onRetry,
  onPause,
  onResume,
  className = "",
}: {
  files: Array<{
    name: string;
    size: number;
    progress: number;
    status: "queued" | "uploading" | "processing" | "paused" | "cancelled" | "completed" | "failed";
    error?: string;
  }>;
  onCancel?: (index: number) => void;
  onRetry?: (index: number) => void;
  onPause?: (index: number) => void;
  onResume?: (index: number) => void;
  className?: string;
}) {
  const activeCount = files.filter((f) => f.status === "uploading" || f.status === "processing").length;

  return (
    <div className={`space-y-3 ${className}`} role="region" aria-label="File uploads">
      {activeCount > 0 && (
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-white/40">
          <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" opacity="0.2" />
            <path d="M12 2a10 10 0 0110 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span>{activeCount} file{activeCount > 1 ? "s" : ""} uploading…</span>
        </div>
      )}

      {files.map((file, i) => {
        const config = statusConfig[file.status];
        return (
          <div key={i} className="p-3 rounded-xl border border-gray-200/40 dark:border-white/[0.06] bg-white/50 dark:bg-white/[0.03] animate-fadeIn">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-sm">{config.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{file.name}</p>
                <p className="text-xs text-gray-400 dark:text-white/30">
                  {formatSize(file.size)} · {config.label}
                  {file.progress > 0 && file.status !== "completed" && ` · ${file.progress}%`}
                </p>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                {file.status === "failed" && onRetry && (
                  <button onClick={() => onRetry(i)} className="text-xs text-[var(--color-accent,#c9a227)] hover:underline">Retry</button>
                )}
                {file.status === "uploading" && onPause && (
                  <button onClick={() => onPause(i)} className="text-xs text-amber-400 hover:underline">Pause</button>
                )}
                {file.status === "paused" && onResume && (
                  <button onClick={() => onResume(i)} className="text-xs text-[var(--color-accent,#c9a227)] hover:underline">Resume</button>
                )}
                {(file.status === "uploading" || file.status === "queued" || file.status === "paused") && onCancel && (
                  <button onClick={() => onCancel(i)} className="text-xs text-gray-400 hover:text-red-400 transition-colors">Cancel</button>
                )}
              </div>
            </div>

            {/* Progress bar */}
            {(file.status === "uploading" || file.status === "processing" || file.status === "paused") && (
              <div className="h-1.5 bg-gray-200/50 dark:bg-white/5 rounded-full overflow-hidden">
                <div className={`h-full ${config.color} rounded-full transition-all duration-300`} style={{ width: `${file.progress}%` }} />
              </div>
            )}

            {file.status === "failed" && file.error && (
              <p className="text-xs text-red-400/80 mt-1">{file.error}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
