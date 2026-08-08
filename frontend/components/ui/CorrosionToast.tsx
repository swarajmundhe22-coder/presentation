// ============================================================
// CORROSION Design System — CorrosionToast
// Toast notification with corrosion state theming
// ============================================================

"use client";

import React, { useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { X, CheckCircle, AlertTriangle, AlertOctagon, Info } from "lucide-react";
import { cn } from "../../lib/utils";
import { toastVariants } from "./animations";
import type { CorrosionToastProps, ToastType } from "./types";

const typeConfig: Record<
  ToastType,
  {
    icon: React.ReactNode;
    border: string;
    bg: string;
    text: string;
    accent: string;
  }
> = {
  passivation: {
    icon: <CheckCircle className="w-4 h-4" />,
    border: "border-teal/30",
    bg: "bg-teal/10",
    text: "text-teal",
    accent: "text-teal",
  },
  depassivation: {
    icon: <AlertTriangle className="w-4 h-4" />,
    border: "border-warning/30",
    bg: "bg-warning/10",
    text: "text-warning",
    accent: "text-warning",
  },
  failure: {
    icon: <AlertOctagon className="w-4 h-4" />,
    border: "border-danger/30",
    bg: "bg-danger/10",
    text: "text-danger",
    accent: "text-danger",
  },
  info: {
    icon: <Info className="w-4 h-4" />,
    border: "border-accent/30",
    bg: "bg-accent/10",
    text: "text-accent",
    accent: "text-accent",
  },
};

export const CorrosionToast: React.FC<CorrosionToastProps> = ({
  id,
  type = "info",
  title,
  message,
  duration = 5000,
  onClose,
}) => {
  const config = typeConfig[type];

  const handleClose = useCallback(() => {
    onClose?.(id);
  }, [id, onClose]);

  useEffect(() => {
    if (duration <= 0) return;
    const timer = setTimeout(handleClose, duration);
    return () => clearTimeout(timer);
  }, [duration, handleClose]);

  return (
    <motion.div
      layout
      initial="hidden"
      animate="visible"
      exit="exit"
      variants={toastVariants}
      className={cn(
        "relative w-full max-w-sm overflow-hidden rounded-2xl border backdrop-blur-xl shadow-2xl",
        "bg-[rgba(18,18,18,0.85)]",
        config.border
      )}
    >
      {/* Left accent bar */}
      <div
        className={cn("absolute left-0 top-0 bottom-0 w-[3px]", config.bg)}
        style={{
          background:
            type === "passivation"
              ? "#2D8A7B"
              : type === "depassivation"
              ? "#D49B3D"
              : type === "failure"
              ? "#C94444"
              : "#C49B3D",
        }}
      />

      <div className="flex items-start gap-3 p-4 pl-5">
        {/* Icon */}
        <div className={cn("mt-0.5 shrink-0", config.text)}>
          {config.icon}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className={cn("text-sm font-semibold font-display", config.accent)}>
            {title}
          </p>
          {message && (
            <p className="mt-1 text-xs text-white/60 leading-relaxed font-body">
              {message}
            </p>
          )}
        </div>

        {/* Close button */}
        {onClose && (
          <button
            type="button"
            onClick={handleClose}
            className="shrink-0 p-1 rounded-lg text-white/30 hover:text-white/70 hover:bg-white/[0.06] transition-all"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Auto-dismiss progress bar */}
      {duration > 0 && (
        <motion.div
          className={cn("h-[2px] origin-left", config.bg)}
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: duration / 1000, ease: "linear" }}
          style={{
            background:
              type === "passivation"
                ? "#2D8A7B"
                : type === "depassivation"
                ? "#D49B3D"
                : type === "failure"
                ? "#C94444"
                : "#C49B3D",
          }}
        />
      )}
    </motion.div>
  );
};

export default CorrosionToast;
