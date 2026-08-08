// ============================================================
// CORROSION Design System — Animation Configurations
// Cinematic electrochemical motion system
// Adapted to complement existing micro-interactions.css
// ============================================================

import { type Variants, type Transition } from "framer-motion";

// --- Easing Functions ---
// These mirror the CSS custom properties in globals.css:
//   --ease-out: cubic-bezier(0.16, 1, 0.3, 1)
//   --ease-in-out: cubic-bezier(0.76, 0, 0.24, 1)
//   --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)
//   --ease-smooth: cubic-bezier(0.22, 1, 0.36, 1)
//   --ease-bounce: cubic-bezier(0.68, -0.55, 0.27, 1.55)

export const easings = {
  spring: { type: "spring" as const, stiffness: 300, damping: 24 },
  springBouncy: { type: "spring" as const, stiffness: 400, damping: 17 },
  springGentle: { type: "spring" as const, stiffness: 200, damping: 25 },
  easeOut: { ease: [0.16, 1, 0.3, 1] as const, duration: 0.3 },
  easeInOut: { ease: [0.4, 0, 0.2, 1] as const, duration: 0.3 },
  easeBounce: { ease: [0.68, -0.55, 0.265, 1.55] as const, duration: 0.4 },
  easeSmooth: { ease: [0.25, 0.1, 0.25, 1] as const, duration: 0.5 },
  easeCinematic: { ease: [0.16, 1, 0.3, 1] as const, duration: 0.8 },
  easeElectrochemical: { ease: [0.22, 1, 0.36, 1] as const, duration: 0.6 },
};

// --- Duration Tokens ---
// Mirror CSS: --motion-fast: 150ms, --motion-mid: 250ms, --motion-slow: 400ms

export const durations = {
  instant: 0,
  fast: 0.15,
  normal: 0.3,
  slow: 0.5,
  slower: 0.7,
  slowest: 1,
  cinematic: 1.2,
};

// --- Fade Variants ---

export const fadeVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: durations.normal, ease: easings.easeOut.ease },
  },
  exit: {
    opacity: 0,
    transition: { duration: durations.fast },
  },
};

// --- Cinematic Fade Up ---

export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { ...easings.easeCinematic },
  },
  exit: {
    opacity: 0,
    y: -20,
    transition: { duration: durations.fast },
  },
};

// --- Blur In ---

export const blurInVariants: Variants = {
  hidden: { opacity: 0, filter: "blur(10px)" },
  visible: {
    opacity: 1,
    filter: "blur(0px)",
    transition: { duration: durations.slower, ease: easings.easeCinematic.ease },
  },
  exit: {
    opacity: 0,
    filter: "blur(5px)",
    transition: { duration: durations.fast },
  },
};

// --- Clip Reveal ---

export const clipRevealVariants: Variants = {
  hidden: { clipPath: "inset(0 100% 0 0)" },
  visible: {
    clipPath: "inset(0 0% 0 0)",
    transition: { duration: durations.cinematic, ease: easings.easeCinematic.ease },
  },
  exit: {
    clipPath: "inset(0 0 0 100%)",
    transition: { duration: durations.normal },
  },
};

// --- Scale Variants ---

export const scaleVariants: Variants = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { ...easings.spring },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    transition: { duration: durations.fast },
  },
};

// --- Stagger Container ---

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
  exit: {
    opacity: 0,
    transition: { staggerChildren: 0.03, staggerDirection: -1 },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { ...easings.springGentle },
  },
  exit: {
    opacity: 0,
    y: -10,
    transition: { duration: durations.fast },
  },
};

// --- Modal Variants ---

export const modalOverlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: durations.normal } },
  exit: { opacity: 0, transition: { duration: durations.fast } },
};

export const modalContentVariants: Variants = {
  hidden: { opacity: 0, scale: 0.9, y: 30 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { ...easings.springBouncy },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 20,
    transition: { duration: durations.fast },
  },
};

// --- Toast Variants ---

export const toastVariants: Variants = {
  hidden: { opacity: 0, x: 100, scale: 0.9 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { ...easings.springBouncy },
  },
  exit: {
    opacity: 0,
    x: 100,
    scale: 0.9,
    transition: { duration: durations.normal, ease: easings.easeInOut.ease },
  },
};

// --- Dropdown Variants ---

export const dropdownVariants: Variants = {
  hidden: { opacity: 0, y: -8, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { ...easings.springGentle },
  },
  exit: {
    opacity: 0,
    y: -8,
    scale: 0.95,
    transition: { duration: durations.fast },
  },
};

// --- Card Hover ---

export const cardHoverTransition: Transition = {
  type: "spring",
  stiffness: 400,
  damping: 25,
};

