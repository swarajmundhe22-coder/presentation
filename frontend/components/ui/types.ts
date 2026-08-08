// ============================================================
// CORROSION Design System — Adapted Type Definitions
// Predictive Corrosion Modeling Platform
// ============================================================
// Adapted to use existing design tokens from globals.css
// and domain types from types/domain.ts
// ============================================================

import type { ClassValue } from "clsx";
export type { ClassValue };

// --- Base Component Props ---

export type Variant = "cathode" | "anode" | "passive" | "pitting" | "neutral";
export type Size = "sm" | "md" | "lg" | "xl";
export type CorrosionState = "passive" | "active" | "transient" | "pitting" | "crevice";

// --- CorrosionButton ---

export interface CorrosionButtonProps {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
  type?: "button" | "submit" | "reset";
  glow?: boolean;
}

// --- CorrosionCard ---

export interface CorrosionCardProps {
  variant?: "steel" | "oxidized" | "protected" | "pitting" | "neutral";
  padding?: "none" | "sm" | "md" | "lg";
  hover?: boolean;
  glow?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  header?: React.ReactNode;
  footer?: React.ReactNode;
}

// --- CorrosionInput ---

export interface CorrosionInputProps {
  label?: string;
  type?: "text" | "email" | "password" | "number" | "search" | "scientific";
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  className?: string;
  name?: string;
  required?: boolean;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
}

// --- CorrosionModal ---

export interface CorrosionModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  closeOnOverlayClick?: boolean;
}

// --- CorrosionTable ---

export interface ColumnDef<T> {
  key: string;
  header: string;
  width?: string | number;
  sortable?: boolean;
  render?: (row: T) => React.ReactNode;
  align?: "left" | "center" | "right";
}

export interface CorrosionTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  loading?: boolean;
  sortable?: boolean;
  pagination?: boolean;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  emptyState?: React.ReactNode;
  className?: string;
  keyExtractor?: (row: T) => string;
  rowState?: (row: T) => CorrosionState;
}

// --- CorrosionBadge ---

export interface CorrosionBadgeProps {
  variant?: "passive" | "active" | "transient" | "pitting" | "crevice" | "custom";
  size?: "sm" | "md" | "lg";
  pulse?: boolean;
  children: React.ReactNode;
  className?: string;
  customColor?: string;
}

// --- CorrosionSkeleton ---

export interface CorrosionSkeletonProps {
  variant?: "text" | "circular" | "rectangular" | "rounded" | "equation";
  width?: string | number;
  height?: string | number;
  count?: number;
  className?: string;
}

// --- CorrosionToast ---

export type ToastType = "passivation" | "depassivation" | "failure" | "info";

export interface CorrosionToastProps {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  onClose?: (id: string) => void;
}

// --- CorrosionSidebar ---

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  href?: string;
  children?: NavItem[];
  badge?: string | number;
  section?: string;
}

export interface CorrosionSidebarProps {
  items: NavItem[];
  collapsed?: boolean;
  onToggle?: () => void;
  activeId?: string | null;
  onNavigate?: (item: NavItem) => void;
  onLogout?: () => void;
  user?: UserProfile;
  className?: string;
  projectName?: string;
}

export interface UserProfile {
  name: string;
  email: string;
  avatar?: string;
  role: string;
  organization?: string;
}

// --- CorrosionChart ---

export interface ChartDataPoint {
  label: string;
  value: number;
  uncertainty?: number;
  color?: string;
}

export interface CorrosionChartProps {
  type: "degradation" | "tafel" | "polarization" | "risk-heatmap" | "bar" | "line" | "pie";
  data: ChartDataPoint[];
  labels?: string[];
  height?: number;
  animated?: boolean;
  interactive?: boolean;
  className?: string;
  title?: string;
  subtitle?: string;
  threshold?: number;
  uncertainty?: boolean;
}

// --- CorrosionTimeline ---

export interface TimelineMilestone {
  year: number;
  label: string;
  state: CorrosionState;
  value: number;
  description?: string;
}

export interface CorrosionTimelineProps {
  milestones: TimelineMilestone[];
  currentYear: number;
  onScrub?: (year: number) => void;
  className?: string;
}

// --- CorrosionMolecule ---

export interface CorrosionMoleculeProps {
  type: "electron-transfer" | "ion-migration" | "galvanic-couple" | "passive-layer";
  size?: number;
  animated?: boolean;
  className?: string;
}

// --- Animation ---

export interface AnimationConfig {
  duration?: number;
  delay?: number;
  ease?: string;
  type?: "fade" | "slideUp" | "slideDown" | "slideLeft" | "slideRight" | "scale" | "rotate" | "blur" | "clipReveal";
}

export interface StaggerConfig {
  staggerChildren?: number;
  delayChildren?: number;
}

// --- Layout ---

export interface CorrosionLayoutProps {
  sidebar: React.ReactNode;
  header: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

// --- Corrosion Domain Specific ---

export interface CorrosionMetric {
  label: string;
  value: number | string;
  unit: string;
  change: number;
  changeType: "increase" | "decrease";
  equation?: string;
  state: CorrosionState;
}

// --- Theme ---

export interface ThemeConfig {
  mode: "light" | "dark" | "system";
  primaryColor: string;
  borderRadius: "sm" | "md" | "lg" | "xl";
  fontScale: "sm" | "base" | "lg";
  reducedMotion: boolean;
  cinematicMode: boolean;
}
