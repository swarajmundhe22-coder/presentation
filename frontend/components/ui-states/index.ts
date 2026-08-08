// ============================================================
// PCM UI State Management System — Barrel Export
// Import all components from a single location
//
// Integration: Add to _app.tsx:
//   import "../components/ui-states/animations.css";
//   import { UIStateProvider } from "../components/ui-states";
//
//   <UIStateProvider>
//     <ErrorBoundary>{/* app */}</ErrorBoundary>
//   </UIStateProvider>
//
// Components: EmptyState, SkeletonLoader, LoadingState, LoadingSpinner,
//   SkeletonText, SkeletonCard, SkeletonTable, SkeletonChart, SkeletonForm,
//   SkeletonStatCard, SkeletonGrid, BackgroundLoader, OfflineBanner,
//   SlowNetworkScreen, ServerError, BadRequestScreen, UnauthorizedScreen,
//   ForbiddenScreen, NotFoundScreen, ConflictScreen, RateLimitedScreen,
//   ValidationFailedScreen, UnknownErrorScreen, SessionExpiredModal,
//   PermissionDenied, ConfirmationDialog, SuccessToast, ProgressOverlay,
//   LongRunningTask, FileUploadProgress, MaintenanceScreen,
//   FeatureUnavailable, RetryButton, FormStates, TimeoutScreen,
//   OfflineDuringRequestBanner
//
// Hooks: useUIState, useLoading, useNetworkStatus, useFormStates, useSlowNetwork
// ============================================================

// Core
export { UIStateProvider, useUIState, useLoading, useNetworkStatus } from "./UIStateProvider";
export type { ToastItem, ConfirmDialogState, ProgressState } from "./UIStateProvider";

// Empty State
export { default as EmptyState } from "./EmptyState";

// Loading & Skeleton
export { default as SkeletonLoader, SkeletonText, SkeletonCard, SkeletonTable, SkeletonChart, SkeletonForm, SkeletonStatCard, SkeletonGrid, LoadingSpinner, LoadingState } from "./SkeletonLoader";
export { default as BackgroundLoader } from "./BackgroundLoader";

// Network States
export { default as OfflineBanner } from "./OfflineBanner";
export { default as SlowNetworkScreen } from "./SlowNetworkScreen";

// Error Screens
export { ServerError, BadRequestScreen, UnauthorizedScreen, ForbiddenScreen, NotFoundScreen, ConflictScreen, RateLimitedScreen, ValidationFailedScreen, UnknownErrorScreen } from "./ErrorScreens";

// Auth
export { default as SessionExpiredModal } from "./SessionExpiredModal";

// Permissions
export { default as PermissionDenied } from "./PermissionDenied";

// Confirmation
export { default as ConfirmationDialog } from "./ConfirmationDialog";

// Success
export { default as SuccessToast } from "./SuccessToast";

// Progress & Tasks
export { default as ProgressOverlay } from "./ProgressOverlay";
export { LongRunningTask } from "./ProgressOverlay";

// File Upload
export { default as FileUploadProgress } from "./FileUploadProgress";

// Maintenance & Feature
export { default as MaintenanceScreen } from "./MaintenanceScreen";
export { default as FeatureUnavailable } from "./FeatureUnavailable";

// Form States
export { default as FormStates } from "./FormStates";
export type { FormStateType } from "./FormStates";

// Timeout & Offline-During-Request
export { default as TimeoutScreen } from "./TimeoutScreen";
export { default as OfflineDuringRequestBanner } from "./OfflineDuringRequestBanner";

// Utilities
export { default as RetryButton } from "./RetryButton";

// Validation & Search
export { default as ValidationSummary } from "./ValidationSummary";
export { SearchLoading, SearchNoResults, SearchSuggestions, SearchFilteredOut } from "./SearchStates";

// Hooks
export { useFormStates } from "./useFormStates";
export type { FormState, UseFormStatesOptions, UseFormStatesReturn } from "./useFormStates";
export { useSlowNetwork } from "./useSlowNetwork";
export type { UseSlowNetworkReturn } from "./useSlowNetwork";

// Types
export type * from "./types";
