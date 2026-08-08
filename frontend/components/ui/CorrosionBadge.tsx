// ============================================================
// CORROSION Design System — CorrosionBadge
// Status badge with corrosion state visualization
// ============================================================

"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";
import type { CorrosionBadgeProps } from "./types";

const variantStyles: Record<string, string> = {
  passive: "bg-teal/15 text-teal border-teal/30",
  active: "bg-danger/15 text-danger border-danger/30",
  transient: "bg-warning/15 text-warning border-warning/30",
  pitting: "bg-accent/15 text-accent border-accent/30",
  crevice: "bg-success/15 text-success border-success/30",
  custom: "",
};

const sizeStyles: Record<string, string> = {
  sm: "px-2 py-0.5 text-[10px]",
  md: "px-2.5 py-1 text-xs",
  lg: "px-3 py-1.5 text-sm",
};

export const CorrosionBadge: React.FC<CorrosionBadgeProps> = ({
  variant = "passive",
  size = "md",
  pulse = false,
  children,
  className,
  customColor,
}) => {
  const colorStyle =
    variant === "custom" && customColor
      ? `bg-[${customColor}]/15 text-[${customColor}] border-[${customColor}]/30`
      : variantStyles[variant];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-mono font-bold uppercase tracking-wider",
        sizeStyles[size],
        colorStyle,
        className
      )}
    >
      {pulse && (
        <motion.span
          className={cn(
            "w-1.5 h-1.5 rounded-full",
            variant === "passive" && "bg-teal",
            variant === "active" && "bg-danger",
            variant === "transient" && "bg-warning",
            variant === "pitting" && "bg-accent",
            variant === "crevice" && "bg-success"
          )}
          animate={{ scale: [1, 1.4, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ repeat: Infinity, duration: 2 }}
        />
      )}
      {children}
    </span>
  );
};

export default CorrosionBadge;
