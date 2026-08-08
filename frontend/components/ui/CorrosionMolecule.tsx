// ============================================================
// CORROSION Design System — CorrosionMolecule
// Animated molecular/electrochemical visualization
// Types: electron-transfer, ion-migration, galvanic-couple, passive-layer
// ============================================================

"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";
import { fadeUpVariants } from "./animations";
import type { CorrosionMoleculeProps } from "./types";

/* ─── Electron Transfer Animation ─── */

function ElectronTransfer({ size, animated }: { size: number; animated: boolean }) {
  const s = size;
  const mid = s / 2;

  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} fill="none">
      {/* Cathode (reduction site) */}
      <circle cx={mid - s * 0.22} cy={mid} r={s * 0.12} fill="rgba(45,138,123,0.15)" stroke="#2D8A7B" strokeWidth={1.5} />
      <text x={mid - s * 0.22} y={mid + 1} textAnchor="middle" dominantBaseline="middle" fill="#2D8A7B" fontSize={s * 0.06} fontFamily="monospace">Fe²⁺</text>

      {/* Anode (oxidation site) */}
      <circle cx={mid + s * 0.22} cy={mid} r={s * 0.12} fill="rgba(201,68,68,0.15)" stroke="#C94444" strokeWidth={1.5} />
      <text x={mid + s * 0.22} y={mid + 1} textAnchor="middle" dominantBaseline="middle" fill="#C94444" fontSize={s * 0.06} fontFamily="monospace">Fe</text>

      {/* Electron path */}
      <path
        d={`M ${mid - s * 0.1} ${mid - s * 0.02} Q ${mid} ${mid - s * 0.15} ${mid + s * 0.1} ${mid - s * 0.02}`}
        stroke="#6B9EFF"
        strokeWidth={1.5}
        strokeDasharray="4 3"
        fill="none"
      />

      {/* Electron particle */}
      {animated && (
        <motion.circle
          r={3}
          fill="#6B9EFF"
          filter="url(#electronGlow)"
          animate={{
            cx: [mid - s * 0.1, mid, mid + s * 0.1],
            cy: [mid - s * 0.02, mid - s * 0.15, mid - s * 0.02],
          }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      {/* Label */}
      <text x={mid} y={mid + s * 0.28} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize={s * 0.05} fontFamily="monospace">
        e⁻ transfer
      </text>

      {/* Glow filter */}
      <defs>
        <filter id="electronGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}

/* ─── Ion Migration Animation ─── */

function IonMigration({ size, animated }: { size: number; animated: boolean }) {
  const s = size;
  const mid = s / 2;

  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} fill="none">
      {/* Electrolyte region */}
      <rect x={s * 0.1} y={s * 0.25} width={s * 0.8} height={s * 0.5} rx={8} fill="rgba(107,158,255,0.05)" stroke="rgba(107,158,255,0.15)" strokeWidth={1} />

      {/* Metal surface (bottom) */}
      <rect x={s * 0.1} y={s * 0.7} width={s * 0.8} height={s * 0.08} rx={2} fill="rgba(196,155,61,0.2)" stroke="#C49B3D" strokeWidth={1} />
      <text x={mid} y={s * 0.85} textAnchor="middle" fill="rgba(255,255,255,0.25)" fontSize={s * 0.045} fontFamily="monospace">Metal surface</text>

      {/* Cl⁻ ions migrating down */}
      {animated ? (
        [0.25, 0.45, 0.65].map((xPct, i) => (
          <motion.circle
            key={i}
            cx={s * xPct}
            r={4}
            fill="#C94444"
            fillOpacity={0.7}
            animate={{ cy: [s * 0.3, s * 0.62] }}
            transition={{ duration: 2, delay: i * 0.6, repeat: Infinity, ease: "easeIn" }}
          />
        ))
      ) : (
        [0.25, 0.45, 0.65].map((xPct, i) => (
          <circle key={i} cx={s * xPct} cy={s * 0.5} r={4} fill="#C94444" fillOpacity={0.5} />
        ))
      )}

      {/* Ion labels */}
      {[0.25, 0.45, 0.65].map((xPct, i) => (
        <text key={i} x={s * xPct} y={s * 0.2} textAnchor="middle" fill="#C94444" fontSize={s * 0.045} fontFamily="monospace" opacity={0.7}>
          Cl⁻
        </text>
      ))}

      {/* Direction arrow */}
      <path d={`M ${mid} ${s * 0.35} L ${mid} ${s * 0.58}`} stroke="rgba(255,255,255,0.2)" strokeWidth={1} markerEnd="url(#arrowDown)" />
      <defs>
        <marker id="arrowDown" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="rgba(255,255,255,0.2)" />
        </marker>
      </defs>

      <text x={mid + s * 0.12} y={s * 0.48} fill="rgba(255,255,255,0.25)" fontSize={s * 0.04} fontFamily="monospace">ion flux</text>
    </svg>
  );
}

/* ─── Galvanic Couple Animation ─── */

function GalvanicCouple({ size, animated }: { size: number; animated: boolean }) {
  const s = size;
  const mid = s / 2;

  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} fill="none">
      {/* Anodic metal (left) */}
      <rect x={s * 0.08} y={s * 0.3} width={s * 0.35} height={s * 0.35} rx={6} fill="rgba(201,68,68,0.12)" stroke="#C94444" strokeWidth={1.5} />
      <text x={s * 0.255} y={s * 0.48} textAnchor="middle" fill="#C94444" fontSize={s * 0.055} fontFamily="monospace" fontWeight="bold">Anode</text>
      <text x={s * 0.255} y={s * 0.56} textAnchor="middle" fill="#C94444" fontSize={s * 0.04} fontFamily="monospace" opacity={0.6}>Zn → Zn²⁺</text>

      {/* Cathodic metal (right) */}
      <rect x={s * 0.57} y={s * 0.3} width={s * 0.35} height={s * 0.35} rx={6} fill="rgba(45,138,123,0.12)" stroke="#2D8A7B" strokeWidth={1.5} />
      <text x={s * 0.745} y={s * 0.48} textAnchor="middle" fill="#2D8A7B" fontSize={s * 0.055} fontFamily="monospace" fontWeight="bold">Cathode</text>
      <text x={s * 0.745} y={s * 0.56} textAnchor="middle" fill="#2D8A7B" fontSize={s * 0.04} fontFamily="monospace" opacity={0.6}>Cu²⁺ → Cu</text>

      {/* Connection wire (top) */}
      <path
        d={`M ${s * 0.255} ${s * 0.3} Q ${mid} ${s * 0.12} ${s * 0.745} ${s * 0.3}`}
        stroke="rgba(255,255,255,0.2)"
        strokeWidth={1.5}
        fill="none"
      />

      {/* Electron flow along wire */}
      {animated && (
        <>
          {[0, 1, 2].map(i => (
            <motion.circle
              key={i}
              r={2.5}
              fill="#6B9EFF"
              animate={{
                cx: [s * 0.255, mid, s * 0.745],
                cy: [s * 0.3, s * 0.12, s * 0.3],
              }}
              transition={{ duration: 2, delay: i * 0.6, repeat: Infinity, ease: "easeInOut" }}
            />
          ))}
        </>
      )}

      {/* e⁻ label */}
      <text x={mid} y={s * 0.17} textAnchor="middle" fill="#6B9EFF" fontSize={s * 0.04} fontFamily="monospace" opacity={0.6}>e⁻ flow</text>

      {/* Electrolyte (bottom) */}
      <text x={mid} y={s * 0.8} textAnchor="middle" fill="rgba(255,255,255,0.25)" fontSize={s * 0.04} fontFamily="monospace">Electrolyte bridge</text>
      <path
        d={`M ${s * 0.255} ${s * 0.65} Q ${mid} ${s * 0.78} ${s * 0.745} ${s * 0.65}`}
        stroke="rgba(107,158,255,0.15)"
        strokeWidth={1}
        strokeDasharray="4 3"
        fill="none"
      />
    </svg>
  );
}

