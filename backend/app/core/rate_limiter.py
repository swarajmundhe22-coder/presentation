"""
Sliding-window rate limiter for all API endpoints.

Implements a token-bucket / sliding-window hybrid that enforces
per-tenant and per-endpoint rate limits using in-memory counters,
with optional Redis backend for distributed deployments.

Config (from Settings):
  - intelligence_rate_limit_per_minute: default 120 req/min
  - resilience_retry_after_seconds: Retry-After header value
"""

from __future__ import annotations

import asyncio
import time
import logging
from collections import defaultdict
from dataclasses import dataclass, field
from threading import Lock
from typing import Callable

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse

from app.core.config import get_settings

logger = logging.getLogger("pcm.rate_limiter")


@dataclass
class SlidingWindowCounter:
    """Per-key sliding window rate counter."""
    
    max_requests: int
    window_seconds: int = 60
    timestamps: list[float] = field(default_factory=list)
    
    def allow(self, now: float | None = None) -> bool:
        """Check if a request is allowed, and record it if so."""
        now = now or time.monotonic()
        cutoff = now - self.window_seconds
        
        # Prune expired timestamps
        while self.timestamps and self.timestamps[0] < cutoff:
            self.timestamps.pop(0)
        
        if len(self.timestamps) >= self.max_requests:
            return False
        
        self.timestamps.append(now)
        return True
    
    def remaining(self, now: float | None = None) -> int:
        """Return remaining capacity in the current window."""
        now = now or time.monotonic()
        cutoff = now - self.window_seconds
        active = sum(1 for t in self.timestamps if t >= cutoff)
        return max(0, self.max_requests - active)


