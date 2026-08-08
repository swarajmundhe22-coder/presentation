// ============================================================
// CORROSION Design System — CorrosionButton
// Electrochemical reaction button with ripple effects
// Adapted to use existing design token palette
// ============================================================

"use client";

import React, { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "../../lib/utils";
import { buttonTap, buttonHover, rippleConfig } from "./animations";
import type { CorrosionButtonProps } from "./types";

// --- Ripple Effect ---

interface Ripple {
  id: number;
  x: number;
  y: number;
  color: string;
}

const RippleEffect: React.FC<{ ripples: Ripple[] }> = ({ ripples }) => (
  <AnimatePresence>
    {ripples.map((ripple) => (
      <motion.span
        key={ripple.id}
        initial={{ scale: 0, opacity: 0.5 }}
        animate={{ scale: 4, opacity: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: rippleConfig.duration, ease: rippleConfig.ease }}
        style={{
          position: "absolute",
          left: ripple.x,
          top: ripple.y,
          width: 20,
          height: 20,
          marginLeft: -10,
          marginTop: -10,
          borderRadius: "50%",
          backgroundColor: ripple.color,
          pointerEvents: "none",
        }}
      />
    ))}
  </AnimatePresence>
);

// --- Size Configurations ---

const sizeClasses: Record<string, string> = {
  sm: "px-4 py-2 text-[11px] rounded-xl",
  md: "px-6 py-2.5 text-[13px] rounded-2xl",
  lg: "px-8 py-3.5 text-sm rounded-2xl",
  xl: "px-10 py-4 text-base rounded-3xl",
};

// --- Variant Configurations (using existing design tokens) ---
// Maps to: --accent (#C49B3D), --support (#B85533), --teal (#2D8A7B),
//          --color-success (#4A8C6E), --color-error (#C94444)

const variantConfig: Record<
  string,
  { bg: string; text: string; border: string; glow: string; ripple: string }
> = {
  cathode: {
    bg: "bg-gradient-to-br from-teal to-teal/80",
    text: "text-white",
    border: "border-teal/30",
    glow: "shadow-lg shadow-teal/30 hover:shadow-xl hover:shadow-teal/50",
    ripple: "rgba(45, 138, 123, 0.4)",
  },
  anode: {
    bg: "bg-gradient-to-br from-blue to-blue/80",
    text: "text-white",
    border: "border-blue/30",
    glow: "shadow-lg shadow-blue/30 hover:shadow-xl hover:shadow-blue/50",
    ripple: "rgba(184, 85, 51, 0.4)",
  },
  passive: {
    bg: "bg-gradient-to-br from-success to-success/80",
    text: "text-white",
    border: "border-success/30",
    glow: "shadow-lg shadow-success/30 hover:shadow-xl hover:shadow-success/50",
    ripple: "rgba(74, 140, 110, 0.4)",
  },
  pitting: {
    bg: "bg-gradient-to-br from-accent to-accent/80",
    text: "text-white",
    border: "border-accent/30",
    glow: "shadow-lg shadow-accent/30 hover:shadow-xl hover:shadow-accent/50",
    ripple: "rgba(196, 155, 61, 0.4)",
  },
  neutral: {
    bg: "bg-white/[0.06] backdrop-blur-xl",
    text: "text-white/70",
    border: "border-white/[0.08]",
    glow: "hover:bg-white/[0.1] hover:border-white/[0.15]",
    ripple: "rgba(255, 255, 255, 0.2)",
  },
};

// --- Loading Spinner ---

const LoadingSpinner: React.FC<{ size: string }> = ({ size }) => {
  const spinnerSize = size === "sm" ? 14 : size === "md" ? 16 : size === "lg" ? 20 : 24;
  return (
    <motion.svg
      width={spinnerSize}
      height={spinnerSize}
      viewBox="0 0 24 24"
      animate={{ rotate: 360 }}
      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="31.42"
        strokeDashoffset="10"
      />
    </motion.svg>
  );
};

// --- Main Component ---

export const CorrosionButton: React.FC<CorrosionButtonProps> = ({
  variant = "cathode",
  size = "md",
  loading = false,
  disabled = false,
  icon,
  iconPosition = "left",
  onClick,
  children,
  className,
  type = "button",
  glow = true,
}) => {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const rippleId = useRef(0);
  const config = variantConfig[variant];

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled || loading) return;

      const rect = buttonRef.current?.getBoundingClientRect();
      if (rect) {
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const newRipple: Ripple = { id: rippleId.current++, x, y, color: config.ripple };
        setRipples((prev) => [...prev, newRipple]);

        setTimeout(() => {
          setRipples((prev) => prev.filter((r) => r.id !== newRipple.id));
        }, 600);
      }

      onClick?.();
    },
    [disabled, loading, onClick, config.ripple]
  );

  const isDisabled = disabled || loading;

  return (
    <motion.button
      ref={buttonRef}
      type={type}
      onClick={handleClick}
      disabled={isDisabled}
      whileHover={isDisabled ? undefined : buttonHover}
      whileTap={isDisabled ? undefined : buttonTap}
      className={cn(
        // Base styles — matches tactical-btn pattern from globals.css
        "relative overflow-hidden font-semibold transition-all duration-200",
        "inline-flex items-center justify-center gap-2",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        "font-display tracking-wider uppercase",
        sizeClasses[size],
        config.bg,
        config.text,
        glow && config.glow,
        "border",
        config.border,
        isDisabled && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      <RippleEffect ripples={ripples} />

      {loading && <LoadingSpinner size={size} />}

      {!loading && icon && iconPosition === "left" && (
        <motion.span initial={false} animate={{ x: 0 }} whileHover={{ x: -2 }}>
          {icon}
        </motion.span>
      )}

      <span className={cn(loading && "opacity-0")}>{children}</span>

      {!loading && icon && iconPosition === "right" && (
        <motion.span initial={false} animate={{ x: 0 }} whileHover={{ x: 2 }}>
          {icon}
        </motion.span>
      )}
    </motion.button>
  );
};

export default CorrosionButton;
