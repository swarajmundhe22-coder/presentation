// ============================================================
// PCM UI State Management System — Type Definitions
// Enterprise-grade state types for every user journey
// ============================================================

// --- Empty State ---
export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  primaryAction?: { label: string; onClick: () => void; href?: string };
  secondaryAction?: { label: string; onClick: () => void };
  illustration?: "reports" | "projects" | "simulations" | "materials" | "notifications" | "search" | "data" | "default";
  className?: string;
}

// --- Loading States ---
export interface LoadingStateProps {
  variant?: "spinner" | "skeleton" | "pulse" | "progress";
  size?: "sm" | "md" | "lg";
  message?: string;
  fullScreen?: boolean;
  className?: string;
}

export interface SkeletonLoaderProps {
  lines?: number;
  avatar?: boolean;
  image?: boolean;
  card?: boolean;
  table?: boolean;
  form?: boolean;
  chart?: boolean;
  height?: string;
  className?: string;
}

export interface BackgroundLoaderProps {
  show?: boolean;
  message?: string;
  className?: string;
}

// --- Network States ---
export interface OfflineBannerProps {
  className?: string;
}

export interface SlowNetworkScreenProps {
  elapsed: number; // ms
  onRetry?: () => void;
  onContinue?: () => void;
  className?: string;
}

// --- Error States ---
export interface ServerErrorProps {
  statusCode?: 500 | 502 | 503 | 504;
  errorId?: string;
  onRetry?: () => void;
  onContactSupport?: () => void;
  className?: string;
}

export interface NotFoundScreenProps {
  resource?: string;
  onGoHome?: () => void;
  onGoBack?: () => void;
  onSearch?: (query: string) => void;
  className?: string;
}

export interface UnauthorizedScreenProps {
  onSignIn?: () => void;
  message?: string;
  className?: string;
}

export interface ForbiddenScreenProps {
  resource?: string;
  onContactAdmin?: () => void;
  onGoBack?: () => void;
  className?: string;
}

export interface ConflictScreenProps {
  resource?: string;
  onRefresh?: () => void;
  onCompare?: () => void;
  className?: string;
}

export interface ValidationFailedProps {
  errors: Array<{ field: string; message: string }>;
  onFieldFocus?: (field: string) => void;
  className?: string;
}

export interface RateLimitedProps {
  retryAfter?: number; // seconds
  onRetry?: () => void;
  className?: string;
}

export interface UnknownErrorProps {
  errorId?: string;
  onRetry?: () => void;
  onGoHome?: () => void;
  className?: string;
}

// --- Auth States ---
export interface SessionExpiredProps {
  onRefresh?: () => void;
  onSignIn?: () => void;
  preserveFormData?: boolean;
  className?: string;
}

// --- Confirmation ---
export interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "info";
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
  className?: string;
}

// --- Progress & Tasks ---
export interface ProgressOverlayProps {
  show: boolean;
  title: string;
  message?: string;
  progress?: number; // 0-100
  currentStep?: string;
  estimatedRemaining?: string;
  onCancel?: () => void;
  className?: string;
}

export interface LongRunningTaskProps {
  title: string;
  steps: string[];
  currentStep: number;
  progress?: number;
  estimatedRemaining?: string;
  onCancel?: () => void;
  className?: string;
}

// --- File Upload ---
export interface FileUploadProgressProps {
  files: Array<{
    name: string;
    size: number;
    progress: number;
    status: "queued" | "uploading" | "processing" | "completed" | "failed";
    error?: string;
  }>;
  onCancel?: (index: number) => void;
  onRetry?: (index: number) => void;
  className?: string;
}

// --- Success ---
export interface SuccessToastProps {
  show: boolean;
  title: string;
  message?: string;
  undoAction?: () => void;
  autoDismissMs?: number;
  onDismiss?: () => void;
}

// --- Maintenance ---
export interface MaintenanceScreenProps {
  estimatedDowntime?: string;
  statusPageUrl?: string;
  onRefresh?: () => void;
  className?: string;
}

// --- Feature Unavailable ---
export interface FeatureUnavailableProps {
  featureName: string;
  alternative?: { label: string; onClick: () => void };
  estimatedAvailability?: string;
  className?: string;
}

// --- Permission States ---
export interface PermissionDeniedProps {
  permission: "camera" | "location" | "notifications" | "clipboard" | "microphone" | "storage";
  onRetry?: () => void;
  onSettings?: () => void;
  className?: string;
}

// --- Search States ---
export interface SearchStatesProps {
  query: string;
  isSearching: boolean;
  results: unknown[];
  suggestions?: string[];
  recentSearches?: string[];
  onSearch: (query: string) => void;
  onClear: () => void;
  onSuggestionClick?: (suggestion: string) => void;
  className?: string;
}

// --- UI State Context ---
export type UIStateType =
  | "idle"
  | "loading"
  | "skeleton"
  | "empty"
  | "error"
  | "success"
  | "offline"
  | "slow-network"
  | "maintenance"
  | "unauthorized"
  | "forbidden"
  | "not-found"
  | "rate-limited"
  | "session-expired"
  | "unknown-error";

export interface UIState {
  type: UIStateType;
  message?: string;
  error?: Error | null;
  errorCode?: number;
  errorId?: string;
  retryAfter?: number;
  metadata?: Record<string, unknown>;
}
