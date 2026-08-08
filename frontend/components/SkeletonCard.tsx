import { motion } from "framer-motion";

interface SkeletonCardProps {
  lines?: number;
  height?: string;
}

export default function SkeletonCard({ lines = 3, height = "auto" }: SkeletonCardProps) {
  return (
    <div
      className="glass-illuminated p-5 skeleton-shimmer"
      style={{ height }}
      aria-hidden="true"
    >
      {/* Avatar + Title row */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-lg bg-white/[0.04]" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-white/[0.06] rounded-md w-3/4" />
          <div className="h-3 bg-white/[0.04] rounded-md w-1/2" />
        </div>
      </div>

      {/* Content lines */}
      <div className="space-y-2.5">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className="h-3 bg-white/[0.05] rounded-md"
            style={{ width: `${85 - i * 15}%` }}
          />
        ))}
      </div>

      {/* Bottom bar */}
      <div className="flex justify-between items-center mt-4 pt-4 border-t border-white/[0.04]">
        <div className="h-2.5 bg-white/[0.04] rounded-full w-24" />
        <div className="h-2.5 bg-white/[0.04] rounded-full w-16" />
      </div>
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 p-4 skeleton-shimmer" aria-hidden="true">
      <div className="w-8 h-8 rounded-lg bg-white/[0.04] shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 bg-white/[0.06] rounded-md w-1/3" />
        <div className="h-3 bg-white/[0.04] rounded-md w-2/3" />
      </div>
      <div className="h-3 bg-white/[0.04] rounded-full w-16" />
    </div>
  );
}

export function SkeletonGrid({ count = 6, lines = 3 }: { count?: number; lines?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
        >
          <SkeletonCard lines={lines} />
        </motion.div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="space-y-1 skeleton-shimmer" aria-hidden="true">
      {/* Header */}
      <div className="flex gap-4 p-3 border-b border-white/[0.04]">
        {Array.from({ length: columns }).map((_, i) => (
          <div key={i} className="h-3 bg-white/[0.06] rounded-md flex-1" />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 p-3">
          {Array.from({ length: columns }).map((_, c) => (
            <div
              key={c}
              className="h-3 bg-white/[0.04] rounded-md flex-1"
              style={{ width: `${60 + c * 10}%` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonChart({ height = "200px" }: { height?: string }) {
  return (
    <div
      className="glass-telemetry p-5 skeleton-shimmer"
      style={{ height }}
      aria-hidden="true"
    >
      <div className="flex items-center gap-2 mb-6">
        <div className="w-4 h-4 rounded bg-white/[0.04]" />
        <div className="h-3 bg-white/[0.06] rounded-md w-32" />
      </div>
      {/* Simulated chart bars */}
      <div className="flex items-end gap-2 h-[120px]">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 bg-white/[0.04] rounded-t-md"
            style={{ height: `${30 + Math.random() * 70}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export function SkeletonStatCard() {
  return (
    <div className="glass-illuminated p-5 skeleton-shimmer" aria-hidden="true">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-3 h-3 rounded bg-white/[0.04]" />
        <div className="h-3 bg-white/[0.06] rounded-md w-20" />
      </div>
      <div className="h-8 bg-white/[0.06] rounded-md w-24 mb-2" />
      <div className="h-2.5 bg-white/[0.04] rounded-md w-32" />
    </div>
  );
}