// --- Button Press ---
// Mirrors .btn-press CSS class in micro-interactions.css

export const buttonTap = { scale: 0.97 };

export const buttonHover = {
  scale: 1.02,
  transition: { duration: durations.fast },
};

// --- Ripple Effect Config ---

export const rippleConfig = {
  duration: 0.6,
  ease: "easeOut" as const,
};

// --- Skeleton Shimmer ---

export const shimmerVariants: Variants = {
  animate: {
    x: ["-100%", "100%"],
    transition: {
      repeat: Infinity,
      duration: 1.5,
      ease: "linear",
    },
  },
};

// --- Page Transitions ---

export const pageTransition: Variants = {
  hidden: { opacity: 0, y: 30, filter: "blur(5px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: durations.cinematic,
      ease: easings.easeCinematic.ease,
      staggerChildren: 0.08,
    },
  },
  exit: {
    opacity: 0,
    y: -10,
    transition: { duration: durations.fast },
  },
};

// --- Scroll Reveal ---

export const scrollReveal: Variants = {
  hidden: { opacity: 0, y: 40, filter: "blur(3px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: durations.slower,
      ease: easings.easeCinematic.ease,
    },
  },
};

// --- Shake Animation (for errors) ---

export const shakeVariants: Variants = {
  shake: {
    x: [0, -4, 4, -4, 4, 0],
    transition: { duration: durations.normal },
  },
};

// --- Pulse Animation ---

export const pulseVariants: Variants = {
  pulse: {
    scale: [1, 1.05, 1],
    opacity: [0.7, 1, 0.7],
    transition: { repeat: Infinity, duration: 2 },
  },
};

// --- Floating Animation ---

export const floatVariants: Variants = {
  float: {
    y: [0, -10, 0],
    transition: { repeat: Infinity, duration: 3, ease: "easeInOut" },
  },
};

// --- Loading Spinner ---

export const spinnerVariants: Variants = {
  spin: {
    rotate: 360,
    transition: { repeat: Infinity, duration: 1, ease: "linear" },
  },
};

// --- Progress Bar Fill ---

export const progressVariants: Variants = {
  fill: (width: number) => ({
    width: `${width}%`,
    transition: { duration: durations.slower, ease: easings.easeSmooth.ease },
  }),
};

// --- Sidebar Collapse ---

export const sidebarVariants: Variants = {
  expanded: { width: 280, transition: { ...easings.springGentle } },
  collapsed: { width: 72, transition: { ...easings.springGentle } },
};

// --- Accordion ---

export const accordionVariants: Variants = {
  collapsed: { height: 0, opacity: 0, transition: { duration: durations.normal } },
  expanded: {
    height: "auto",
    opacity: 1,
    transition: { duration: durations.normal, ease: easings.easeOut.ease },
  },
};

// --- Tooltip ---

export const tooltipVariants: Variants = {
  hidden: { opacity: 0, y: 4, scale: 0.9 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { ...easings.springGentle },
  },
  exit: {
    opacity: 0,
    y: 4,
    scale: 0.9,
    transition: { duration: durations.fast },
  },
};

// --- SVG Path Draw ---

export const pathDrawVariants: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: {
    pathLength: 1,
    opacity: 1,
    transition: { duration: 1.5, ease: "easeInOut" },
  },
};

// --- Background Orbs ---

export const orbVariants: Variants = {
  animate: {
    x: [0, 30, -20, 0],
    y: [0, -30, 20, 0],
    scale: [1, 1.1, 0.9, 1],
    transition: { repeat: Infinity, duration: 20, ease: "easeInOut" },
  },
};

// --- Table Row ---

export const tableRowVariants: Variants = {
  hidden: { opacity: 0, x: -10 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.03, duration: durations.normal },
  }),
  exit: { opacity: 0, x: 10, transition: { duration: durations.fast } },
};

// --- Number Counter ---

export const numberCounter = {
  duration: 2,
  ease: "easeOut",
};

// --- Corrosion Spread (custom) ---

export const corrosionSpread: Variants = {
  hidden: { scale: 0, opacity: 0 },
  visible: {
    scale: [0, 1.5, 1],
    opacity: [0, 0.6, 0],
    transition: { duration: 0.8, ease: "easeOut" },
  },
};

// --- Electron Transfer Animation ---

export const electronTransfer: Variants = {
  animate: {
    x: [0, 20, 0],
    opacity: [0.5, 1, 0.5],
    transition: { repeat: Infinity, duration: 1.5, ease: "easeInOut" },
  },
};

// --- Utility: Reduced Motion Check ---

export function getReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// --- Utility: Scroll Progress ---

export function getScrollProgress(): number {
  if (typeof window === "undefined") return 0;
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  return docHeight > 0 ? scrollTop / docHeight : 0;
}