/* ─── Passive Layer Animation ─── */

function PassiveLayer({ size, animated }: { size: number; animated: boolean }) {
  const s = size;
  const mid = s / 2;

  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} fill="none">
      {/* Metal substrate */}
      <rect x={s * 0.1} y={s * 0.6} width={s * 0.8} height={s * 0.3} rx={4} fill="rgba(196,155,61,0.15)" stroke="#C49B3D" strokeWidth={1} />
      <text x={mid} y={s * 0.78} textAnchor="middle" fill="#C49B3D" fontSize={s * 0.05} fontFamily="monospace" opacity={0.6}>Metal (Fe)</text>

      {/* Passive oxide layer */}
      <rect x={s * 0.1} y={s * 0.42} width={s * 0.8} height={s * 0.18} rx={3} fill="rgba(45,138,123,0.12)" stroke="#2D8A7B" strokeWidth={1.5} />

      {/* Oxide layer shimmer */}
      {animated && (
        <motion.rect
          x={s * 0.1}
          y={s * 0.42}
          width={s * 0.8}
          height={s * 0.18}
          rx={3}
          fill="none"
          stroke="#2D8A7B"
          strokeWidth={1}
          animate={{ opacity: [0.3, 0.8, 0.3] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      <text x={mid} y={s * 0.54} textAnchor="middle" fill="#2D8A7B" fontSize={s * 0.045} fontFamily="monospace" fontWeight="bold">Fe₂O₃ Passive Layer</text>

      {/* O₂ molecules above */}
      {[0.25, 0.5, 0.75].map((xPct, i) => (
        <motion.text
          key={i}
          x={s * xPct}
          textAnchor="middle"
          fill="rgba(255,255,255,0.2)"
          fontSize={s * 0.04}
          fontFamily="monospace"
          animate={animated ? { y: [s * 0.2, s * 0.38, s * 0.2] } : undefined}
          transition={animated ? { duration: 3, delay: i * 0.5, repeat: Infinity, ease: "easeInOut" } : undefined}
        >
          O₂
        </motion.text>
      ))}

      {/* Protection label */}
      <text x={mid} y={s * 0.15} textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize={s * 0.04} fontFamily="monospace">
        ✓ Protected
      </text>
    </svg>
  );
}

/* ─── Main Component ─── */

export const CorrosionMolecule: React.FC<CorrosionMoleculeProps> = ({
  type,
  size = 200,
  animated = true,
  className,
}) => {
  const renderVisualization = () => {
    switch (type) {
      case "electron-transfer":
        return <ElectronTransfer size={size} animated={animated} />;
      case "ion-migration":
        return <IonMigration size={size} animated={animated} />;
      case "galvanic-couple":
        return <GalvanicCouple size={size} animated={animated} />;
      case "passive-layer":
        return <PassiveLayer size={size} animated={animated} />;
      default:
        return <ElectronTransfer size={size} animated={animated} />;
    }
  };

  const labels: Record<string, string> = {
    "electron-transfer": "Electron Transfer",
    "ion-migration": "Ion Migration",
    "galvanic-couple": "Galvanic Couple",
    "passive-layer": "Passive Layer Formation",
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={fadeUpVariants}
      className={cn(
        "flex flex-col items-center gap-3",
        className
      )}
    >
      <div
        className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-4 flex items-center justify-center"
        style={{ width: size + 32, height: size + 32 }}
      >
        {renderVisualization()}
      </div>
      <span className="text-[11px] font-mono text-white/35 uppercase tracking-wider">
        {labels[type]}
      </span>
    </motion.div>
  );
};

export default CorrosionMolecule;
