import uuid
import time
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, JSONResponse, RedirectResponse
from fastapi.exceptions import RequestValidationError

_security_logger = logging.getLogger("pcm.security")

from app.api.router import api_router
from app.core.audit_batch_processor import get_audit_batch_processor
from app.core.config import get_settings
from app.core.performance import get_performance_monitor
from app.core.prometheus_metrics import observe_request
from app.core.resilience import get_resilience_controller
from app.core.rate_limiter import install_rate_limiter, stop_cleanup_task
from app.database.bootstrap import initialize_database
from app.database.session import engine
from app.core.logging import setup_logging, get_logger, set_correlation_id, reset_correlation_id
from app.services.mqtt_sensor_service import mqtt_manager

settings = get_settings()
setup_logging(settings.environment == "development" and "DEBUG" or "INFO")
logger = get_logger("gifip.main")
performance_monitor = get_performance_monitor()
audit_batch_processor = get_audit_batch_processor()
resilience_controller = get_resilience_controller()


# ─── LIFESPAN (must be defined BEFORE FastAPI app) ────────────────────────
import asyncio as _asyncio
import logging as _logging
from datetime import datetime, timezone

_digest_task: _asyncio.Task | None = None


async def _daily_security_digest_loop():
    """Background task that sends the security digest at the configured hour."""
    from app.services.security_email_digest import send_security_digest
    _log = _logging.getLogger("pcm.security.digest")
    _log.info("Security digest scheduler started")
    while True:
        now = datetime.now(timezone.utc)
        target_hour = settings.security_digest_hour_utc
        # Calculate seconds until next target hour
        if now.hour >= target_hour:
            # Tomorrow
            target = now.replace(hour=target_hour, minute=0, second=0, microsecond=0)
            target = target.replace(day=target.day + 1)
        else:
            target = now.replace(hour=target_hour, minute=0, second=0, microsecond=0)
        wait_seconds = (target - now).total_seconds()
        _log.info("Security digest scheduled in %.0f seconds (at %02d:00 UTC)", wait_seconds, target_hour)
        # Use short sleep intervals for responsive cancellation
        while (datetime.now(timezone.utc) - target).total_seconds() < 0:
            await _asyncio.sleep(min(60, wait_seconds))
            wait_seconds = (target - datetime.now(timezone.utc)).total_seconds()
        try:
            await _asyncio.to_thread(send_security_digest, settings)
        except Exception:
            _log.exception("Security digest failed")


@asynccontextmanager
async def lifespan(application: FastAPI):
    """Application lifespan: startup and shutdown in one handler."""
    global _digest_task
    # --- startup ---
    await audit_batch_processor.start()
    if settings.auto_initialize_db:
        await initialize_database(engine)
    if settings.mqtt_broker_url and settings.mqtt_topic:
        mqtt_manager.start(
            broker_url=settings.mqtt_broker_url,
            topic=settings.mqtt_topic,
            username=settings.mqtt_username,
            password=settings.mqtt_password,
            tls_enabled=settings.mqtt_tls_enabled,
        )
    # Start daily security digest scheduler
    if settings.security_admin_emails:
        _digest_task = _asyncio.create_task(_daily_security_digest_loop())
        logger.info("Daily security digest scheduler started")
    # Run digest once immediately on startup
    if settings.security_admin_emails and settings.smtp_host:
        try:
            await _asyncio.to_thread(send_security_digest, settings)
        except Exception:
            logger.debug("Initial security digest skipped")
    yield
    # --- shutdown ---
    if _digest_task and not _digest_task.done():
        _digest_task.cancel()
        try:
            await _digest_task
        except _asyncio.CancelledError:
            pass
    mqtt_manager.stop()
    await audit_batch_processor.stop()
    stop_cleanup_task()


# ─── APP ──────────────────────────────────────────────────────────────────
app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
    description=(
        "Global Infrastructure Failure Intelligence Platform (GIFIP) backend for "
        "corrosion prediction and infrastructure risk intelligence."
    ),
)

