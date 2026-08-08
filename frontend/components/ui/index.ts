// ============================================================
// CORROSION Design System — Barrel Export
// Import all components from '@/components/ui'
// ============================================================

// Components
export { CorrosionButton } from "./CorrosionButton";
export { CorrosionCard } from "./CorrosionCard";
export { CorrosionInput } from "./CorrosionInput";
export { CorrosionModal } from "./CorrosionModal";
export { CorrosionTable } from "./CorrosionTable";
export { CorrosionBadge } from "./CorrosionBadge";
export { CorrosionSkeleton, SkeletonCard, SkeletonStatCard, SkeletonGrid } from "./CorrosionSkeleton";
export { CorrosionToast } from "./CorrosionToast";
export { CorrosionTimeline } from "./CorrosionTimeline";
export { CorrosionChart } from "./CorrosionChart";
export { CorrosionMolecule } from "./CorrosionMolecule";
export { CorrosionSidebar } from "./CorrosionSidebar";
export { CorrosionLayout, CorrosionHeader } from "./CorrosionLayout";

// Types
export type {
  CorrosionButtonProps,
  CorrosionCardProps,
  CorrosionInputProps,
  CorrosionModalProps,
  CorrosionTableProps,
  CorrosionBadgeProps,
  CorrosionSkeletonProps,
  CorrosionToastProps,
  CorrosionTimelineProps,
  CorrosionSidebarProps,
  CorrosionChartProps,
  CorrosionMoleculeProps,
  CorrosionLayoutProps,
  CorrosionMetric,
  ColumnDef,
  NavItem,
  UserProfile,
  ChartDataPoint,
  TimelineMilestone,
  AnimationConfig,
  StaggerConfig,
  ThemeConfig,
  Variant,
  Size,
  CorrosionState,
  ToastType,
} from "./types";

// Animation Variants
export {
  easings,
  durations,
  fadeVariants,
  fadeUpVariants,
  blurInVariants,
  clipRevealVariants,
  scaleVariants,
  staggerContainer,
  staggerItem,
  modalOverlayVariants,
  modalContentVariants,
  toastVariants,
  dropdownVariants,
  cardHoverTransition,
  buttonTap,
  buttonHover,
  rippleConfig,
  shimmerVariants,
  pageTransition,
  scrollReveal,
  shakeVariants,
  pulseVariants,
  floatVariants,
  spinnerVariants,
  progressVariants,
  sidebarVariants,
  accordionVariants,
  tooltipVariants,
  pathDrawVariants,
  orbVariants,
  tableRowVariants,
  corrosionSpread,
  electronTransfer,
  getReducedMotion,
  getScrollProgress,
} from "./animations";

// Utilities
export {
  cn,
  formatNumber,
  formatCorrosionRate,
  formatPotential,
  formatBytes,
  timeAgo,
  generateId,
  debounce,
  getCorrosionStateColor,
  getISOCategoryColor,
  getMaterialFamilyIcon,
  arrheniusRate,
  faradayRate,
  nernstPotential,
  getVariantClasses,
} from "./utils";
