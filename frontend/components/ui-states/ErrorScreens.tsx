"use client";
// ============================================================
// ErrorScreens — Professional error pages for every HTTP status
// Each status has its own dedicated screen with clear guidance
// All screens include aria-live for screen reader announcements
// ============================================================

import React from "react";

// --- 400 Bad Request ---
export function BadRequestScreen({
  message = "The request could not be processed due to invalid data.",
  onRetry,
  onGoBack,
  className = "",
}: { message?: string; onRetry?: () => void; onGoBack?: () => void; className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center min-h-[60vh] px-6 text-center animate-fadeIn ${className}`} role="alert" aria-live="assertive">
      <div className="w-24 h-24 mb-6 text-orange-400/60">
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="50" cy="50" r="40" opacity="0.15" />
          <path d="M35 50 H65" strokeWidth="2.5" strokeLinecap="round" opacity="0.3" />
          <path d="M38 38 L62 62 M62 38 L38 62" strokeWidth="2" strokeLinecap="round" opacity="0.2" />
        </svg>
      </div>
      <span className="text-6xl font-black text-orange-400/80 mb-2">400</span>
      <h2 className="text-2xl font-bold mb-3">Bad Request</h2>
      <p className="text-sm text-white/50 max-w-md mb-6">{message}</p>
      <div className="flex gap-3">
        {onGoBack && (
          <button onClick={onGoBack} className="px-6 py-2.5 rounded-xl border border-white/10 text-white/70 font-medium text-sm hover:bg-white/5 transition-all">Go Back</button>
        )}
        {onRetry && (
          <button onClick={onRetry} className="px-6 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">Retry</button>
        )}
      </div>
    </div>
  );
}

// --- Server Error (500/502/503/504) ---
export function ServerError({
  statusCode = 500,
  errorId,
  onRetry,
  onContactSupport,
  className = "",
}: { statusCode?: 500 | 502 | 503 | 504; errorId?: string; onRetry?: () => void; onContactSupport?: () => void; className?: string }) {
  const messages: Record<number, { title: string; desc: string }> = {
    500: { title: "Something went wrong", desc: "Our servers encountered an unexpected error. Our team has been notified." },
    502: { title: "Bad Gateway", desc: "The server received an invalid response. This is usually temporary." },
    503: { title: "Service Unavailable", desc: "The service is temporarily overloaded or under maintenance." },
    504: { title: "Gateway Timeout", desc: "The server took too long to respond. Please try again." },
  };
  const { title, desc } = messages[statusCode] || messages[500];
  return (
    <div className={`flex flex-col items-center justify-center min-h-[60vh] px-6 text-center animate-fadeIn ${className}`} role="alert" aria-live="assertive">
      <div className="w-24 h-24 mb-6 text-red-400/60"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="50" cy="50" r="40" opacity="0.2" /><path d="M35 35 L65 65 M65 35 L35 65" strokeWidth="3" strokeLinecap="round" opacity="0.4" /></svg></div>
      <span className="text-6xl font-black text-red-400/80 mb-2">{statusCode}</span>
      <h2 className="text-2xl font-bold mb-3">{title}</h2>
      <p className="text-sm text-white/50 max-w-md mb-6">{desc}</p>
      {errorId && <p className="text-xs text-white/30 font-mono mb-6">Error ID: {errorId}</p>}
      <div className="flex gap-3">
        {onRetry && <button onClick={onRetry} className="px-6 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">Retry</button>}
        {onContactSupport && <button onClick={onContactSupport} className="px-6 py-2.5 rounded-xl border border-white/10 text-white/70 font-medium text-sm hover:bg-white/5 transition-all">Contact Support</button>}
      </div>
    </div>
  );
}

// --- 401 Unauthorized ---
export function UnauthorizedScreen({ onSignIn, message = "Your session has expired or you are not signed in.", className = "" }: { onSignIn?: () => void; message?: string; className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center min-h-[60vh] px-6 text-center animate-fadeIn ${className}`} role="alert" aria-live="assertive">
      <div className="w-24 h-24 mb-6 text-amber-400/60"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2"><rect x="25" y="45" width="50" height="40" rx="6" opacity="0.2" /><path d="M35 45 V30 A15 15 0 0 1 65 30 V45" opacity="0.3" strokeWidth="2.5" /><circle cx="50" cy="65" r="4" fill="currentColor" opacity="0.3" /></svg></div>
      <span className="text-6xl font-black text-amber-400/80 mb-2">401</span>
      <h2 className="text-2xl font-bold mb-3">Authentication Required</h2>
      <p className="text-sm text-white/50 max-w-md mb-6">{message}</p>
      {onSignIn && <button onClick={onSignIn} className="px-6 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">Sign In Again</button>}
    </div>
  );
}

