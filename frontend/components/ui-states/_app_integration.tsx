// ============================================================
// Integration Instructions for _app.tsx
// ============================================================
// Add these imports and wrap the app with UIStateProvider:
//
// 1. Add import at top of _app.tsx:
//    import "../components/ui-states/animations.css";
//    import { UIStateProvider } from "../components/ui-states";
//
// 2. Wrap the app content with UIStateProvider:
//    <UIStateProvider>
//      <ErrorBoundary>
//        {/* existing app content */}
//      </ErrorBoundary>
//    </UIStateProvider>
//
// 3. Use components anywhere in your app:
//    import { EmptyState, SkeletonLoader, ServerError } from "../components/ui-states";
//
// Available components:
//   <EmptyState />           - Empty data states with illustrations
//   <SkeletonLoader />       - Loading skeletons (card/table/form/chart)
//   <BackgroundLoader />     - Non-blocking refresh indicator
//   <OfflineBanner />        - Persistent offline banner
//   <SlowNetworkScreen />    - Progressive slow network disclosure
//   <ServerError />          - 500/502/503/504 error screens
//   <UnauthorizedScreen />   - 401 auth required
//   <ForbiddenScreen />      - 403 access denied
//   <NotFoundScreen />       - 404 with search
//   <ConflictScreen />       - 409 concurrent modification
//   <RateLimitedScreen />    - 429 with countdown
//   <ValidationFailedScreen /> - 422 with field highlights
//   <UnknownErrorScreen />   - Fallback error
//   <SessionExpiredModal />  - Auth session expired
//   <PermissionDenied />     - Browser permission requests
//   <ConfirmationDialog />   - Destructive action confirmation
//   <SuccessToast />         - Success with undo support
//   <ProgressOverlay />      - Full-screen progress
//   <LongRunningTask />      - Inline task progress
//   <FileUploadProgress />   - File upload lifecycle
//   <MaintenanceScreen />    - Scheduled maintenance
//   <FeatureUnavailable />   - Coming soon
//   <RetryButton />          - Retry with countdown
//
// Available hooks:
//   useUIState()             - Global UI state context
//   useLoading()             - Loading state management
//   useNetworkStatus()       - Offline/slow network detection
//   useFormStates()          - Comprehensive form state management
//   useSlowNetwork()         - Slow network detection with threshold