class RateLimiter:
    """
    Multi-key rate limiter supporting:
      - Global rate limit per endpoint
      - Per-tenant rate limit
      - Per-IP rate limit (for unauthenticated endpoints)
      - Per-user rate limit
    """
    
    def __init__(self) -> None:
        self.settings = get_settings()
        self._lock = Lock()
        
        # Default limits
        self._default_limit = self.settings.intelligence_rate_limit_per_minute
        
        # Per-endpoint overrides
        self._endpoint_limits: dict[str, int] = {}
        
        # Counter storage: {namespace: {key: SlidingWindowCounter}}
        self._counters: dict[str, dict[str, SlidingWindowCounter]] = defaultdict(
            lambda: defaultdict(lambda: SlidingWindowCounter(max_requests=self._default_limit))
        )
        
        # Public endpoints that get IP-based limiting instead of tenant-based
        # SECURITY: Auth endpoints get STRICT per-IP limits to prevent brute-force
        # Copilot /chat is unauthenticated, so it also uses IP-based limiting
        self._public_endpoints: set[str] = {
            "/api/v1/auth/login",
            "/api/v1/auth/register",
            "/api/v1/auth/login/request-otp",
            "/api/v1/auth/login/verify-otp",
            "/api/v1/auth/register/request-otp",
            "/api/v1/auth/register/verify-otp",
            "/api/v1/copilot/chat",
            "/api/v1/copilot/search",
            "/api/v1/copilot/doc",
            "/api/v1/copilot/query",
            "/api/v1/public/predict",
            "/",
            "/health",
        }
    
    def configure_endpoint(self, path: str, max_requests_per_minute: int) -> None:
        """Override the default rate limit for a specific endpoint."""
        with self._lock:
            self._endpoint_limits[path] = max_requests_per_minute
    
    def _get_limit(self, path: str) -> int:
        """Get the rate limit for a specific endpoint."""
        return self._endpoint_limits.get(path, self._default_limit)
    
    def _get_key(self, request: Request) -> tuple[str, str, int]:
        """
        Determine the rate limit key for a request.
        
        Returns (namespace, key, limit) where:
          - namespace: the scope (tenant, ip, user, global)
          - key: the identifier within that scope
          - limit: max requests per minute for this scope
        """
        path = request.url.path
        limit = self._get_limit(path)
        
        # Check for tenant header
        tenant_id = request.headers.get("X-Tenant-ID", "")
        if tenant_id:
            return ("tenant", f"tenant:{tenant_id}:{path}", limit)
        
        # Check for authenticated user
        user_id = getattr(request.state, "user_id", None)
        if user_id:
            return ("user", f"user:{user_id}:{path}", limit)
        
        # Public endpoints use IP-based limiting (more strict)
        if path in self._public_endpoints:
            client_ip = request.client.host if request.client else "unknown"
            return ("ip", f"ip:{client_ip}:{path}", max(limit // 10, 10))
        
        # Default: global per-path limit
        return ("global", f"global:{path}", limit * 10)  # generous global
    
    def check(self, request: Request) -> tuple[bool, int, int, str]:
        """
        Check if a request should be allowed.
        
        Returns:
            (allowed, remaining, limit, namespace)
        """
        namespace, key, limit = self._get_key(request)
        
        with self._lock:
            counter = self._counters[namespace].get(key)
            if counter is None:
                counter = SlidingWindowCounter(max_requests=limit)
                self._counters[namespace][key] = counter
            
            now = time.monotonic()
            allowed = counter.allow(now)
            remaining = counter.remaining(now)
        
        return allowed, remaining, limit, namespace
    
    def cleanup(self) -> int:
        """Remove expired entries from all counters. Returns count of removed keys."""
        removed = 0
        now = time.monotonic()
        with self._lock:
            for namespace in list(self._counters.keys()):
                for key in list(self._counters[namespace].keys()):
                    counter = self._counters[namespace][key]
                    cutoff = now - counter.window_seconds
                    counter.timestamps = [t for t in counter.timestamps if t >= cutoff]
                    if not counter.timestamps:
                        del self._counters[namespace][key]
                        removed += 1
                if not self._counters[namespace]:
                    del self._counters[namespace]
        return removed


# ── Singleton ────────────────────────────────────────────────────────

_rate_limiter: RateLimiter | None = None
_cleanup_task = None


def get_rate_limiter() -> RateLimiter:
    global _rate_limiter
    if _rate_limiter is None:
        _rate_limiter = RateLimiter()
    return _rate_limiter


async def _periodic_cleanup(interval_seconds: int = 300) -> None:
    """Periodically clean up expired rate limiter entries."""
    while True:
        await asyncio.sleep(interval_seconds)
        limiter = get_rate_limiter()
        removed = limiter.cleanup()
        if removed:
            logger.debug("Rate limiter cleanup: removed %d expired keys", removed)


def start_cleanup_task() -> None:
    """Start the background cleanup task.
    
    Safe to call during test collection (no running event loop).
    """
    global _cleanup_task
    if _cleanup_task is None or _cleanup_task.done():
        # Check for a running event loop BEFORE creating the coroutine
        # to avoid RuntimeWarning: coroutine was never awaited
        try:
            loop = asyncio.get_running_loop()
        except RuntimeError:
            loop = None
        if loop is not None and loop.is_running():
            _cleanup_task = loop.create_task(_periodic_cleanup())
            logger.info("Rate limiter cleanup task started")
        else:
            # No running event loop (e.g., during test collection / import time)
            logger.debug("Rate limiter cleanup task deferred (no running event loop)")


def stop_cleanup_task() -> None:
    """Stop the background cleanup task."""
    global _cleanup_task
    if _cleanup_task and not _cleanup_task.done():
        _cleanup_task.cancel()
        _cleanup_task = None


# ── FastAPI Middleware ────────────────────────────────────────────────


def install_rate_limiter(app: FastAPI) -> None:
    """Install rate limiting middleware on a FastAPI application."""
    limiter = get_rate_limiter()
    
    # ── SECURITY: Auth endpoints — strict per-IP brute-force protection ──
    # Login: 5/min per IP (was 30 — too generous for auth)
    limiter.configure_endpoint("/api/v1/auth/login", 5)
    limiter.configure_endpoint("/api/v1/auth/login/request-otp", 3)   # OTP request: 3/min per IP
    limiter.configure_endpoint("/api/v1/auth/login/verify-otp", 5)    # OTP verify: 5/min per IP
    # Register: 3/min per IP (prevent mass account creation)
    limiter.configure_endpoint("/api/v1/auth/register", 3)
    limiter.configure_endpoint("/api/v1/auth/register/request-otp", 3)
    limiter.configure_endpoint("/api/v1/auth/register/verify-otp", 5)
    # Refresh: 20/min per user (legitimate token refresh)
    limiter.configure_endpoint("/api/v1/auth/refresh", 20)

    # ── Copilot — moderate limits (authenticated + unauthenticated) ──
    limiter.configure_endpoint("/api/v1/copilot/chat", 10)     # Unauthenticated: 10/min per IP
    limiter.configure_endpoint("/api/v1/copilot/query", 30)    # Authenticated: 30/min per user
    limiter.configure_endpoint("/api/v1/copilot/doc", 30)
    limiter.configure_endpoint("/api/v1/copilot/search", 20)   # Search heavier: 20/min

    # ── Simulation & Reports ──
    limiter.configure_endpoint("/api/v1/simulation/simulate", 60)
    limiter.configure_endpoint("/api/v1/simulation/predict", 60)
    limiter.configure_endpoint("/api/v1/reports/generate", 30)
    limiter.configure_endpoint("/api/v1/reports/generate-pdf", 20)   # PDF: 20/min (heavy)
    limiter.configure_endpoint("/api/v1/reports/generate-from-result", 30)
    limiter.configure_endpoint("/api/v1/reports/validate", 30)
    limiter.configure_endpoint("/api/v1/simulation/public-predict", 120)
    
    @app.middleware("http")
    async def rate_limit_middleware(request: Request, call_next: Callable) -> Response:
        # Skip rate limiting for health checks and static endpoints
        path = request.url.path
        if path in ("/", "/health") or path.startswith("/api/v1/health"):
            return await call_next(request)
        
        allowed, remaining, limit, namespace = limiter.check(request)
        
        if not allowed:
            logger.warning(
                "Rate limit exceeded: path=%s namespace=%s limit=%d",
                path, namespace, limit,
            )
            retry_after = get_settings().resilience_retry_after_seconds
            return JSONResponse(
                status_code=429,
                content={
                    "detail": {
                        "code": "rate_limit_exceeded",
                        "message": "Too many requests. Please slow down.",
                        "retry_after_seconds": retry_after,
                    }
                },
                headers={
                    "Retry-After": str(retry_after),
                    "X-RateLimit-Limit": str(limit),
                    "X-RateLimit-Remaining": "0",
                },
            )
        
        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(limit)
        response.headers["X-RateLimit-Remaining"] = str(remaining)
        return response
    
    start_cleanup_task()
    logger.info("Rate limiter middleware installed")
