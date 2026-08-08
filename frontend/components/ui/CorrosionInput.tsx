// ============================================================
// CORROSION Design System — CorrosionInput
// Scientific input with floating labels and unit display
// Adapted to use existing design tokens and font stack
// ============================================================

"use client";

import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "../../lib/utils";
import { shakeVariants } from "./animations";
import type { CorrosionInputProps } from "./types";

export const CorrosionInput: React.FC<CorrosionInputProps> = ({
  label,
  type = "text",
  placeholder,
  value,
  onChange,
  error,
  disabled = false,
  icon,
  iconPosition = "left",
  className,
  name,
  required = false,
  unit,
  min,
  max,
  step,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isFilled, setIsFilled] = useState(!!value);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFocus = () => setIsFocused(true);

  const handleBlur = () => {
    setIsFocused(false);
    setIsFilled(!!inputRef.current?.value);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
    setIsFilled(!!e.target.value);
  };

  const isFloating = isFocused || isFilled;

  return (
    <motion.div
      className={cn("relative w-full", className)}
      animate={error ? "shake" : undefined}
      variants={shakeVariants}
    >
      {/* Input Container — uses existing glass-input pattern + input-glow */}
      <div
        className={cn(
          "relative rounded-2xl transition-all duration-300",
          "bg-white/[0.03] backdrop-blur-xl",
          "border",
          // Uses existing input-glow focus pattern from micro-interactions.css
          isFocused
            ? "border-accent/40 shadow-[0_0_25px_rgba(196,155,61,0.3)]"
            : error
            ? "border-danger/40"
            : "border-white/[0.06]",
          disabled && "opacity-50 cursor-not-allowed"
        )}
      >
        {/* Icon */}
        {icon && iconPosition === "left" && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/25 pointer-events-none">
            {icon}
          </div>
        )}

        {/* Floating Label — uses existing font-display */}
        {label && (
          <motion.label
            animate={{
              y: isFloating ? -28 : 0,
              scale: isFloating ? 0.85 : 1,
              color: isFloating
                ? error
                  ? "#C94444"
                  : "#C49B3D"
                : "#979189",
            }}
            transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
            className={cn(
              "absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none origin-left",
              "text-sm font-medium font-body",
              icon && iconPosition === "left" && "left-12"
            )}
          >
            {label}
            {required && (
              <span className="text-danger ml-0.5">*</span>
            )}
          </motion.label>
        )}

        {/* Input — uses existing font-body and font-mono for scientific */}
        <input
          ref={inputRef}
          type={type === "scientific" ? "number" : type}
          name={name}
          value={value}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={disabled}
          placeholder={isFloating ? placeholder : ""}
          min={min}
          max={max}
          step={step}
          className={cn(
            "w-full bg-transparent text-[var(--text-primary)] text-sm font-medium",
            "py-4 px-4 rounded-2xl outline-none",
            "placeholder:text-white/20",
            icon && iconPosition === "left" && "pl-12",
            icon && iconPosition === "right" && "pr-12",
            unit && "pr-16",
            // Uses JetBrains Mono for scientific/numeric input
            type === "scientific" && "font-mono"
          )}
        />

        {/* Unit display — uses existing font-mono */}
        {unit && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-white/25 text-xs font-mono pointer-events-none">
            {unit}
          </div>
        )}

        {/* Right Icon */}
        {icon && iconPosition === "right" && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-white/25 pointer-events-none">
            {icon}
          </div>
        )}

        {/* Focus glow ring — uses accent token */}
        <AnimatePresence>
          {isFocused && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 rounded-2xl pointer-events-none"
              style={{
                boxShadow: "0 0 0 2px rgba(196,155,61,0.18)",
              }}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Error Message — uses existing color-error token */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-2 flex items-center gap-1.5 text-danger text-xs font-medium font-mono"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            {error}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default CorrosionInput;