// --- 403 Forbidden ---
export function ForbiddenScreen({ resource = "this resource", onContactAdmin, onGoBack, className = "" }: { resource?: string; onContactAdmin?: () => void; onGoBack?: () => void; className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center min-h-[60vh] px-6 text-center animate-fadeIn ${className}`} role="alert" aria-live="assertive">
      <div className="w-24 h-24 mb-6 text-red-400/60"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="50" cy="50" r="40" opacity="0.15" /><rect x="30" y="30" width="40" height="40" rx="4" opacity="0.2" /><path d="M38 50 H62" strokeWidth="3" strokeLinecap="round" opacity="0.4" /></svg></div>
      <span className="text-6xl font-black text-red-400/80 mb-2">403</span>
      <h2 className="text-2xl font-bold mb-3">Access Denied</h2>
      <p className="text-sm text-white/50 max-w-md mb-6">You don&apos;t have permission to access {resource}. Please contact your administrator.</p>
      <div className="flex gap-3">
        {onGoBack && <button onClick={onGoBack} className="px-6 py-2.5 rounded-xl border border-white/10 text-white/70 font-medium text-sm hover:bg-white/5 transition-all">Go Back</button>}
        {onContactAdmin && <button onClick={onContactAdmin} className="px-6 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">Contact Admin</button>}
      </div>
    </div>
  );
}

// --- 404 Not Found ---
export function NotFoundScreen({ resource, onGoHome, onGoBack, onSearch, className = "" }: { resource?: string; onGoHome?: () => void; onGoBack?: () => void; onSearch?: (q: string) => void; className?: string }) {
  const [query, setQuery] = React.useState("");
  return (
    <div className={`flex flex-col items-center justify-center min-h-[60vh] px-6 text-center animate-fadeIn ${className}`} role="alert" aria-live="assertive">
      <div className="w-32 h-32 mb-6 text-[var(--color-accent,#c9a227)]/40"><svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="55" cy="55" r="35" opacity="0.15" strokeWidth="3" /><line x1="80" y1="80" x2="105" y2="105" strokeWidth="4" strokeLinecap="round" opacity="0.25" /><path d="M45 50 L55 60 M55 50 L45 60" strokeWidth="2.5" strokeLinecap="round" opacity="0.3" /></svg></div>
      <span className="text-7xl font-black text-[var(--color-accent,#c9a227)]/60 mb-2">404</span>
      <h2 className="text-2xl font-bold mb-2">Page Not Found</h2>
      <p className="text-sm text-white/50 max-w-md mb-2">{resource ? `The ${resource} you're looking for doesn't exist.` : "The page you're looking for doesn't exist."}</p>
      {onSearch && (
        <div className="flex gap-2 mb-6 mt-4">
          <input type="search" placeholder="Search..." value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && query && onSearch(query)} className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white/80 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-accent,#c9a227)]/50 w-64" aria-label="Search" />
          <button onClick={() => query && onSearch(query)} className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white/60 text-sm hover:bg-white/10 transition-all">Search</button>
        </div>
      )}
      <div className="flex gap-3">
        {onGoBack && <button onClick={onGoBack} className="px-6 py-2.5 rounded-xl border border-white/10 text-white/70 font-medium text-sm hover:bg-white/5 transition-all">← Back</button>}
        {onGoHome && <button onClick={onGoHome} className="px-6 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">Go Home</button>}
      </div>
    </div>
  );
}

// --- 409 Conflict ---
export function ConflictScreen({ resource = "resource", onRefresh, onCompare, className = "" }: { resource?: string; onRefresh?: () => void; onCompare?: () => void; className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center min-h-[60vh] px-6 text-center animate-fadeIn ${className}`} role="alert" aria-live="assertive">
      <div className="w-24 h-24 mb-6 text-orange-400/60"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2"><path d="M30 70 L50 30 L70 70 Z" opacity="0.15" strokeWidth="2.5" /><line x1="50" y1="42" x2="50" y2="54" strokeWidth="2.5" strokeLinecap="round" opacity="0.35" /><circle cx="50" cy="60" r="2" fill="currentColor" opacity="0.35" /></svg></div>
      <span className="text-6xl font-black text-orange-400/80 mb-2">409</span>
      <h2 className="text-2xl font-bold mb-3">Conflict Detected</h2>
      <p className="text-sm text-white/50 max-w-md mb-6">This {resource} was modified by another process. Please refresh.</p>
      <div className="flex gap-3">
        {onRefresh && <button onClick={onRefresh} className="px-6 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">Refresh</button>}
        {onCompare && <button onClick={onCompare} className="px-6 py-2.5 rounded-xl border border-white/10 text-white/70 font-medium text-sm hover:bg-white/5 transition-all">Compare Changes</button>}
      </div>
    </div>
  );
}

