"use client";
// ============================================================
// PCM UI States — Interactive Design System Showcase
// Showcases all 20+ UI state components with live demos
// ============================================================

import React, { useState, useCallback, useRef, useEffect } from "react";
import Head from "next/head";
import { motion } from "framer-motion";
import {
  EmptyState,
  SkeletonCard, SkeletonTable, SkeletonChart, SkeletonForm, SkeletonStatCard, SkeletonGrid,
  LoadingSpinner, LoadingState, BackgroundLoader,
  ServerError, BadRequestScreen, UnauthorizedScreen, ForbiddenScreen, NotFoundScreen,
  ConflictScreen, RateLimitedScreen, ValidationFailedScreen, UnknownErrorScreen,
  OfflineBanner, SlowNetworkScreen,
  SessionExpiredModal, ConfirmationDialog, SuccessToast,
  ProgressOverlay, LongRunningTask,
  FileUploadProgress,
  MaintenanceScreen, FeatureUnavailable,
  PermissionDenied,
  RetryButton,
  ValidationSummary,
  SearchLoading, SearchNoResults, SearchSuggestions, SearchFilteredOut,
  FormStates,
  TimeoutScreen,
  OfflineDuringRequestBanner,
  useUIState,
} from "../components/ui-states";

// ─── Section wrapper ──────────────────────────────────────
function Section({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.5 }}
      className="mb-16"
    >
      <h2 className="text-2xl font-bold mb-1">{title}</h2>
      <p className="text-sm text-white/40 mb-6">{subtitle}</p>
      {children}
    </motion.section>
  );
}

function DemoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden">
      <div className="px-4 py-2.5 border-b border-white/[0.06] bg-white/[0.02]">
        <span className="text-xs font-semibold text-white/50 uppercase tracking-wider">{title}</span>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

// ─── Interactive Demo Controls ─────────────────────────────
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer text-sm text-white/60">
      <div
        role="switch"
        aria-checked={checked}
        aria-label={label}
        tabIndex={0}
        className={`relative w-10 h-5 rounded-full transition-colors ${checked ? "bg-[var(--color-accent,#c9a227)]" : "bg-white/10"}`}
        onClick={() => onChange(!checked)}
        onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); onChange(!checked); } }}
      >
        <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
      </div>
      {label}
    </label>
  );
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-white/60">
      {label}
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/80 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-accent,#c9a227)]/50">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}