# Correlation ID Middleware
@app.middleware("http")
async def correlation_id_middleware(request: Request, call_next):
    correlation_id = request.headers.get("X-Correlation-ID", str(uuid.uuid4()))
    request.state.correlation_id = correlation_id
    correlation_token = set_correlation_id(correlation_id)

    start_time = time.perf_counter()
    response: Response | None = None
    status_code = 500
    admitted = False
    shed_reason: str | None = None
    try:
        admitted, shed_reason = resilience_controller.admit(path=request.url.path)
        if not admitted:
            status_code = 503
            response = JSONResponse(
                status_code=status_code,
                content={
                    "detail": {
                        "code": "request_shed",
                        "reason": shed_reason or "overload",
                        "message": "Request was shed by resilience controls; retry shortly.",
                    }
                },
            )
            response.headers["Retry-After"] = str(settings.resilience_retry_after_seconds)
            return response

        response = await call_next(request)
        status_code = response.status_code
        return response
    finally:
        process_time = (time.perf_counter() - start_time) * 1000

        if admitted:
            resilience_controller.release(
                path=request.url.path,
                status_code=status_code,
                latency_ms=process_time,
            )

        performance_monitor.record_request(
            method=request.method,
            path=request.url.path,
            status_code=status_code,
            latency_ms=process_time,
        )
        if settings.prometheus_metrics_enabled:
            route = request.scope.get("route")
            route_path = getattr(route, "path", request.url.path)
            observe_request(
                method=request.method,
                path=route_path,
                status_code=status_code,
                latency_ms=process_time,
            )

        if response is not None:
            response.headers["X-Correlation-ID"] = correlation_id
            response.headers["X-Process-Time-Ms"] = f"{process_time:.2f}"

        logger.info(
            "Handled request",
            extra={
                "method": request.method,
                "path": request.url.path,
                "status_code": status_code,
                "duration_ms": process_time,
                "request_shed": not admitted,
                "shed_reason": shed_reason,
            },
        )
        reset_correlation_id(correlation_token)

# SECURITY: Global Exception Handlers — NEVER leak internal details to clients
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    correlation_id = getattr(request.state, "correlation_id", "unknown")
    # SECURITY: Log full error internally with exc_info for traceback
    logger.error(
        "Unhandled exception: %s: %s", type(exc).__name__, exc,
        exc_info=True,
        extra={"correlation_id": correlation_id, "path": request.url.path},
    )
    _security_logger.warning(
        "UNHANDLED exc=%s path=%s correlation=%s",
        type(exc).__name__, request.url.path, correlation_id,
    )
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal Server Error",
            "correlation_id": correlation_id,
            "message": "An unexpected error occurred. Please contact support with the correlation ID."
        }
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """SECURITY: Return safe validation errors without leaking schema internals."""
    return JSONResponse(
        status_code=422,
        content={
            "detail": "Validation error",
            "message": "The request contains invalid parameters."
        }
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """SECURITY: Ensure HTTP exceptions never leak internal details.
    
    Preserves structured dict details (used by OAuth endpoints) but sanitizes
    string details that may contain internal error messages.
    """
    # Preserve dict details as-is (used by OAuth and structured error responses)
    if isinstance(exc.detail, dict):
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})
    # For string details, sanitize internal-looking messages
    safe_detail = str(exc.detail)
    _dangerous_markers = ["traceback", "stack trace", "file ", "/app/", "/usr/", "sql", "connection refused", "psycopg", "asyncpg", "traceback:"]
    if any(marker in safe_detail.lower() for marker in _dangerous_markers):
        safe_detail = "An error occurred processing your request."
    return JSONResponse(status_code=exc.status_code, content={"detail": safe_detail})

# Allow local frontend origins to call the API in browser-based development.
# SECURITY: HTTPS redirect middleware (only in production)
@app.middleware("http")
async def https_redirect_middleware(request: Request, call_next):
    """Redirect HTTP to HTTPS in production. No-op in development."""
    if settings.environment in ("production", "staging"):
        # Check X-Forwarded-Proto header (set by reverse proxy/load balancer)
        forwarded_proto = request.headers.get("x-forwarded-proto", "")
        if forwarded_proto == "http":
            https_url = request.url.replace(scheme="https")
            return RedirectResponse(url=str(https_url), status_code=301)
    return await call_next(request)

# SECURITY: CORS — explicit methods/headers in production, permissive in development
if settings.environment in ("production", "staging"):
    _cors_methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
    _cors_headers = [
        "Authorization", "Content-Type", "Accept", "Origin",
        "X-Requested-With", "X-Correlation-ID", "X-Tenant-ID",
        "Cache-Control", "Pragma",
    ]
