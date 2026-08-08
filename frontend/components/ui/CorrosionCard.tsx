// ============================================================
// CORROSION Design System — CorrosionCard
// Glassmorphism card with electrochemical state visualization
// Adapted to use existing glass CSS classes from globals.css
// ============================================================

"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";
import { cardHoverTransition, scaleVariants } from "./animations";
import type { CorrosionCardProps } from "./types";

const paddingClasses: Record<string, string> = {
  none: "p-0",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
};

// Variant glow effects using existing design token colors
const variantGlows: Record<string, string> = {
  steel: "",
  oxidized:
    "hover:shadow-[0_20px_40px_rgba(0,0,0,0.4),0_0_60px_rgba(184,85,51,0.15)]",
  protected:
    "hover:shadow-[0_20px_40px_rgba(0,0,0,0.4),0_0_60px_rgba(196,155,61,0.15)]",
  pitting:
    "hover:shadow-[0_20px_40px_rgba(0,0,0,0.4),0_0_60px_rgba(45,138,123,0.15)]",
  neutral: "",
};

// Variant accent colors for the corner gradient
const variantAccents: Record<string, string> = {
  steel: "rgba(107, 158, 255, 0.15)",
  oxidized: "rgba(184, 85, 51, 0.15)",
  protected: "rgba(196, 155, 61, 0.15)",
  pitting: "rgba(45, 138, 123, 0.15)",
  neutral: "rgba(107, 158, 255, 0.08)",
};

export const CorrosionCard: React.FC<CorrosionCardProps> = ({
  variant = "steel",
  padding = "md",
  hover = true,
  glow = false,
  children,
  onClick,
  className,
  header,
  footer,
}) => {
  const isClickable = !!onClick;

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={scaleVariants}
      whileHover={
        hover
          ? {
              y: -6,
              boxShadow: glow
                ? variantGlows[variant]
                : "0 20px 40px rgba(0,0,0,0.3)",
              borderColor: "rgba(255,255,255,0.12)",
            }
          : undefined
      }
      transition={cardHoverTransition}
      onClick={onClick}
      className={cn(
        // Uses existing glass-xl pattern from globals.css
        "relative overflow-hidden rounded-3xl transition-colors duration-300",
        "bg-[var(--glass-bg-dark)] backdrop-blur-[var(--glass-blur-xl)]",
        "border border-[var(--glass-border-illuminated)]",
        paddingClasses[padding],
        isClickable && "cursor-pointer",
        // Integrates with existing glass-illuminated micro-interaction
        "glass-illuminated",
        className
      )}
    >
      {/* Top highlight line — matches glass-xl pattern */}
      <div
        className="absolute top-0 left-0 right-0 h-[1px]"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent)",
        }}
      />

      {/* Corner accent — uses variant-specific color */}
      <div
        className="absolute top-0 right-0 w-16 h-16 opacity-20 pointer-events-none"
        style={{
          background: `radial-gradient(circle at top right, ${variantAccents[variant]}, transparent 70%)`,
        }}
      />

      {/* Glow effect */}
      {glow && (
        <motion.div
          className="absolute inset-0 opacity-0 pointer-events-none"
          whileHover={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          style={{
            background: `radial-gradient(ellipse at center, ${variantAccents[variant]} 0%, transparent 70%)`,
          }}
        />
      )}

      {/* Header */}
      {header && (
        <div className="relative z-10 mb-4 pb-4 border-b border-white/[0.04]">
          {header}
        </div>
      )}

      {/* Content */}
      <div className="relative z-10">{children}</div>

      {/* Footer */}
      {footer && (
        <div className="relative z-10 mt-4 pt-4 border-t border-white/[0.04]">
          {footer}
        </div>
      )}
    </motion.div>
  );
};

export default CorrosionCard;