// ─── Main Page ─────────────────────────────────────────────
export default function UIStatesPage() {
  // Interactive state toggles
  const [showEmpty, setShowEmpty] = useState(true);
  const [skeletonVariant, setSkeletonVariant] = useState("card");
  const [serverErrorCode, setServerErrorCode] = useState("500");
  const { setOffline } = useUIState();
  const [showOfflineLocal, setShowOfflineLocal] = useState(false);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [slowNetworkElapsed, setSlowNetworkElapsed] = useState(3000);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const [progressValue, setProgressValue] = useState(45);
  const [showToast, setShowToast] = useState(false);
  const [showSessionExpired, setShowSessionExpired] = useState(false);
  const [permissionType, setPermissionType] = useState("camera");
  const [uploadStatus, setUploadStatus] = useState("uploading");
  const [maintenanceDowntime, setMaintenanceDowntime] = useState("30 minutes");
  const [featureName, setFeatureName] = useState("AI-Powered Predictions");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [formDemoState, setFormDemoState] = useState<"idle" | "typing" | "validating" | "submitting" | "success" | "failed" | "disabled" | "readonly">("idle");
  const [formDemoDirty, setFormDemoDirty] = useState(false);
  const [timeoutElapsed, setTimeoutElapsed] = useState(8000);
  const [offlineDuringActive, setOfflineDuringActive] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({
    email: "Invalid email format",
    password: "Must be at least 8 characters",
    name: "Required field",
  });

  const [longTaskStep, setLongTaskStep] = useState(1);
  const longTaskSteps = ["Analyzing environment data", "Running corrosion models", "Generating predictions", "Compiling report"];

  // Demo file upload data
  const demoFiles = [
    { name: "corrosion-report-2026.pdf", size: 2450000, progress: 100, status: "completed" as const },
    { name: "sensor-data-january.csv", size: 890000, progress: 67, status: uploadStatus as "uploading" | "queued" | "processing" | "completed" | "failed" | "paused" | "cancelled" },
    { name: "environment-profile.json", size: 120000, progress: 0, status: "queued" as const },
  ];

  // Search states demo
  const demoSuggestions = ["carbon steel corrosion", "chloride exposure", "marine environment", "bridge assessment"];
  const demoRecent = ["Mumbai port analysis", "Pipeline risk assessment", "ISO 9223 calculator"];

  const handleSearch = useCallback((q: string) => {
    setSearchQuery(q);
    setIsSearching(true);
    setTimeout(() => setIsSearching(false), 1500);
  }, []);

  // Cleanup progress interval on unmount
  useEffect(() => {
    return () => { if (progressIntervalRef.current) clearInterval(progressIntervalRef.current); };
  }, []);

  return (
    <>
      <Head>
        <title>UI States — Predictive Corrosion Modeling</title>
        <meta name="description" content="Interactive design system showcase for all 20+ UI state components" />
      </Head>

      {/* Offline Banner Demo */}
      {showOfflineLocal && <OfflineBanner />}

      {/* Success Toast */}
      <SuccessToast show={showToast} title="Action completed successfully" message="Your changes have been saved." onDismiss={() => setShowToast(false)} />

      {/* Session Expired Modal */}
      <SessionExpiredModal open={showSessionExpired} onRefresh={() => setShowSessionExpired(false)} onSignIn={() => setShowSessionExpired(false)} />

      {/* Confirmation Dialog */}
      <ConfirmationDialog open={showConfirm} title="Delete Simulation" description="This will permanently remove the simulation and all associated data. This action cannot be undone." variant="danger" confirmLabel="Delete" onConfirm={() => { setShowConfirm(false); setShowToast(true); }} onCancel={() => setShowConfirm(false)} />

      {/* Progress Overlay */}
      <ProgressOverlay show={showProgress} title="Generating Report" message="Analyzing corrosion data across 12 parameters…" progress={progressValue} currentStep="Running ISO 9223 calculations" estimatedRemaining="~45 seconds" onCancel={() => setShowProgress(false)} />

      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-16">
          <h1 className="text-4xl font-black mb-3">UI States</h1>
          <p className="text-lg text-white/50 max-w-2xl">
            Enterprise-grade UI state management system. Every user journey, network condition, API response, and edge case is handled with a polished, professional interface.
          </p>
          <div className="flex items-center gap-4 mt-4 text-xs text-white/30 font-mono">
            <span>24 components</span>
            <span>·</span>
            <span>WCAG AA compliant</span>
            <span>·</span>
            <span>prefers-reduced-motion</span>
          </div>
        </motion.div>

        {/* ─── 1. Empty State ─── */}
        <Section title="1. Empty State" subtitle="Display when data exists but contains zero items">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4 mb-6">
              <Toggle label="Show Empty State" checked={showEmpty} onChange={setShowEmpty} />
            </div>
            {showEmpty && (
              <EmptyState illustration="reports" title="No Reports Yet" description="Generate your first corrosion assessment report to see it here." primaryAction={{ label: "Create Report", onClick: () => setShowEmpty(false) }} secondaryAction={{ label: "Learn More", onClick: () => {} }} />
            )}
          </DemoCard>
        </Section>

        {/* ─── 2. Loading States ─── */}
        <Section title="2. Loading States" subtitle="Skeleton layouts, spinners, and loading indicators for every content type">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <Select label="Skeleton Variant" value={skeletonVariant} options={["card", "table", "form", "chart", "stat", "grid"]} onChange={setSkeletonVariant} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DemoCard title="Skeleton Loader">
              {skeletonVariant === "card" && <SkeletonCard lines={3} avatar image />}
              {skeletonVariant === "table" && <SkeletonTable rows={4} columns={4} />}
              {skeletonVariant === "form" && <SkeletonForm fields={3} />}
              {skeletonVariant === "chart" && <SkeletonChart />}
              {skeletonVariant === "stat" && <SkeletonStatCard />}
              {skeletonVariant === "grid" && <SkeletonGrid count={4} columns={2} />}
            </DemoCard>
            <DemoCard title="Spinner & Pulse">
              <div className="space-y-6">
                <div className="flex items-center gap-6">
                  <LoadingSpinner size="sm" /><LoadingSpinner size="md" /><LoadingSpinner size="lg" />
                </div>
                <LoadingState variant="pulse" message="Analyzing data…" />
                <LoadingState variant="spinner" size="md" message="Loading simulation results…" />
              </div>
            </DemoCard>
          </div>
        </Section>

        {/* ─── 3. Background Loading ─── */}
        <Section title="3. Background Loading" subtitle="Non-blocking refresh indicator that keeps previous data visible">
          <DemoCard title="Interactive Demo">
            <div className="space-y-4">
              <BackgroundLoader show={true} message="Refreshing corrosion data…" />
              <p className="text-xs text-white/30">The banner above shows during background data refresh without blocking the UI.</p>
            </div>
          </DemoCard>
        </Section>

        {/* ─── 4. Slow Network ─── */}
        <Section title="4. Slow Network State" subtitle="Progressive disclosure based on elapsed response time">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4 mb-6">
              <Select label="Elapsed Time" value={String(slowNetworkElapsed)} options={["2500", "6000", "12000"]} onChange={(v) => setSlowNetworkElapsed(Number(v))} />
              <span className="text-xs text-white/30 font-mono">{slowNetworkElapsed}ms — {slowNetworkElapsed > 10000 ? "Severe" : slowNetworkElapsed > 5000 ? "Moderate" : "Mild"}</span>
            </div>
            <SlowNetworkScreen elapsed={slowNetworkElapsed} onRetry={() => setSlowNetworkElapsed(0)} onContinue={() => {}} />
          </DemoCard>
        </Section>

        {/* ─── 5. Offline State ─── */}
        <Section title="5. Offline State" subtitle="Persistent banner when user loses internet connection">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4 mb-4">
              <Toggle label="Show Offline Banner" checked={showOfflineLocal} onChange={(v) => { setShowOfflineLocal(v); setOffline(v); }} />
            </div>
            <p className="text-xs text-white/30">Toggle above to see the offline banner appear at the top of the page. It auto-hides on reconnect.</p>
          </DemoCard>
        </Section>

        {/* ─── 6-7. Error Screens ─── */}
        <Section title="6-7. Error Screens" subtitle="Dedicated professional screens for every HTTP status code">
          <DemoCard title="Server Error">
            <div className="flex items-center gap-4 mb-4">
              <Select label="Status Code" value={serverErrorCode} options={["500", "502", "503", "504"]} onChange={setServerErrorCode} />
            </div>
            <ServerError statusCode={Number(serverErrorCode) as 500 | 502 | 503 | 504} errorId="ERR-2026-0725-A3F2" onRetry={() => {}} onContactSupport={() => {}} />
          </DemoCard>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <DemoCard title="400 Bad Request"><BadRequestScreen onRetry={() => {}} /></DemoCard>
            <DemoCard title="401 Unauthorized"><UnauthorizedScreen onSignIn={() => {}} /></DemoCard>
            <DemoCard title="403 Forbidden"><ForbiddenScreen onContactAdmin={() => {}} /></DemoCard>
            <DemoCard title="404 Not Found"><NotFoundScreen onGoHome={() => {}} onGoBack={() => {}} /></DemoCard>
            <DemoCard title="409 Conflict"><ConflictScreen onRefresh={() => {}} /></DemoCard>
            <DemoCard title="429 Rate Limited"><RateLimitedScreen retryAfter={30} /></DemoCard>
          </div>

          <div className="mt-4">
            <DemoCard title="422 Validation Failed">
              <ValidationFailedScreen errors={[{ field: "email", message: "Invalid email format" }, { field: "password", message: "Too short" }, { field: "age", message: "Must be 18+" }]} />
            </DemoCard>
          </div>

          <div className="mt-4">
            <DemoCard title="Unknown Error">
              <UnknownErrorScreen errorId="UNEXP-8821-B" onRetry={() => {}} onGoHome={() => {}} />
            </DemoCard>
          </div>
        </Section>

        {/* ─── 8. Permission States ─── */}
        <Section title="8. Permission States" subtitle="Browser permission request UI for camera, location, notifications, etc.">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4 mb-6">
              <Select label="Permission" value={permissionType} options={["camera", "location", "notifications", "clipboard", "microphone", "storage"]} onChange={setPermissionType} />
            </div>
            <PermissionDenied permission={permissionType as "camera" | "location" | "notifications" | "clipboard" | "microphone" | "storage"} onRetry={() => {}} />
          </DemoCard>
        </Section>

        {/* ─── 9. Authentication States ─── */}
        <Section title="9. Authentication States" subtitle="Session expired, token refresh, and login-required modals">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4">
              <button onClick={() => setShowSessionExpired(true)} className="px-5 py-2.5 rounded-xl bg-amber-500/10 text-amber-400 font-semibold text-sm hover:bg-amber-500/20 transition-all">
                Show Session Expired
              </button>
            </div>
            <p className="text-xs text-white/30 mt-3">Click to open the session expired modal. User work is preserved locally.</p>
          </DemoCard>
        </Section>

        {/* ─── 10. Form States ─── */}
        <Section title="10. Form States" subtitle="Idle, typing, validating, submitting, success, failed, disabled, read-only, unsaved changes">
          <DemoCard title="FormStates Visual Component">
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {(["idle", "typing", "validating", "submitting", "success", "failed", "disabled", "readonly"] as const).map((s) => (
                <button key={s} onClick={() => { setFormDemoState(s); setFormDemoDirty(s === "typing"); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${formDemoState === s ? "bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)]" : "bg-white/5 text-white/50 hover:bg-white/10"}`}>
                  {s}
                </button>
              ))}
              <label className="flex items-center gap-2 text-xs text-white/40 ml-2">
                <input type="checkbox" checked={formDemoDirty} onChange={(e) => setFormDemoDirty(e.target.checked)} className="rounded" />
                isDirty
              </label>
            </div>
            <FormStates formState={formDemoState} errors={formDemoState === "failed" ? [{ field: "email", message: "Invalid format" }, { field: "password", message: "Too short" }] : []} isDirty={formDemoDirty} onRetry={() => setFormDemoState("idle")} onDismissSuccess={() => setFormDemoState("idle")} />
          </DemoCard>
          <div className="mt-4">
            <DemoCard title="Validation Summary">
              <ValidationSummary errors={validationErrors} onFieldFocus={() => {}} />
              <div className="flex gap-3 mt-4">
                <button onClick={() => setValidationErrors({ email: "Invalid", password: "Too short", name: "Required" })} className="px-4 py-2 rounded-xl bg-red-500/10 text-red-400 text-sm font-medium hover:bg-red-500/20 transition-all">
                  Show Errors
                </button>
                <button onClick={() => setValidationErrors({})} className="px-4 py-2 rounded-xl bg-emerald-500/10 text-emerald-400 text-sm font-medium hover:bg-emerald-500/20 transition-all">
                  Clear Errors
                </button>
              </div>
            </DemoCard>
          </div>
        </Section>

        {/* ─── 11. Search States ─── */}
        <Section title="11. Search States" subtitle="Searching, no results, filtered out, suggestions, recent searches">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DemoCard title="Search Loading">
              <input type="search" placeholder="Type to search..." value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setIsSearching(true); setTimeout(() => setIsSearching(false), 1500); }} className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/80 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent,#c9a227)]/50" aria-label="Search demo" />
              {isSearching && <SearchLoading query={searchQuery || "all items"} />}
              {!isSearching && searchQuery && <SearchNoResults query={searchQuery} onClear={() => { setSearchQuery(""); setIsSearching(false); }} />}
              {!isSearching && !searchQuery && <SearchSuggestions suggestions={demoSuggestions} recentSearches={demoRecent} onSuggestionClick={(s) => handleSearch(s)} onClearRecent={() => {}} />}
            </DemoCard>
            <DemoCard title="Filtered Out">
              <div className="space-y-3">
                <SearchFilteredOut totalResults={45} filteredCount={12} onClearFilters={() => {}} />
                <p className="text-xs text-white/30">Showing 12 of 45 results with active filters.</p>
              </div>
            </DemoCard>
          </div>
        </Section>

        {/* ─── 12. File Upload States ─── */}
        <Section title="12. File Upload States" subtitle="Uploading, queued, paused, cancelled, completed, failed with progress bars">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4 mb-4">
              <Select label="Upload Status" value={uploadStatus} options={["uploading", "queued", "processing", "paused", "cancelled", "completed", "failed"]} onChange={setUploadStatus} />
            </div>
            <FileUploadProgress
              files={demoFiles}
              onCancel={() => {}}
              onRetry={() => {}}
              onPause={() => {}}
              onResume={() => {}}
            />
          </DemoCard>
        </Section>

        {/* ─── 13. Long Running Tasks ─── */}
        <Section title="13. Long Running Tasks" subtitle="Progress indicators with current step, estimated time, and cancel">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4 mb-4">
              <Select label="Current Step" value={String(longTaskStep)} options={["0", "1", "2", "3"]} onChange={(v) => setLongTaskStep(Number(v))} />
            </div>
            <LongRunningTask title="Generating Corrosion Report" steps={longTaskSteps} currentStep={longTaskStep} progress={longTaskStep * 25} estimatedRemaining={`${(3 - longTaskStep) * 15}s`} onCancel={() => setLongTaskStep(0)} />
          </DemoCard>
        </Section>

        {/* ─── 14. Success States ─── */}
        <Section title="14. Success States" subtitle="Toast notifications with auto-dismiss and undo support">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4">
              <button onClick={() => setShowToast(true)} className="px-5 py-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 font-semibold text-sm hover:bg-emerald-500/20 transition-all">
                Show Success Toast
              </button>
            </div>
          </DemoCard>
        </Section>

        {/* ─── 15. Confirmation States ─── */}
        <Section title="15. Confirmation States" subtitle="Destructive action confirmation with keyboard shortcuts">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4">
              <button onClick={() => setShowConfirm(true)} className="px-5 py-2.5 rounded-xl bg-red-500/10 text-red-400 font-semibold text-sm hover:bg-red-500/20 transition-all">
                Delete Confirmation (Danger)
              </button>
            </div>
            <p className="text-xs text-white/30 mt-3">Opens a confirmation dialog. Press Escape to cancel, Tab to cycle focus.</p>
          </DemoCard>
        </Section>

        {/* ─── 16. Maintenance Mode ─── */}
        <Section title="16. Maintenance Mode" subtitle="Dedicated branded screen with estimated downtime">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4 mb-4">
              <Select label="Downtime" value={maintenanceDowntime} options={["15 minutes", "30 minutes", "1 hour", "2 hours"]} onChange={setMaintenanceDowntime} />
            </div>
            <MaintenanceScreen estimatedDowntime={maintenanceDowntime} statusPageUrl="https://status.example.com" onRefresh={() => {}} />
          </DemoCard>
        </Section>

        {/* ─── 17. Feature Unavailable ─── */}
        <Section title="17. Feature Unavailable" subtitle="For disabled or future functionality">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4 mb-4">
              <Select label="Feature" value={featureName} options={["AI-Powered Predictions", "Real-time Monitoring", "Export to PDF", "Team Collaboration"]} onChange={setFeatureName} />
            </div>
            <FeatureUnavailable featureName={featureName} alternative={{ label: "Try Manual Analysis", onClick: () => {} }} estimatedAvailability="Q3 2026" />
          </DemoCard>
        </Section>

        {/* ─── 18. Offline During Request ─── */}
        <Section title="18. Offline During Request" subtitle="Detects mid-request disconnection, pauses, resumes on reconnect">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4 mb-4">
              <Toggle label="Simulate in-flight request" checked={offlineDuringActive} onChange={setOfflineDuringActive} />
            </div>
            <OfflineDuringRequestBanner active={offlineDuringActive} requestName="corrosion simulation" onResume={() => {}} onCancel={() => setOfflineDuringActive(false)} />
            <p className="text-xs text-white/30 mt-3">Toggle above to see the banner. It detects online/offline transitions and resumes automatically.</p>
          </DemoCard>
        </Section>

        {/* ─── 19. Timeout ─── */}
        <Section title="19. Request Timeout" subtitle="Dedicated timeout screen with retry, cancel, and diagnostics">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4 mb-4">
              <Select label="Elapsed (ms)" value={String(timeoutElapsed)} options={["3000", "8000", "15000", "30000"]} onChange={(v) => setTimeoutElapsed(Number(v))} />
            </div>
            <TimeoutScreen elapsed={timeoutElapsed} endpoint="/api/v1/simulations/run" onRetry={() => {}} onCancel={() => {}} onDiagnostics={() => {}} />
          </DemoCard>
        </Section>

        {/* ─── Retry & Network Utilities ─── */}
        <Section title="Retry & Network Utilities" subtitle="Reusable retry buttons and network resilience helpers">
          <DemoCard title="Retry Button Variants">
            <div className="space-y-4">
              <RetryButton onRetry={() => {}} countdown={5} label="Retry Connection" />
              <RetryButton onRetry={() => {}} loading label="Retrying…" />
              <RetryButton onRetry={() => {}} label="Try Again" />
            </div>
          </DemoCard>
        </Section>

        {/* ─── 20. Progress Overlay ─── */}
        <Section title="20. Progress Overlay" subtitle="Full-screen progress for long-running operations">
          <DemoCard title="Interactive Demo">
            <div className="flex items-center gap-4 mb-4">
              <button onClick={() => { setShowProgress(true); setProgressValue(0); if (progressIntervalRef.current) clearInterval(progressIntervalRef.current); progressIntervalRef.current = setInterval(() => { setProgressValue((p) => { if (p >= 100) { if (progressIntervalRef.current) clearInterval(progressIntervalRef.current); progressIntervalRef.current = null; setTimeout(() => setShowProgress(false), 500); return 100; } return p + 2; }); }, 100); }} className="px-5 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">
                Start Progress Demo
              </button>
              <span className="text-xs text-white/30">Opens a full-screen progress overlay that animates from 0-100%.</span>
            </div>
          </DemoCard>
        </Section>

        {/* Footer */}
        <div className="text-center py-12 border-t border-white/[0.06]">
          <p className="text-xs text-white/20 font-mono">PCM UI States v1.0 — 24 components · WCAG AA · prefers-reduced-motion</p>
        </div>
      </div>
    </>
  );
}
