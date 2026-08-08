// ============================================================
// CORROSION Design System — CorrosionTimeline
// Interactive degradation timeline with scrubber and milestones
// ============================================================

import React, { useState, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";
import type { CorrosionTimelineProps, CorrosionState } from "./types";

/* ─── State Colors ─── */

const stateColors: Record<CorrosionState, { dot: string; line: string; bg: string; text: string }> = {
  passive: { dot: "bg-emerald-400", line: "from-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20", text: "text-emerald-400" },
  active: { dot: "bg-red-400", line: "to-red-400", bg: "bg-red-500/10 border-red-500/20", text: "text-red-400" },
  transient: { dot: "bg-amber-400", line: "via-amber-400", bg: "bg-amber-500/10 border-amber-500/20", text: "text-amber-400" },
  pitting: { dot: "bg-purple-400", line: "via-purple-400", bg: "bg-purple-500/10 border-purple-500/20", text: "text-purple-400" },
  crevice: { dot: "bg-cyan-400", line: "via-cyan-400", bg: "bg-cyan-500/10 border-cyan-500/20", text: "text-cyan-400" },
};

/* ─── Timeline Scrubber ─── */

function TimelineScrubber({
  milestones,
  currentYear,
  onScrub,
}: {
  milestones: CorrosionTimelineProps["milestones"];
  currentYear: number;
  onScrub?: (year: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const minYear = milestones[0]?.year ?? 0;
  const maxYear = milestones[milestones.length - 1]?.year ?? 50;
  const range = maxYear - minYear || 1;

  const yearToPercent = (year: number) => ((year - minYear) / range) * 100;
  const percentToYear = (pct: number) => Math.round(minYear + (pct / 100) * range);

  const handleInteraction = useCallback(
    (clientX: number) => {
      if (!trackRef.current || !onScrub) return;
      const rect = trackRef.current.getBoundingClientRect();
      const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      onScrub(percentToYear(pct));
    },
    [onScrub, minYear, range]
  );

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    handleInteraction(e.clientX);

    const handleMouseMove = (e: MouseEvent) => handleInteraction(e.clientX);
    const handleMouseUp = () => {
      setIsDragging(false);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    handleInteraction(e.touches[0].clientX);

    const handleTouchMove = (e: TouchEvent) => handleInteraction(e.touches[0].clientX);
    const handleTouchEnd = () => {
      setIsDragging(false);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };

    window.addEventListener("touchmove", handleTouchMove);
    window.addEventListener("touchend", handleTouchEnd);
  };

  const currentPct = yearToPercent(currentYear);

  return (
    <div className="relative pt-2 pb-4">
      {/* Track */}
      <div
        ref={trackRef}
        className="relative h-2 rounded-full bg-white/[0.06] cursor-pointer select-none"
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
      >
        {/* Filled portion */}
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-red-400"
          initial={false}
          animate={{ width: `${currentPct}%` }}
          transition={{ duration: 0.15, ease: "easeOut" }}
        />

        {/* Thumb */}
        <motion.div
          className={cn(
            "absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-2 border-white shadow-lg z-10",
            isDragging ? "scale-125" : "scale-100"
          )}
          style={{
            left: `${currentPct}%`,
            background: currentPct < 33 ? "#34d399" : currentPct < 66 ? "#fbbf24" : "#f87171",
          }}
          initial={false}
          animate={{ left: `${currentPct}%` }}
          transition={{ duration: 0.15, ease: "easeOut" }}
        />
      </div>

      {/* Year labels */}
      <div className="flex justify-between mt-2">
        {milestones.map((m) => (
          <button
            key={m.year}
            type="button"
            onClick={() => onScrub?.(m.year)}
            className={cn(
              "text-[10px] font-mono transition-colors cursor-pointer",
              m.year === currentYear ? "text-white font-bold" : "text-white/30 hover:text-white/60"
            )}
          >
            {m.year}yr
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── Main Component ─── */

export const CorrosionTimeline: React.FC<CorrosionTimelineProps> = ({
  milestones,
  currentYear,
  onScrub,
  className,
}) => {
  const [internalYear, setInternalYear] = useState(currentYear);
  const activeYear = onScrub ? currentYear : internalYear;
  const handleScrub = (year: number) => {
    if (onScrub) onScrub(year);
    else setInternalYear(year);
  };

  const activeMilestone = milestones.find((m) => m.year === activeYear) || milestones[0];

  return (
    <div className={cn("w-full", className)}>
      {/* Scrubber */}
      <TimelineScrubber milestones={milestones} currentYear={activeYear} onScrub={handleScrub} />

      {/* Active milestone detail */}
      {activeMilestone && (
        <motion.div
          key={activeMilestone.year}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className={cn(
            "mt-4 p-4 rounded-xl border",
            stateColors[activeMilestone.state].bg
          )}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className={cn("w-2.5 h-2.5 rounded-full", stateColors[activeMilestone.state].dot)} />
              <span className="text-sm font-bold text-white">{activeMilestone.label}</span>
            </div>
            <span className={cn("text-xs font-mono font-bold uppercase tracking-wider", stateColors[activeMilestone.state].text)}>
              {activeMilestone.state}
            </span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-black text-white">{activeMilestone.value.toFixed(3)}</span>
            <span className="text-xs text-white/40 font-mono">mm/yr corrosion rate</span>
          </div>
          {activeMilestone.description && (
            <p className="mt-2 text-xs text-white/50 leading-relaxed">{activeMilestone.description}</p>
          )}
        </motion.div>
      )}

      {/* Milestone dots row */}
      <div className="flex items-center justify-between mt-3 px-1">
        {milestones.map((m, i) => {
          const colors = stateColors[m.state];
          const isActive = m.year === activeYear;
          return (
            <div key={m.year} className="flex flex-col items-center gap-1 relative">
              {/* Connector line */}
              {i < milestones.length - 1 && (
                <div className="absolute top-1.5 left-full w-full h-[2px] bg-white/[0.08]" />
              )}
              <motion.button
                type="button"
                onClick={() => handleScrub(m.year)}
                whileHover={{ scale: 1.3 }}
                whileTap={{ scale: 0.9 }}
                className={cn(
                  "w-3 h-3 rounded-full border-2 transition-all z-10 cursor-pointer",
                  isActive ? `${colors.dot} border-white shadow-lg` : `${colors.dot} border-transparent opacity-50 hover:opacity-100`
                )}
              />
              <span className={cn(
                "text-[9px] font-mono transition-colors",
                isActive ? "text-white font-bold" : "text-white/25"
              )}>
                {m.year}yr
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CorrosionTimeline;