else:
    _cors_methods = ["*"]
    _cors_headers = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://localhost:3000",
        "https://127.0.0.1:3000",
        "http://localhost:3456",
        "http://127.0.0.1:3456",
    ],
    # SECURITY: Tightened regex — only match specific known frontend ports, not arbitrary ports.
    # Prevents malicious local apps on random ports from making credentialed requests.
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1|\[::1\])(:3000|:3456|:5173|:8080)$",
    allow_credentials=True,
    allow_methods=_cors_methods,
    allow_headers=_cors_headers,
)

# Log CORS configuration on startup for diagnosability
_cors_origins_log = ["http://localhost:3000", "http://127.0.0.1:3000", "https://localhost:3000", "https://127.0.0.1:3000", "http://localhost:3456", "http://127.0.0.1:3456"]
logger.info(
    f"[CORS] Environment={settings.environment} | "
    f"Origins={_cors_origins_log} | "
    f"Regex={True} | Methods={_cors_methods[0]} | Headers={_cors_headers[0]} | Credentials=True"
)

app.include_router(api_router, prefix=settings.api_v1_prefix)

# Install rate limiting middleware
install_rate_limiter(app)


# SECURITY: HSTS preload-list ready, CSP strict, CORS hardened in production
@app.middleware("http")
async def security_headers_middleware(request, call_next):
    """SECURITY: Comprehensive security headers for all responses.
    
    Production headers follow OWASP Top 10 recommendations and are
    HSTS preload-list ready for submission to hstspreload.org.
    """
    response: Response = await call_next(request)
    path = request.url.path
    
    # Skip headers for health checks
    if path in ("/", "/health") or path.startswith("/api/v1/health"):
        return response
    
    # ── Core security headers (all environments) ──
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "geolocation=(), camera=(), microphone=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=(), ambient-light-sensor=(), autoplay=(), battery=(), display-capture=(), encrypted-media=(), gamepad=(), keyboard-map=(), midi=(), picture-in-picture=(), speaker=(), sync-xhr=(), web-share=(), xr-spatial-tracking=())")
    # Prevent MIME type sniffing beyond X-Content-Type-Options
    response.headers.setdefault("X-DNS-Prefetch-Control", "off")
    # Prevent browsers from CORS prefetching
    response.headers.setdefault("X-Permitted-Cross-Domain-Policies", "none")
    # SECURITY: Explicitly disable legacy XSS filter (can introduce vulnerabilities)
    response.headers.setdefault("X-XSS-Protection", "0")
    
    # ── Cross-Origin Isolation (production only) ──
    if settings.environment in ("production", "staging"):
        response.headers.setdefault("Cross-Origin-Embedder-Policy", "require-corp")
        response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
        response.headers.setdefault("Cross-Origin-Resource-Policy", "cross-origin")
    
    # ── Content Security Policy ──
    if settings.environment in ("production", "staging"):
        # Strict CSP for API responses — no scripts, no frames, no objects
        csp_directives = [
            "default-src 'none'",
            "frame-ancestors 'none'",
            "base-uri 'none'",
            "form-action 'none'",
            "frame-src 'none'",
            "object-src 'none'",
            "plugin-types 'none'",
            "upgrade-insecure-requests",
            # Allow font loading from Google Fonts (common need)
            "font-src 'self' https://fonts.gstatic.com",
            # Allow img from self and data URIs for embedded logos
            "img-src 'self' data: blob:",
            # API connections only to self
            "connect-src 'self'",
            # No inline scripts in production
            "script-src 'none'",
            # No inline styles in production
            "style-src 'self'",
        ]
        response.headers.setdefault("Content-Security-Policy", "; ".join(csp_directives))
    else:
        # Development: permissive for local assets
        response.headers.setdefault(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
            "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
            "connect-src 'self' ws: wss: http: https:; font-src 'self' https://fonts.gstatic.com"
        )
    
    # ── HSTS — HSTS preload list ready ──
    # max-age=63072000 = 2 years (required for hstspreload.org submission)
    # includeSubDomains = applies to all subdomains
    # preload = eligible for browser preload lists
    if settings.environment in ("production", "staging"):
        response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains; preload"
    
    return response


@app.get("/", tags=["root"])
def read_root() -> dict[str, str]:
    return {
        "service": settings.app_name,
        "version": settings.app_version,
        "status": "running",
    }
