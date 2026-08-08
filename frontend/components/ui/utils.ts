// ============================================================
// CORROSION Design System — Utility Functions
// Adapted to use existing lib/utils.ts (clsx + tailwind-merge)
// ============================================================

// Re-export the production-grade cn() from existing codebase
export { cn } from "../../lib/utils";

/**
 * Format number with commas and precision
 */
export function formatNumber(num: number, decimals = 2): string {
  return num.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Format corrosion rate with unit
 */
export function formatCorrosionRate(rate: number): string {
  return `${formatNumber(rate, 3)} mm/y`;
}

/**
 * Format electrochemical potential
 */
export function formatPotential(voltage: number): string {
  return `${voltage >= 0 ? "+" : ""}${formatNumber(voltage, 3)} V`;
}

/**
 * Format bytes to human readable
 */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(decimals)) + " " + sizes[i];
}

/**
 * Format time ago
 */
export function timeAgo(date: Date | string): string {
  const now = new Date();
  const then = new Date(date);
  const seconds = Math.floor((now.getTime() - then.getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/**
 * Generate unique ID
 */
export function generateId(prefix = "crs"): string {
  return `${prefix}-${Math.random().toString(36).substring(2, 9)}-${Date.now().toString(36)}`;
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: unknown[]) => void>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * Get corrosion state color — uses existing design tokens
 */
export function getCorrosionStateColor(state: string): string {
  const colors: Record<string, string> = {
    passive: "#2D8A7B",
    active: "#C94444",
    transient: "#D49B3D",
    pitting: "#B85533",
    crevice: "#4A8C6E",
  };
  return colors[state] || "#979189";
}

/**
 * Get ISO category color — uses existing design tokens
 */
export function getISOCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    C1: "#2D8A7B",
    C2: "#4A8C6E",
    C3: "#D49B3D",
    C4: "#B85533",
    C5: "#C94444",
    CX: "#C49B3D",
  };
  return colors[category] || "#979189";
}

/**
 * Get material family icon name
 */
export function getMaterialFamilyIcon(family: string): string {
  const icons: Record<string, string> = {
    "carbon-steel": "circle",
    "stainless-steel": "globe",
    aluminium: "star",
    "copper-alloy": "hexagon",
    titanium: "triangle",
    zinc: "square",
  };
  return icons[family] || "circle";
}

/**
 * Calculate Arrhenius rate constant
 */
export function arrheniusRate(k0: number, Ea: number, T: number): number {
  const R = 8.314;
  return k0 * Math.exp(-Ea / (R * T));
}

/**
 * Calculate Faraday corrosion rate
 */
export function faradayRate(i: number, M: number, n: number, rho: number): number {
  const F = 96485;
  return ((i * M) / (n * F * rho)) * 31536;
}

/**
 * Nernst equation
 */
export function nernstPotential(E0: number, n: number, Q: number, T = 298): number {
  const R = 8.314;
  const F = 96485;
  return E0 - (R * T) / (n * F) * Math.log(Q);
}

/**
 * Get color classes based on variant — uses existing design token palette
 */
export function getVariantClasses(
  variant: string,
  type: "bg" | "text" | "border" | "shadow"
): string {
  const map: Record<string, Record<string, string>> = {
    cathode: {
      bg: "bg-gradient-to-br from-teal to-teal/80 text-white",
      text: "text-teal",
      border: "border-teal/50",
      shadow: "shadow-teal/30",
    },
    anode: {
      bg: "bg-gradient-to-br from-blue to-blue/80 text-white",
      text: "text-blue",
      border: "border-blue/50",
      shadow: "shadow-blue/30",
    },
    passive: {
      bg: "bg-gradient-to-br from-success to-success/80 text-white",
      text: "text-success",
      border: "border-success/50",
      shadow: "shadow-success/30",
    },
    pitting: {
      bg: "bg-gradient-to-br from-accent to-accent/80 text-white",
      text: "text-accent",
      border: "border-accent/50",
      shadow: "shadow-accent/30",
    },
  };
  return map[variant]?.[type] || map.cathode[type];
}