// --- 429 Rate Limited ---
export function RateLimitedScreen({ retryAfter, onRetry, className = "" }: { retryAfter?: number; onRetry?: () => void; className?: string }) {
  const [countdown, setCountdown] = React.useState(retryAfter || 60);
  React.useEffect(() => { setCountdown(retryAfter || 60); }, [retryAfter]);
  React.useEffect(() => { if (countdown <= 0) return; const t = setInterval(() => setCountdown((c) => c - 1), 1000); return () => clearInterval(t); }, [countdown]);
  return (
    <div className={`flex flex-col items-center justify-center min-h-[60vh] px-6 text-center animate-fadeIn ${className}`} role="alert" aria-live="assertive">
      <div className="w-24 h-24 mb-6 text-amber-400/60"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="50" cy="50" r="38" opacity="0.15" /><path d="M50 28 V52" strokeWidth="3" strokeLinecap="round" opacity="0.4" /><circle cx="50" cy="65" r="3" fill="currentColor" opacity="0.4" /></svg></div>
      <span className="text-6xl font-black text-amber-400/80 mb-2">429</span>
      <h2 className="text-2xl font-bold mb-3">Too Many Requests</h2>
      <p className="text-sm text-white/50 max-w-md mb-4">You&apos;ve made too many requests. Please wait.</p>
      {countdown > 0 && <div className="text-4xl font-mono font-bold text-[var(--color-accent,#c9a227)] mb-6" aria-live="polite">{Math.floor(countdown / 60)}:{String(countdown % 60).padStart(2, "0")}</div>}
      {countdown <= 0 && onRetry && <button onClick={onRetry} className="px-6 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">Try Again</button>}
    </div>
  );
}

// --- 422 Validation Failed ---
export function ValidationFailedScreen({ errors, onFieldFocus, className = "" }: { errors: Array<{ field: string; message: string }>; onFieldFocus?: (field: string) => void; className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center min-h-[60vh] px-6 text-center animate-fadeIn ${className}`} role="alert" aria-live="assertive">
      <div className="w-24 h-24 mb-6 text-orange-400/60"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2"><rect x="20" y="25" width="60" height="50" rx="6" opacity="0.15" /><path d="M42 45 L48 51 L58 39" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.3" /></svg></div>
      <span className="text-6xl font-black text-orange-400/80 mb-2">422</span>
      <h2 className="text-2xl font-bold mb-3">Validation Failed</h2>
      <p className="text-sm text-white/50 max-w-md mb-6">Please fix the following issues:</p>
      <div className="w-full max-w-md space-y-2 text-left">
        {errors.map((err, i) => (
          <button key={i} onClick={() => onFieldFocus?.(err.field)} className="w-full flex items-center gap-3 p-3 rounded-xl bg-red-500/5 border border-red-500/10 hover:bg-red-500/10 transition-all text-left">
            <span className="text-red-400 text-xs font-mono">{err.field}</span>
            <span className="text-white/60 text-sm">{err.message}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// --- Unknown Error (fallback) ---
export function UnknownErrorScreen({ errorId, onRetry, onGoHome, className = "" }: { errorId?: string; onRetry?: () => void; onGoHome?: () => void; className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center min-h-[60vh] px-6 text-center animate-fadeIn ${className}`} role="alert" aria-live="assertive">
      <div className="w-24 h-24 mb-6 text-gray-400/60"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="50" cy="50" r="40" opacity="0.12" /><path d="M35 40 Q50 30 65 40 Q50 50 35 40Z" opacity="0.15" /><circle cx="40" cy="42" r="2" fill="currentColor" opacity="0.3" /><circle cx="60" cy="42" r="2" fill="currentColor" opacity="0.3" /></svg></div>
      <h2 className="text-2xl font-bold mb-3">Something Unexpected Happened</h2>
      <p className="text-sm text-white/50 max-w-md mb-6">An unexpected error occurred. Our team has been notified.</p>
      {errorId && <p className="text-xs text-white/30 font-mono mb-6">Reference: {errorId}</p>}
      <div className="flex gap-3">
        {onRetry && <button onClick={onRetry} className="px-6 py-2.5 rounded-xl bg-[var(--color-accent,#c9a227)] text-[var(--color-primary,#1a1a2e)] font-semibold text-sm hover:opacity-90 transition-all">Retry</button>}
        {onGoHome && <button onClick={onGoHome} className="px-6 py-2.5 rounded-xl border border-white/10 text-white/70 font-medium text-sm hover:bg-white/5 transition-all">Go Home</button>}
      </div>
    </div>
  );
}
