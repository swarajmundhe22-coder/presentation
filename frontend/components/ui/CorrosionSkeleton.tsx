// ============================================================
// CORROSION Design System — CorrosionSkeleton
// Loading skeleton with shimmer animation
// ============================================================

"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";
import { shimmerVariants } from "./animations";
import type { CorrosionSkeletonProps } from "./types";

const variantStyles: Record<string, string> = {
  text: "rounded-md",
  circular: "rounded-full",
  rectangular: "rounded-lg",
  rounded: "rounded-2xl",
  equation: "rounded-lg",
};

export const CorrosionSkeleton: React.FC<CorrosionSkeletonProps> = ({
  variant = "text",
  width,
  height,
  count = 1,
  className,
}) => {
  const items = Array.from({ length: count });

  return (
    <>
      {items.map((_, i) => (
        <div
          key={i}
          className={cn(
            "relative overflow-hidden bg-white/[0.04] border border-white/[0.04]",
            variantStyles[variant],
            className
          )}
          style={{
            width: width ?? (variant === "circular" ? 40 : "100%"),
            height: height ?? (variant === "circular" ? 40 : variant === "text" ? 16 : 120),
          }}
          aria-hidden="true"
        >
          {/* Shimmer overlay */}
          <motion.div
            className="absolute inset-0 -translate-x-full"
            variants={shimmerVariants}
            animate="animate"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(255,255,255,0.04), transparent)",
            }}
          />

          {/* Equation skeleton decoration */}
          {variant === "equation" && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 p-2">
              <div className="h-2 w-12 rounded bg-white/[0.06]" />
              <div className="h-2 w-6 rounded bg-white/[0.08]" />
              <div className="h-2 w-16 rounded bg-white/[0.06]" />
              <div className="h-2 w-4 rounded bg-white/[0.08]" />
              <div className="h-2 w-10 rounded bg-white/[0.06]" />
            </div>
          )}
        </div>
      ))}
    </>
  );
};

/** Composite skeleton for a card layout */
export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="glass-illuminated p-5" aria-hidden="true">
      <div className="flex items-center gap-3 mb-4">
        <CorrosionSkeleton variant="rounded" width={32} height={32} />
        <div className="flex-1 space-y-2">
          <CorrosionSkeleton variant="text" height={16} />
          <CorrosionSkeleton variant="text" height={12} width="60%" />
        </div>
      </div>
      <CorrosionSkeleton variant="text" count={lines} />
      <div className="mt-4 pt-4 border-t border-white/[0.04] flex justify-between">
        <CorrosionSkeleton variant="text" width={96} height={10} />
        <CorrosionSkeleton variant="text" width={64} height={10} />
      </div>
    </div>
  );
}

/** Composite skeleton for a stat card */
export function SkeletonStatCard() {
  return (
    <div className="glass-illuminated p-5" aria-hidden="true">
      <CorrosionSkeleton variant="text" width={80} height={12} />
      <div className="mt-3">
        <CorrosionSkeleton variant="text" width={96} height={32} />
      </div>
      <div className="mt-2">
        <CorrosionSkeleton variant="text" width={128} height={10} />
      </div>
    </div>
  );
}

/** Composite skeleton for a grid of cards */
export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export default CorrosionSkeleton;
