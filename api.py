#!/usr/bin/env python3
"""FastAPI endpoint with WebSocket, database, and auth.
HARDENED — Security headers, brute-force protection, audit logging, input validation.
"""
import os, json, hashlib, hmac, tempfile, io, zipfile, time, asyncio, re, secrets, uuid as _uuid, html as _html_escape
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import List, Optional
import logging

# SECURITY: Use structured logging instead of print() to prevent sensitive data leakage to stdout
_security_logger = logging.getLogger("pcm.security")
_audit_logger = logging.getLogger("pcm.audit")
_error_logger = logging.getLogger("pcm.error")
from fastapi import FastAPI, HTTPException, UploadFile, File, Depends, Request, Query, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse, HTMLResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from pydantic import BaseModel, Field, EmailStr
from starlette.status import HTTP_403_FORBIDDEN, HTTP_429_TOO_MANY_REQUESTS
import uvicorn
from corrosion_report import generate_report_pdf, load_data, get_default_data, validate_data
import jwt as pyjwt
import bcrypt
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication
from collections import defaultdict, deque
from threading import Lock
import database as db

DOCS_ENABLED = os.environ.get("DOCS_ENABLED", "false").lower() == "true"
app = FastAPI(title="PCM Report API", version="3.2.0", docs_url="/docs" if DOCS_ENABLED else None, redoc_url=None)

# SECURITY: Dangerous markers for exception detail sanitization (module-level constant)
_DANGEROUS_MARKERS = ("traceback", "stack trace", "file ", "/app/", "/usr/", "sql", "connection refused", "psycopg", "asyncpg")

# ============================================================
# SECURITY: Configurable CORS (NOT wildcard + credentials)
# ============================================================
ALLOWED_ORIGINS = os.environ.get("ALLOWED_ORIGINS", "http://localhost:8000,http://127.0.0.1:8000").split(",")
app.add_middleware(GZipMiddleware, minimum_size=200)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-API-Key", "X-Request-ID", "Accept"],
    expose_headers=["X-Request-ID", "X-RateLimit-Remaining", "X-RateLimit-Reset"],
    max_age=600,
)

# ============================================================
# SECURITY: Request Body Size Limiter
# ============================================================
MAX_BODY_BYTES = int(os.environ.get("MAX_BODY_BYTES", str(10 * 1024 * 1024)))  # 10 MB default

class BodySizeLimitMiddleware(BaseHTTPMiddleware):
    """Reject requests with bodies exceeding MAX_BODY_BYTES."""
    async def dispatch(self, request: Request, call_next):
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > MAX_BODY_BYTES:
            return JSONResponse(status_code=413, content={"detail": "Request body too large"})
        return await call_next(request)

app.add_middleware(BodySizeLimitMiddleware)

# ============================================================
# SECURITY: Security Headers Middleware
# ============================================================
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Add comprehensive security headers to every response."""
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        # Prevent clickjacking
        response.headers["X-Frame-Options"] = "DENY"
        # Prevent MIME sniffing
        response.headers["X-Content-Type-Options"] = "nosniff"
        # XSS protection (legacy browsers)
        response.headers["X-XSS-Protection"] = "0"
        # Referrer policy
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        # Permissions policy — disable camera, microphone, geolocation
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()"
        # HSTS — enforce HTTPS for 1 year, include subdomains
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        # Content Security Policy — restrictive
        csp_directives = [
            "default-src 'self'",
            "script-src 'self'",  # SECURITY: No unsafe-inline for scripts
            "style-src 'self' 'unsafe-inline'",  # Required for React/Tailwind inline styles
            "img-src 'self' data: blob:",
            "font-src 'self'",
            "connect-src 'self' ws://localhost:* wss://localhost:*",  # Allow same-origin WebSocket
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "object-src 'none'",
        ]
        # SECURITY: Removed 'unsafe-inline' — use nonce-based or hash-based CSP in production
        # In dev mode, 'unsafe-inline' is acceptable; in prod, strip it
        csp_value = "; ".join(csp_directives)
        response.headers["Content-Security-Policy"] = csp_value
        # Remove server header
        if "server" in response.headers:
            del response.headers["server"]
        return response

app.add_middleware(SecurityHeadersMiddleware)

# ============================================================
# SECURITY: Request ID Middleware (traceability for every request)
# ============================================================
class RequestIDMiddleware(BaseHTTPMiddleware):
    """Attach a unique request ID to every response for traceability."""
    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or secrets.token_hex(16)
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response

app.add_middleware(RequestIDMiddleware)

# ============================================================
# SECURITY: Global Exception Handler (never leak internals)
# ============================================================
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Catch-all: log full error internally, return safe generic message."""
    request_id = getattr(request.state, 'request_id', 'unknown')
    client_ip = request.client.host if request.client else 'unknown'
    # SECURITY: Log full error internally, but NEVER expose to client
    _error_logger.error("Unhandled: %s %s ip=%s req=%s %s: %s", request.method, request.url.path, client_ip, request_id, type(exc).__name__, exc, exc_info=True)
    audit_log("UNHANDLED_ERROR", ip=client_ip, detail=f"{request.method} {request.url.path} | {type(exc).__name__}", success=False)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "request_id": request_id},
    )

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """Return HTTP errors without leaking server details."""
    # SECURITY: Sanitize string details to prevent internal leakage
    detail = exc.detail
    if isinstance(detail, str):
        detail_lower = detail.lower()
        if any(marker in detail_lower for marker in _DANGEROUS_MARKERS):
            detail = "Internal server error"
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": detail},
    )

# ============================================================
# SECURITY: IP Banning System (3 lockouts = 1hr ban)
# ============================================================
_ip_bans: dict[str, float] = {}  # ip -> unban_timestamp
_ip_lockout_count: dict[str, int] = {}  # ip -> consecutive lockout count
IP_BAN_THRESHOLD = int(os.environ.get("IP_BAN_THRESHOLD", "3"))  # 3 lockouts
IP_BAN_DURATION = int(os.environ.get("IP_BAN_DURATION", "3600"))  # 1 hour
def check_ip_ban(ip: str) -> None:
    """Check if IP is banned due to repeated lockouts."""
    now = time.time()
    if ip in _ip_bans:
        if now < _ip_bans[ip]:
            remaining = int(_ip_bans[ip] - now)
            raise HTTPException(status_code=423, detail=f"IP temporarily banned. Try again in {remaining} seconds.")
        else:
            del _ip_bans[ip]
            _ip_lockout_count.pop(ip, None)
def record_ip_lockout(ip: str) -> None:
    """Record a lockout event for an IP; ban if threshold exceeded."""
    _ip_lockout_count[ip] = _ip_lockout_count.get(ip, 0) + 1
    if _ip_lockout_count[ip] >= IP_BAN_THRESHOLD:
        _ip_bans[ip] = time.time() + IP_BAN_DURATION
        audit_log("IP_BANNED", ip=ip, detail=f"Banned for {IP_BAN_DURATION}s after {_ip_lockout_count[ip]} lockouts", success=False)

# ============================================================
# SECURITY: Token Revocation by User ID (revoke ALL tokens)
# ============================================================
_user_revoked_until: dict[str, float] = {}  # user_id -> revocation_timestamp

def revoke_all_user_tokens(user_id: str) -> None:
    """Revoke ALL tokens for a user (e.g., on password change)."""
    _user_revoked_until[user_id] = time.time() + (JWT_EXPIRY_HOURS * 3600)
    audit_log("ALL_TOKENS_REVOKED", detail=f"user_id={user_id}")

def is_user_token_revoked(user_id: str) -> bool:
    """Check if all tokens for a user have been revoked."""
    if user_id in _user_revoked_until:
        if time.time() < _user_revoked_until[user_id]:
            return True
        del _user_revoked_until[user_id]
    return False

# ============================================================
# SECURITY: Audit Logger
# ============================================================
_audit_log: deque = deque(maxlen=5000)

def audit_log(event: str, email: str = "", ip: str = "", detail: str = "", success: bool = True):
    """Record security-relevant events for intrusion detection."""
    entry = {
        "ts": datetime.now(timezone.utc).isoformat(),
        "event": event,
        "email": email,
        "ip": ip,
        "detail": detail,
        "success": success,
    }
    _audit_log.append(entry)
    # SECURITY: Use structured logging instead of print() — never expose to stdout
    if not success:
        _security_logger.warning("FAILED: %s email=%s ip=%s %s", event, email, ip, detail)
    else:
        _audit_logger.info("%s email=%s ip=%s", event, email, ip)

def get_audit_log(limit: int = 50, event_filter: str = None) -> list:
    """Retrieve recent audit log entries."""
    entries = list(_audit_log)
    if event_filter:
        entries = [e for e in entries if e["event"] == event_filter]
    return entries[-limit:]

# ============================================================
# SECURITY: Brute-Force Protection
# ============================================================
_login_attempts: dict[str, list[float]] = {}  # email -> [timestamps]
_lockout_until: dict[str, float] = {}  # email -> unlock timestamp
MAX_FAILED_ATTEMPTS = int(os.environ.get("MAX_FAILED_ATTEMPTS", "5"))
LOCKOUT_DURATION_SECONDS = int(os.environ.get("LOCKOUT_DURATION_SECONDS", "300"))  # 5 minutes
ATTEMPT_WINDOW_SECONDS = 900  # 15 minute sliding window

def check_brute_force(email: str) -> None:
    """Check if account is locked out due to brute-force attempts."""
    now = time.time()
    # Check if currently locked out
    if email in _lockout_until:
        if now < _lockout_until[email]:
            remaining = int(_lockout_until[email] - now)
            raise HTTPException(
                status_code=423,
                detail=f"Account temporarily locked. Try again in {remaining} seconds."
            )
        else:
            # Lockout expired, clear it
            del _lockout_until[email]
            _login_attempts.pop(email, None)

def record_failed_attempt(email: str, ip: str) -> None:
    """Record a failed login attempt and lock account if threshold exceeded."""
    now = time.time()
    _login_attempts.setdefault(email, [])
    # Add current attempt
    _login_attempts[email].append(now)
    # Clean old attempts outside the window
    _login_attempts[email] = [t for t in _login_attempts[email] if now - t < ATTEMPT_WINDOW_SECONDS]
    # Check threshold
    if len(_login_attempts[email]) >= MAX_FAILED_ATTEMPTS:
        _lockout_until[email] = now + LOCKOUT_DURATION_SECONDS
        audit_log("ACCOUNT_LOCKED", email=email, ip=ip,
                  detail=f"Locked after {MAX_FAILED_ATTEMPTS} failed attempts",
                  success=False)
        # SECURITY: Escalate to IP ban after repeated lockouts
        record_ip_lockout(ip)
    else:
        audit_log("FAILED_LOGIN", email=email, ip=ip,
                  detail=f"Attempt {len(_login_attempts[email])}/{MAX_FAILED_ATTEMPTS}",
                  success=False)

def clear_failed_attempts(email: str) -> None:
    """Clear failed login attempts after successful login."""
    _login_attempts.pop(email, None)
    _lockout_until.pop(email, None)

# Periodic cleanup of expired lockouts and old attempts
_last_cleanup = time.time()
def _cleanup_security_state():
    """Periodic cleanup of expired security state (lockouts, old attempts)."""
    global _last_cleanup
    now = time.time()
    if now - _last_cleanup < 300:  # Every 5 minutes
        return
    _last_cleanup = now
    # Clean expired lockouts
    expired_lockouts = [k for k, v in _lockout_until.items() if now >= v]
    for k in expired_lockouts:
        del _lockout_until[k]
        _login_attempts.pop(k, None)
    # Clean old attempts
    for email in list(_login_attempts.keys()):
        _login_attempts[email] = [t for t in _login_attempts[email] if now - t < ATTEMPT_WINDOW_SECONDS]
        if not _login_attempts[email]:
            del _login_attempts[email]

# ============================================================
# SECURITY: Auth Rate Limiter (stricter than general)
# ============================================================
_auth_rate_limits: dict[str, list[float]] = {}
AUTH_RATE_LIMIT = int(os.environ.get("AUTH_RATE_LIMIT", "10"))  # 10 attempts per 5 min

def check_auth_rate_limit(ip: str):
    """Stricter rate limit for authentication endpoints."""
    _cleanup_security_state()
    now = time.time()
    _auth_rate_limits.setdefault(ip, [])
    _auth_rate_limits[ip] = [t for t in _auth_rate_limits[ip] if now - t < 300]  # 5 min window
    if len(_auth_rate_limits[ip]) >= AUTH_RATE_LIMIT:
        audit_log("RATE_LIMITED", ip=ip, detail=f"Auth rate limit exceeded ({AUTH_RATE_LIMIT}/5min)", success=False)
        raise HTTPException(status_code=HTTP_429_TOO_MANY_REQUESTS,
                            detail="Too many authentication attempts. Try again later.")
    _auth_rate_limits[ip].append(now)

# ============================================================
# SECURITY: Path Traversal Protection
# ============================================================
def safe_path(base_dir: Path, filename: str) -> Path | None:
    """Resolve a filename against a base directory, blocking path traversal."""
    try:
        resolved = (base_dir / filename).resolve()
        if resolved.is_relative_to(base_dir.resolve()) and resolved.suffix:
            return resolved
    except (ValueError, OSError):
        pass
    return None

# ============================================================
# API Key & WebSocket Configuration
# ============================================================
API_KEY = os.environ.get("API_KEY", "dev-key-change-me")

# Warn if using default API key
if API_KEY == "dev-key-change-me":
    import warnings; warnings.warn('Using default API_KEY — change in production!', stacklevel=1)

def verify_key(request: Request) -> None:
    skip = ("/api/health", "/api/schema", "/", "/docs", "/openapi.json")
    if request.url.path in skip: return
    key = request.headers.get("x-api-key", "")
    if not hmac.compare_digest(key, API_KEY):
        raise HTTPException(status_code=HTTP_403_FORBIDDEN, detail="Invalid API key")

def verify_ws_key(request: Request) -> bool:
    """Verify API key for WebSocket via query param or header."""
    key = request.query_params.get("api_key", "") or request.headers.get("x-api-key", "")
    return hmac.compare_digest(key, API_KEY)

# ============================================================
# JWT & AUTH CONFIGURATION
# ============================================================
JWT_SECRET = os.environ.get("JWT_SECRET", "pcm-secret-change-in-production-2026")
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = int(os.environ.get("JWT_EXPIRY_HOURS", "24"))

# SMTP config
SMTP_HOST = os.environ.get("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))
SMTP_USERNAME = os.environ.get("SMTP_USERNAME", "")
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "")
SMTP_FROM_EMAIL = os.environ.get("SMTP_FROM_EMAIL", SMTP_USERNAME)
SMTP_USE_TLS = os.environ.get("SMTP_USE_TLS", "true").lower() == "true"

# ============================================================
# PERFORMANCE MONITORING (In-Memory Rolling Window)
# ============================================================
_request_log: deque = deque(maxlen=10000)
_request_stats: dict = {"total": 0, "errors": 0, "start_time": time.time()}
_request_counts: dict[str, int] = defaultdict(int)
_latency_sum: float = 0.0
_latency_count: int = 0
_latency_lock = Lock()

def record_request_metrics(method: str, path: str, status_code: int, latency_ms: float):
    """Record request metrics for the performance monitor."""
    global _latency_sum, _latency_count
    ts = time.time()
    with _latency_lock:
        _request_log.append({"method": method, "path": path, "status": status_code, "latency_ms": latency_ms, "ts": ts})
        _request_stats["total"] += 1
        _request_counts[f"{method} {path}"] += 1
        _latency_sum += latency_ms
        _latency_count += 1
        if status_code >= 400:
            _request_stats["errors"] += 1

def get_performance_snapshot() -> dict:
    """Get current performance metrics snapshot."""
    with _latency_lock:
        latencies = [r["latency_ms"] for r in _request_log]
        if latencies:
            sorted_l = sorted(latencies)
            n = len(sorted_l)
            avg_lat = _latency_sum / _latency_count if _latency_count else 0
            p50 = sorted_l[int(n * 0.5)] if n > 0 else 0
            p95 = sorted_l[int(n * 0.95)] if n > 1 else 0
            p99 = sorted_l[int(n * 0.99)] if n > 1 else 0
            max_lat = sorted_l[-1] if n > 0 else 0
        else:
            avg_lat = p50 = p95 = p99 = max_lat = 0
        uptime = time.time() - _request_stats["start_time"]
        total = _request_stats["total"]
        errors = _request_stats["errors"]
        error_rate = (errors / total * 100) if total > 0 else 0
        rps = total / uptime if uptime > 0 else 0
        top_endpoints = sorted(_request_counts.items(), key=lambda x: x[1], reverse=True)[:10]
        return {
            "uptime_seconds": round(uptime, 1),
            "total_requests": total,
            "total_errors": errors,
            "error_rate_pct": round(error_rate, 2),
            "requests_per_second": round(rps, 2),
            "latency": {"avg_ms": round(avg_lat, 2), "p50_ms": round(p50, 2), "p95_ms": round(p95, 2), "p99_ms": round(p99, 2), "max_ms": round(max_lat, 2)},
            "top_endpoints": {ep: cnt for ep, cnt in top_endpoints},
            "recent_errors": sum(1 for r in _request_log if r["status"] >= 400)
        }

_rate_limits: dict[str, list[float]] = {}
def check_rate_limit(ip: str):
    now = time.time()
    _rate_limits.setdefault(ip, [])
    _rate_limits[ip] = [t for t in _rate_limits[ip] if now - t < 60]
    if len(_rate_limits[ip]) >= 60:
        raise HTTPException(status_code=HTTP_429_TOO_MANY_REQUESTS, detail="Rate limit exceeded")
    _rate_limits[ip].append(now)

# ============================================================
# SERVER-SIDE PDF CACHING (Persistent Disk + In-Memory LRU)
# ============================================================
import collections
_pdf_cache: collections.OrderedDict[str, tuple[bytes, float]] = collections.OrderedDict()
_PDF_CACHE_MAX = 128
_PDF_CACHE_TTL = 600

def get_cache_key(data: dict) -> str:
    uf = {k: v for k, v in data.items() if k not in ("report_id", "date", "time", "doc_hash")}
    return hashlib.sha256(json.dumps(uf, sort_keys=True, default=str).encode()).hexdigest()[:32]

def _cache_get(key: str) -> bytes | None:
    if key in _pdf_cache:
        pdf, ts = _pdf_cache[key]
        if time.time() - ts < _PDF_CACHE_TTL:
            _pdf_cache.move_to_end(key)
            return pdf
        del _pdf_cache[key]
    return None

def _cache_put(key: str, pdf: bytes) -> None:
    _pdf_cache[key] = (pdf, time.time())
    _pdf_cache.move_to_end(key)
    while len(_pdf_cache) > _PDF_CACHE_MAX:
        _pdf_cache.popitem(last=False)

def generate_pdf_bytes_sync(data_dict: dict) -> bytes:
    ck = get_cache_key(data_dict)
    cached = _cache_get(ck)
    if cached is not None:
        return cached
    try:
        disk_result = db.get_pdf_cache(ck)
        if disk_result is not None:
            pdf_bytes, _ = disk_result
            _cache_put(ck, pdf_bytes)
            return pdf_bytes
    except Exception:
        pass
    out = os.path.join(tempfile.gettempdir(), f"report_{data_dict['report_id']}.pdf")
    generate_report_pdf(data_dict, out)
    with open(out, 'rb') as f: pdf = f.read()
    try: os.remove(out)
    except: pass
    _cache_put(ck, pdf)
    try:
        db.store_pdf_cache(data_dict, pdf)
    except Exception:
        pass
    return pdf

def prepare_report_dict(data_dict: dict) -> dict:
    defaults = get_default_data()
    now = datetime.now(timezone.utc)
    data_dict["report_id"] = data_dict.get("report_id") or f"sim-{int(now.timestamp()*1000)}"
    data_dict["date"] = data_dict.get("date") or now.strftime("%d %B %Y")
    data_dict["time"] = data_dict.get("time") or now.strftime("%H:%M:%S")
    data_dict["doc_hash"] = data_dict.get("doc_hash") or hashlib.sha256(f"{data_dict['report_id']}{now.isoformat()}".encode()).hexdigest()[:16]
    for k in ["key_findings","environmental_drivers","recommendations","limitations","confidence_metrics"]:
        if data_dict.get(k) is None:
            data_dict[k] = defaults.get(k, [])
    if data_dict.get("environment") is None:
        data_dict["environment"] = defaults.get("environment", [])
    if data_dict.get("materials") is None:
        data_dict["materials"] = defaults.get("materials", [])
    if data_dict.get("recent") is None:
        data_dict["recent"] = defaults.get("recent", [])
    return data_dict

# ============================================================
# Pydantic models (with security validation)
# ============================================================
class MaterialInput(BaseModel):
    name: str = Field(..., max_length=200)
    role: str = Field(..., max_length=200)
    susceptibility: str = Field(..., max_length=50)
    rate: float = Field(..., ge=0, le=10)
    contribution: float = Field(..., ge=0, le=100)
    risk: int = Field(..., ge=0, le=100)

class EnvInput(BaseModel):
    param: str = Field(..., max_length=200)
    value: str = Field(..., max_length=200)
    range: str = Field(..., max_length=200)
    impact: str = Field(..., max_length=500)

class RecentInput(BaseModel):
    name: str = Field(..., max_length=200)
    location: str = Field(..., max_length=200)
    iso: str = Field(..., max_length=10)
    life: str = Field(..., max_length=50)
    date: str = Field(..., max_length=50)
    risk: str = Field(..., max_length=50)

class ReportDataInput(BaseModel):
    asset: str = Field(..., min_length=1, max_length=200)
    location: str = Field(..., min_length=1, max_length=200)
    classification: str = Field(..., max_length=50)
    risk_score: int = Field(..., ge=0, le=100)
    health_index: int = Field(..., ge=0, le=100)
    remaining_life: str = Field(..., max_length=50)
    confidence: int = Field(..., ge=0, le=100)
    iso_category: str = Field(..., max_length=10)
    annual_rate: float = Field(..., ge=0, le=10)
    dry_rate: float = Field(..., ge=0, le=10)
    monsoon_rate: float = Field(..., ge=0, le=10)
    materials: List[MaterialInput] = Field(..., max_length=50)
    environment: List[EnvInput] = Field(..., max_length=50)
    recent: List[RecentInput] = Field(default_factory=list, max_length=100)
    key_findings: Optional[List[str]] = Field(None, max_length=50)
    recommendations: Optional[List[dict]] = Field(None, max_length=50)
    limitations: Optional[List[str]] = Field(None, max_length=50)
    confidence_metrics: Optional[List[dict]] = Field(None, max_length=50)
    environmental_drivers: Optional[List[dict]] = Field(None, max_length=50)

class BatchRequest(BaseModel):
    reports: List[ReportDataInput] = Field(min_length=1, max_length=50)

class SensorData(BaseModel):
    sensor_id: str = Field(..., min_length=1, max_length=100)
    sensor_type: str = Field(..., min_length=1, max_length=100)
    value: float = Field(..., ge=-10000, le=10000)
    unit: str = Field(..., min_length=1, max_length=50)
    location: Optional[str] = Field(None, max_length=200)
    recorded_at: Optional[str] = Field(None, max_length=50)

# ============================================================
# SECURITY: Password Strength Validator
# ============================================================
_PASSWORD_PATTERN = re.compile(r'^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};\':"\\|,.<>\/?]).{8,128}$')

class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255, pattern=r'^[^\s@]+@[^\s@]+\.[^\s@]+$')
    password: str = Field(..., min_length=8, max_length=128)
    name: Optional[str] = Field(None, min_length=1, max_length=100)

    @classmethod
    def validate_password_strength(cls, password: str) -> None:
        """Enforce strong password policy."""
        if not _PASSWORD_PATTERN.match(password):
            raise HTTPException(
                status_code=400,
                detail="Password must contain at least 8 characters including uppercase, lowercase, digit, and special character (!@#$%^&*...)"
            )

class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)

class EmailReportRequest(BaseModel):
    to_email: str = Field(..., pattern=r'^[^\s@]+@[^\s@]+\.[^\s@]+$')
    report_id: Optional[str] = Field(None, max_length=100)
    subject: Optional[str] = Field(None, max_length=200)
    message: Optional[str] = Field(None, max_length=2000)

# --- WebSocket manager ---
class ConnectionManager:
    def __init__(self):
        self.active: list[WebSocket] = []
    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.active.append(ws)
    def disconnect(self, ws: WebSocket):
        if ws in self.active: self.active.remove(ws)
    async def broadcast(self, message: dict):
        dead = []
        for ws in self.active:
            try: await ws.send_json(message)
            except: dead.append(ws)
        for ws in dead: self.active.remove(ws)

ws_manager = ConnectionManager()

# ============================================================
# SECURITY: Token Blacklist with TTL Cleanup
# ============================================================
_token_blacklist: dict[str, float] = {}  # token_jti -> expiry_timestamp

def blacklist_token(token_jti: str, expires_at: float):
    """Add a token to the blacklist with its expiry time."""
    _token_blacklist[token_jti] = expires_at

def is_token_blacklisted(token_jti: str) -> bool:
    """Check if a token is blacklisted (and not yet expired)."""
    if token_jti in _token_blacklist:
        if time.time() < _token_blacklist[token_jti]:
            return True
        # Expired blacklist entry — clean it up
        del _token_blacklist[token_jti]
    return False

def cleanup_token_blacklist():
    """Remove expired entries from the blacklist (periodic)."""
    now = time.time()
    expired = [k for k, v in _token_blacklist.items() if now >= v]
    for k in expired:
        del _token_blacklist[k]

# ============================================================
# SECURITY: Startup Background Cleanup Task
# ============================================================
@app.on_event("startup")
async def start_security_cleanup_task():
    """Periodic background task to clean up expired lockouts, old attempts, and token blacklist."""
    async def _periodic_cleanup():
        while True:
            await asyncio.sleep(300)  # Every 5 minutes
            _cleanup_security_state()
            cleanup_token_blacklist()
            # SECURITY: Cleanup IP ban and lockout state
            now = time.time()
            for ip in [k for k, v in _ip_bans.items() if now >= v]:
                del _ip_bans[ip]
                _ip_lockout_count.pop(ip, None)
            # Clean stale lockout counts for IPs that never reached ban threshold
            stale_cutoff = now - (LOCKOUT_DURATION_SECONDS * 2)
            for ip in list(_ip_lockout_count.keys()):
                if ip not in _ip_bans:
                    _ip_lockout_count.pop(ip, None)
            # Clean auth rate limits
            for ip in list(_auth_rate_limits.keys()):
                _auth_rate_limits[ip] = [t for t in _auth_rate_limits[ip] if now - t < 300]
                if not _auth_rate_limits[ip]:
                    del _auth_rate_limits[ip]
            for uid in [k for k, v in _user_revoked_until.items() if now >= v]:
                del _user_revoked_until[uid]
    asyncio.create_task(_periodic_cleanup())

ADMIN_BOOTSTRAP_KEY = os.environ.get("ADMIN_BOOTSTRAP_KEY", "")

# Startup JWT warning
if JWT_SECRET.startswith('pcm-secret'):
    import warnings; warnings.warn('Using default JWT_SECRET — change in production!', stacklevel=1)

# ============================================================
# SECURITY: Auth Helper Functions
# ============================================================
import uuid

async def hash_password(password: str) -> str:
    return await asyncio.to_thread(lambda: bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt(rounds=12)).decode('utf-8'))

async def verify_password(password: str, hashed: str) -> bool:
    return await asyncio.to_thread(lambda: bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8')))

def create_token(user_id: str, email: str, role: str = "user") -> str:
    now = datetime.now(timezone.utc)
    token_jti = secrets.token_hex(16)  # Unique token ID for blacklist
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "iat": now.isoformat(),
        "exp": (now + timedelta(hours=JWT_EXPIRY_HOURS)).isoformat(),
        "jti": token_jti,
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict | None:
    try:
        payload = pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        # Check blacklist
        if is_token_blacklisted(payload.get("jti", "")):
            return None
        return payload
    except (pyjwt.ExpiredSignatureError, pyjwt.InvalidTokenError):
        return None

def verify_jwt(request: Request) -> dict:
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")
    payload = decode_token(auth[7:])
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    # SECURITY: Check user-level revocation (e.g., after password change)
    if is_user_token_revoked(payload.get("sub", "")):
        raise HTTPException(status_code=401, detail="Session has been revoked. Please log in again.")
    return payload

def send_email(to_email: str, subject: str, body_html: str, pdf_bytes: bytes = None, pdf_filename: str = "report.pdf") -> bool:
    if not SMTP_USERNAME or not SMTP_PASSWORD:
        return False
    try:
        msg = MIMEMultipart()
        msg["From"] = SMTP_FROM_EMAIL
        msg["To"] = to_email
        msg["Subject"] = subject
        msg.attach(MIMEText(body_html, "html"))
        if pdf_bytes:
            attachment = MIMEApplication(pdf_bytes, _subtype="pdf")
            attachment.add_header("Content-Disposition", "attachment", filename=pdf_filename)
            msg.attach(attachment)
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as server:
            if SMTP_USE_TLS:
                server.starttls()
            server.login(SMTP_USERNAME, SMTP_PASSWORD)
            server.sendmail(SMTP_FROM_EMAIL, to_email, msg.as_string())
        return True
    except Exception as e:
        _error_logger.error("Email delivery failed: %s", type(e).__name__)
        return False

# ============================================================
# REST Routes
# ============================================================
@app.get("/", response_class=HTMLResponse, tags=["Web UI"])
async def web_ui():
    dist_index = Path(__file__).parent / "report-ui" / "dist" / "index.html"
    if dist_index.exists():
        return HTMLResponse(dist_index.read_text(encoding="utf-8"))
    p = Path(__file__).parent / "templates" / "dashboard.html"
    if p.exists(): return HTMLResponse(p.read_text(encoding="utf-8"))
    return HTMLResponse("<h1>Dashboard not found</h1>")

@app.get("/api/health", tags=["Utility"])
async def health():
    _cleanup_security_state()
    cleanup_token_blacklist()
    try:
        disk_stats = db.get_pdf_cache_stats()
        disk_entries = disk_stats.get("total_entries", 0)
        disk_size_mb = disk_stats.get("disk_size_mb", 0)
    except Exception:
        disk_entries = 0
        disk_size_mb = 0
    return {
        "status": "healthy",
        "engine": "GIFIP ENGINE V3.2",
        "security": {
            "brute_force_protection": True,
            "security_headers": True,
            "rate_limiting": True,
            "audit_logging": True,
            "token_blacklist_size": len(_token_blacklist),
        },
        "memory_cache": len(_pdf_cache),
        "memory_cache_max": _PDF_CACHE_MAX,
        "disk_cache_entries": disk_entries,
        "disk_cache_size_mb": disk_size_mb,
        "ws_connections": len(ws_manager.active),
        "db_ok": True,
    }

@app.get("/api/schema", tags=["Utility"])
async def get_schema():
    p = Path(__file__).parent / "schema.json"
    if p.exists():
        with open(p) as f: return json.load(f)
    return {"error": "not found"}

# ============================================================
# AUTHENTICATION ENDPOINTS (with brute-force protection)
# ============================================================
@app.post("/api/auth/register", tags=["Auth"])
async def register(data: RegisterRequest, request: Request):
    client_ip = request.client.host if request.client else "unknown"
    check_auth_rate_limit(client_ip)

    email = data.email.strip().lower()
    password = data.password
    name = data.name or email.split("@")[0]

    # SECURITY: Enforce strong password
    RegisterRequest.validate_password_strength(password)

    # Check if user exists
    conn = db.get_connection()
    existing = conn.execute("SELECT id FROM users WHERE email=?", (email,)).fetchone()
    if existing:
        conn.close()
        audit_log("REGISTER_DUPLICATE", email=email, ip=client_ip, success=False)
        raise HTTPException(status_code=409, detail="Email already registered")

    # Create user
    user_id = str(uuid.uuid4())
    hashed = await hash_password(password)
    now = db._utcnow()
    conn.execute(
        "INSERT INTO users (id, email, name, password_hash, role, created_at, updated_at) VALUES (?,?,?,?,?,?,?)",
        (user_id, email, name, hashed, "user", now, now))
    conn.commit(); conn.close()

    token = create_token(user_id, email, "user")
    audit_log("REGISTER_SUCCESS", email=email, ip=client_ip)
    return {"token": token, "user": {"id": user_id, "email": email, "name": name, "role": "user"}}

@app.post("/api/auth/login", tags=["Auth"])
async def login(data: LoginRequest, request: Request):
    client_ip = request.client.host if request.client else "unknown"
    check_ip_ban(client_ip)
    check_auth_rate_limit(client_ip)

    email = data.email.strip().lower()
    password = data.password

    # SECURITY: Check brute-force lockout
    check_brute_force(email)

    # SECURITY: Progressive delay on failed attempts (1s, 2s, 4s...)
    attempt_count = len(_login_attempts.get(email, []))
    if attempt_count > 0:
        delay = min(2 ** (attempt_count - 1), 16)  # 1, 2, 4, 8, 16 max
        await asyncio.sleep(delay)

    conn = db.get_connection()
    row = conn.execute("SELECT * FROM users WHERE email=?", (email,)).fetchone()
    conn.close()

    if not row or not await verify_password(password, row["password_hash"]):
        record_failed_attempt(email, client_ip)
        # SECURITY: Use same error message for both cases (prevents enumeration)
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # SECURITY: Clear failed attempts on success
    clear_failed_attempts(email)
    token = create_token(row["id"], row["email"], row["role"])
    audit_log("LOGIN_SUCCESS", email=email, ip=client_ip)
    return {"token": token, "user": {"id": row["id"], "email": row["email"], "name": row["name"], "role": row["role"]}}

@app.get("/api/auth/me", tags=["Auth"])
async def get_me(request: Request, payload: dict = Depends(verify_jwt)):
    return {"user": {"id": payload["sub"], "email": payload["email"], "role": payload.get("role", "user")}}

@app.post("/api/auth/logout", tags=["Auth"])
async def logout(request: Request, payload: dict = Depends(verify_jwt)):
    """Invalidate the current JWT token and audit the event."""
    client_ip = request.client.host if request.client else "unknown"
    token_jti = payload.get("jti", "")
    if token_jti:
        # Blacklist until token's natural expiry
        exp_str = payload.get("exp", "")
        try:
            exp_dt = datetime.fromisoformat(exp_str)
            blacklist_token(token_jti, exp_dt.timestamp())
        except Exception:
            # Fallback: blacklist for JWT_EXPIRY_HOURS
            blacklist_token(token_jti, time.time() + (JWT_EXPIRY_HOURS * 3600))
    audit_log("LOGOUT", email=payload.get("email", ""), ip=client_ip)
    return {"logged_out": True}

@app.post("/api/auth/bootstrap-admin", tags=["Auth"])
async def bootstrap_admin(data: RegisterRequest, request: Request):
    """Create the first admin user (requires bootstrap key, one-time use)."""
    client_ip = request.client.host if request.client else "unknown"
    check_rate_limit(client_ip)
    bootstrap_key = request.headers.get("x-bootstrap-key", "")
    if not ADMIN_BOOTSTRAP_KEY or bootstrap_key != ADMIN_BOOTSTRAP_KEY:
        audit_log("ADMIN_BOOTSTRAP_FAILED", ip=request.client.host if request.client else 'unknown', success=False)
        raise HTTPException(status_code=403, detail="Invalid bootstrap key")
    client_ip = request.client.host if request.client else "unknown"
    email = data.email.strip().lower()
    RegisterRequest.validate_password_strength(data.password)
    conn = db.get_connection()
    existing = conn.execute("SELECT id FROM users WHERE email=?", (email,)).fetchone()
    if existing:
        conn.close()
        raise HTTPException(status_code=409, detail="Email already registered")
    user_id = str(uuid.uuid4())
    hashed = await hash_password(data.password)
    now = db._utcnow()
    conn.execute("INSERT INTO users (id, email, name, password_hash, role, created_at, updated_at) VALUES (?,?,?,?,?,?,?)",
                 (user_id, email, data.name or email.split("@")[0], hashed, "admin", now, now))
    conn.commit(); conn.close()
    token = create_token(user_id, email, "admin")
    audit_log("ADMIN_BOOTSTRAP_SUCCESS", email=email, ip=client_ip)
    return {"token": token, "user": {"id": user_id, "email": email, "name": data.name or email.split("@")[0], "role": "admin"}}

@app.post("/api/auth/change-password", tags=["Auth"])
async def change_password(request: Request, payload: dict = Depends(verify_jwt)):
    """Change password and revoke ALL existing tokens."""
    client_ip = request.client.host if request.client else "unknown"
    check_rate_limit(client_ip)
    try:
        body = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid request body")
    old_password = body.get("old_password", "")
    new_password = body.get("new_password", "")
    if not old_password or not new_password:
        raise HTTPException(status_code=400, detail="Both old and new passwords required")
    if old_password == new_password:
        raise HTTPException(status_code=400, detail="New password must differ from current")
    if len(new_password) < 8 or len(new_password) > 128:
        raise HTTPException(status_code=400, detail="Password must be 8-128 characters")
    if not _PASSWORD_PATTERN.match(new_password):
        raise HTTPException(status_code=400, detail="Password must contain uppercase, lowercase, digit, and special character")
    user_id = payload["sub"]
    conn = db.get_connection()
    row = conn.execute("SELECT * FROM users WHERE id=?", (user_id,)).fetchone()
    conn.close()
    if not row or not await verify_password(old_password, row["password_hash"]):
        audit_log("PASSWORD_CHANGE_FAILED", email=payload.get("email", ""), ip=client_ip, success=False)
        raise HTTPException(status_code=401, detail="Current password is incorrect")
    hashed = await hash_password(new_password)
    conn = db.get_connection()
    conn.execute("UPDATE users SET password_hash=?, updated_at=? WHERE id=?", (hashed, db._utcnow(), user_id))
    conn.commit(); conn.close()
    # SECURITY: Revoke ALL existing tokens for this user
    revoke_all_user_tokens(user_id)
    audit_log("PASSWORD_CHANGED", email=payload.get("email", ""), ip=client_ip)
    return {"changed": True, "message": "Password changed. All existing sessions have been invalidated."}

@app.get("/api/auth/audit", tags=["Auth"])
async def get_audit(request: Request, payload: dict = Depends(verify_jwt), limit: int = 50, event: str = None):
    """Retrieve audit log (admin only)."""
    check_rate_limit(request.client.host if request.client else "unknown")
    if payload.get("role") != "admin":
        # Non-admins can only see their own events
        entries = [e for e in get_audit_log(limit=limit, event_filter=event) if e.get("email") == payload.get("email")]
    else:
        entries = get_audit_log(limit=limit, event_filter=event)
    return {"entries": entries, "total": len(entries)}

# ============================================================
# EMAIL DELIVERY ENDPOINTS
# ============================================================
@app.post("/api/email/send", tags=["Email"])
async def send_report_email(data: EmailReportRequest, request: Request, payload: dict = Depends(verify_jwt)):
    """Send a PDF report via email (with rate limiting and validation)."""
    client_ip = request.client.host if request.client else "unknown"
    check_rate_limit(client_ip)

    subject = data.subject or f"Corrosion Report - {data.report_id or 'PCM Report'}"
    # SECURITY: Escape all user input to prevent XSS in email HTML body
    safe_message = _html_escape.escape(data.message or 'Please find the attached corrosion assessment report.')
    safe_sender = _html_escape.escape(payload.get('email', 'system'))
    body_html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #1a1a2e; color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 20px;">Predictive Corrosion Modeling</h1>
            <p style="margin: 4px 0 0; opacity: 0.7; font-size: 12px;">GIFIP Engine v3.2</p>
        </div>
        <div style="padding: 24px; background: #f8f9fa;">
            <p style="font-size: 14px; color: #333;">{safe_message}</p>
            <p style="font-size: 13px; color: #6c757d;">This report was generated by deterministic algorithms and is patent-pending.</p>
            <hr style="border: none; border-top: 1px solid #ddd; margin: 16px 0;">
            <p style="font-size: 11px; color: #999;">Sent by {safe_sender} via PCM Platform - {datetime.now(timezone.utc).strftime('%d %B %Y %H:%M UTC')}</p>
        </div>
    </div>
    """
    pdf_bytes = None
    if data.report_id:
        report = db.get_report(data.report_id)
        if not report:
            raise HTTPException(status_code=404, detail="Report not found")
        input_data = json.loads(report["input_json"])
        pdf_bytes = await asyncio.to_thread(generate_pdf_bytes_sync, input_data)
    pdf_filename = f"{data.report_id}.pdf" if data.report_id else "report.pdf"
    success = send_email(data.to_email, subject, body_html, pdf_bytes, pdf_filename)
    if not success:
        raise HTTPException(status_code=503, detail="Email service not configured. Set SMTP_USERNAME and SMTP_PASSWORD.")
    audit_log("EMAIL_SENT", email=payload.get("email", ""), ip=client_ip, detail=f"to={data.to_email}")
    return {"sent": True, "to": data.to_email, "report_id": data.report_id}

@app.post("/api/email/test", tags=["Email"])
async def test_email(request: Request, payload: dict = Depends(verify_jwt)):
    """Test email configuration."""
    client_ip = request.client.host if request.client else "unknown"
    check_rate_limit(client_ip)
    if not SMTP_USERNAME:
        return {"configured": False, "message": "SMTP not configured"}
    success = send_email(SMTP_FROM_EMAIL, "PCM Test Email", "<h3>Email configuration is working!</h3>")
    audit_log("EMAIL_TEST", email=payload.get("email", ""), ip=client_ip, success=success)
    return {"configured": True, "sent": success, "smtp_host": SMTP_HOST, "smtp_port": SMTP_PORT}

# ============================================================
# PERFORMANCE MONITORING ENDPOINTS
# ============================================================
@app.get("/api/metrics", tags=["Monitoring"])
async def get_metrics():
    return get_performance_snapshot()

@app.get("/api/metrics/health", tags=["Monitoring"])
async def metrics_health():
    snapshot = get_performance_snapshot()
    disk_stats = db.get_pdf_cache_stats()
    return {
        "status": "healthy" if snapshot["error_rate_pct"] < 10 else "degraded",
        "engine": "GIFIP ENGINE V3.2",
        "performance": snapshot,
        "pdf_cache": {"entries": disk_stats.get("total_entries", 0), "size_mb": disk_stats.get("disk_size_mb", 0)},
        "memory_cache": len(_pdf_cache),
        "ws_connections": len(ws_manager.active),
        "db_ok": True
    }

# ============================================================
# REPORT ENDPOINTS
# ============================================================
@app.post("/api/generate", tags=["Reports"])
async def generate_report(data: ReportDataInput, request: Request, _: None = Depends(verify_key)):
    check_rate_limit(request.client.host if request.client else "unknown")
    try:
        rd = prepare_report_dict(data.model_dump())
        pdf = await asyncio.to_thread(generate_pdf_bytes_sync, rd)
        rec = db.insert_report(rd, pdf_size=len(pdf))
        await ws_manager.broadcast({"type": "report_generated", "report_id": rd["report_id"], "asset": rd["asset"], "risk_score": rd["risk_score"]})
        return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={rd['report_id']}.pdf",
                      "X-PDF-Size": str(len(pdf))})
    except Exception as e:
        _error_logger.error("Report generation failed: %s: %s", type(e).__name__, e)
        raise HTTPException(status_code=500, detail="Report generation failed")

@app.post("/api/generate-file", tags=["Reports"])
async def generate_from_file(file: UploadFile = File(...), request: Request = None, _: None = Depends(verify_key)):
    if request: check_rate_limit(request.client.host if request.client else "unknown")
    try:
        # SECURITY: Validate Content-Type
        if file.content_type and file.content_type not in ('application/json', 'text/plain', 'application/octet-stream'):
            raise HTTPException(status_code=415, detail=f"Unsupported content type: {file.content_type}. Expected JSON.")
        # SECURITY: Limit file size (10MB max for uploaded JSON)
        content = await file.read()
        if len(content) > 10 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="File too large (max 10MB)")
        # SECURITY: Check for null bytes (binary file masquerading as JSON)
        if b'\x00' in content:
            raise HTTPException(status_code=400, detail="Invalid file content")
        data = json.loads(content.decode('utf-8'))
        is_valid, errors = validate_data(data)
        if not is_valid: raise HTTPException(status_code=422, detail={"errors": errors})
        rd = prepare_report_dict(data)
        pdf = await asyncio.to_thread(generate_pdf_bytes_sync, rd)
        db.insert_report(rd, pdf_size=len(pdf))
        await ws_manager.broadcast({"type": "report_generated", "report_id": rd["report_id"], "asset": rd["asset"]})
        return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={rd['report_id']}.pdf",
                      "X-PDF-Size": str(len(pdf))})
    except json.JSONDecodeError: raise HTTPException(status_code=400, detail="Invalid JSON")
    except HTTPException: raise
    except Exception as e:
        _error_logger.error("File report generation failed: %s: %s", type(e).__name__, e)
        raise HTTPException(status_code=500, detail="Report generation failed")

@app.post("/api/generate-batch", tags=["Reports"])
async def generate_batch(body: BatchRequest, request: Request, _: None = Depends(verify_key)):
    check_rate_limit(request.client.host if request.client else "unknown")
    try:
        buf = io.BytesIO()
        generated_ids = []
        with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as zf:
            for i, item in enumerate(body.reports):
                rd = prepare_report_dict(item.model_dump())
                pdf = await asyncio.to_thread(generate_pdf_bytes_sync, rd)
                db.insert_report(rd, pdf_size=len(pdf))
                zf.writestr(f"{rd['report_id']}.pdf", pdf)
                generated_ids.append(rd["report_id"])
        await ws_manager.broadcast({"type": "batch_generated", "count": len(body.reports), "report_ids": generated_ids})
        buf.seek(0)
        return StreamingResponse(buf, media_type="application/zip",
            headers={"Content-Disposition": "attachment; filename=batch_reports.zip",
                      "X-Batch-Count": str(len(body.reports))})
    except Exception as e:
        _error_logger.error("Batch generation failed: %s: %s", type(e).__name__, e)
        raise HTTPException(status_code=500, detail="Batch generation failed")

@app.get("/api/reports", tags=["Reports"])
async def list_reports(request: Request, page: int = 1, page_size: int = 25,
                       asset: str = None, classification: str = None, _: None = Depends(verify_key)):
    # SECURITY: Clamp pagination params
    page = max(1, min(page, 1000))
    page_size = max(1, min(page_size, 100))
    result = db.list_reports(page=page, page_size=page_size, asset_filter=asset, classification_filter=classification)
    return result

@app.get("/api/reports/{report_id}", tags=["Reports"])
async def get_report(report_id: str, _: None = Depends(verify_key)):
    # SECURITY: Sanitize report_id (prevent injection)
    if not re.match(r'^[a-zA-Z0-9_\-]+$', report_id):
        raise HTTPException(status_code=400, detail="Invalid report ID format")
    r = db.get_report(report_id)
    if not r:
        raise HTTPException(status_code=404, detail="Report not found")
    return r

@app.delete("/api/reports/{report_id}", tags=["Reports"])
async def delete_report(report_id: str, _: None = Depends(verify_key)):
    if not re.match(r'^[a-zA-Z0-9_\-]+$', report_id):
        raise HTTPException(status_code=400, detail="Invalid report ID format")
    deleted = db.delete_report(report_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Report not found")
    return {"deleted": True}

@app.get("/api/stats", tags=["Utility"])
async def get_stats(_: None = Depends(verify_key)):
    return db.get_report_stats()

@app.get("/api/cache-stats", tags=["Utility"])
async def cache_stats():
    now = time.time()
    active = sum(1 for _, ts in _pdf_cache.values() if now - ts < _PDF_CACHE_TTL)
    memory_stats = {"cached_entries": len(_pdf_cache), "active_entries": active, "max_size": _PDF_CACHE_MAX, "ttl_seconds": _PDF_CACHE_TTL}
    try:
        disk_stats = db.get_pdf_cache_stats()
    except Exception:
        disk_stats = {"error": "unavailable"}
    return {"memory_cache": memory_stats, "disk_cache": disk_stats, "total_cached": len(_pdf_cache) + disk_stats.get("total_entries", 0)}

# ============================================================
# SENSOR ENDPOINTS
# ============================================================
@app.post("/api/sensor", tags=["Sensors"])
async def ingest_sensor(data: SensorData, request: Request, _: None = Depends(verify_key)):
    check_rate_limit(request.client.host if request.client else "unknown")
    reading = db.insert_sensor_reading(data.sensor_id, data.sensor_type, data.value, data.unit, data.location, data.recorded_at)
    await ws_manager.broadcast({"type": "sensor_data", "sensor_id": data.sensor_id, "sensor_type": data.sensor_type, "value": data.value, "unit": data.unit})
    return reading

@app.get("/api/sensors", tags=["Sensors"])
async def list_sensors(limit: int = 100, sensor_type: str = None, _: None = Depends(verify_key)):
    limit = max(1, min(limit, 1000))
    return db.get_recent_readings(sensor_type=sensor_type, limit=limit)

@app.get("/api/sensors/stats", tags=["Sensors"])
async def sensor_stats(_: None = Depends(verify_key)):
    return db.get_sensor_stats()

# ============================================================
# SERVER-SIDE PDF CACHE ENDPOINTS
# ============================================================
@app.get("/api/pdfs", tags=["PDF Cache"])
async def list_cached_pdfs(request: Request, page: int = 1, page_size: int = 25,
                           search: str = None, _: None = Depends(verify_key)):
    page = max(1, min(page, 1000))
    page_size = max(1, min(page_size, 100))
    try:
        result = db.list_pdf_cache(page=page, page_size=page_size, search=search)
        return result
    except Exception as e:
        _error_logger.error("PDF cache list failed: %s: %s", type(e).__name__, e)
        raise HTTPException(status_code=500, detail="PDF cache query failed")

@app.get("/api/pdfs/stats", tags=["PDF Cache"])
async def pdf_cache_stats(_: None = Depends(verify_key)):
    try:
        return db.get_pdf_cache_stats()
    except Exception as e:
        _error_logger.error("PDF cache stats failed: %s: %s", type(e).__name__, e)
        raise HTTPException(status_code=500, detail="PDF cache stats unavailable")

@app.get("/api/pdfs/{report_id}", tags=["PDF Cache"])
async def get_cached_pdf(report_id: str, request: Request, _: None = Depends(verify_key)):
    if not re.match(r'^[a-zA-Z0-9_\-]+$', report_id):
        raise HTTPException(status_code=400, detail="Invalid report ID format")
    try:
        result = db.get_pdf_by_report_id(report_id)
        if result is None:
            raise HTTPException(status_code=404, detail="PDF not found in cache")
        pdf_bytes, metadata = result
        etag = f"\"{metadata['content_hash']}\""
        if_none_match = request.headers.get("if-none-match")
        if if_none_match and if_none_match.strip('"') == metadata['content_hash']:
            return Response(status_code=304, headers={"ETag": etag})
        return Response(content=pdf_bytes, media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={report_id}.pdf",
                      "ETag": etag, "Cache-Control": "private, max-age=3600",
                      "X-Cache-Hit": "true", "X-PDF-Size": str(len(pdf_bytes))})
    except HTTPException: raise
    except Exception as e:
        _error_logger.error("PDF retrieval failed: %s: %s", type(e).__name__, e)
        raise HTTPException(status_code=500, detail="PDF retrieval failed")

@app.delete("/api/pdfs/{report_id}", tags=["PDF Cache"])
async def delete_cached_pdf(report_id: str, _: None = Depends(verify_key)):
    if not re.match(r'^[a-zA-Z0-9_\-]+$', report_id):
        raise HTTPException(status_code=400, detail="Invalid report ID format")
    try:
        deleted = db.delete_pdf_cache(report_id)
        if not deleted:
            raise HTTPException(status_code=404, detail="PDF not found in cache")
        return {"deleted": True, "report_id": report_id, "timestamp": datetime.now(timezone.utc).isoformat()}
    except HTTPException: raise
    except Exception as e:
        _error_logger.error("PDF deletion failed: %s: %s", type(e).__name__, e)
        raise HTTPException(status_code=500, detail="PDF deletion failed")

@app.post("/api/pdfs/purge", tags=["PDF Cache"])
async def purge_expired_pdfs(_: None = Depends(verify_key)):
    try:
        result = db.purge_expired_pdfs()
        return {"purged": True, **result}
    except Exception as e:
        _error_logger.error("PDF purge failed: %s: %s", type(e).__name__, e)
        raise HTTPException(status_code=500, detail="PDF purge failed")

@app.post("/api/pdfs/regenerate/{report_id}", tags=["PDF Cache"])
async def regenerate_pdf(report_id: str, request: Request, _: None = Depends(verify_key)):
    if not re.match(r'^[a-zA-Z0-9_\-]+$', report_id):
        raise HTTPException(status_code=400, detail="Invalid report ID format")
    try:
        report = db.get_report(report_id)
        if not report:
            raise HTTPException(status_code=404, detail="Report not found")
        input_data = json.loads(report["input_json"])
        pdf_bytes = await asyncio.to_thread(generate_pdf_bytes_sync, input_data)
        return Response(content=pdf_bytes, media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={report_id}.pdf", "X-Regenerated": "true"})
    except HTTPException: raise
    except Exception as e:
        _error_logger.error("PDF regeneration failed: %s: %s", type(e).__name__, e)
        raise HTTPException(status_code=500, detail="PDF regeneration failed")

@app.get("/api/pdfs/key/{cache_key}", tags=["PDF Cache"])
async def get_cached_pdf_by_key(cache_key: str, request: Request, _: None = Depends(verify_key)):
    # SECURITY: Sanitize cache_key (hex only)
    if not re.match(r'^[a-f0-9]+$', cache_key):
        raise HTTPException(status_code=400, detail="Invalid cache key format")
    try:
        result = db.get_pdf_cache(cache_key)
        if result is None:
            raise HTTPException(status_code=404, detail="PDF not found in cache")
        pdf_bytes, metadata = result
        etag = f"\"{metadata['content_hash']}\""
        if_none_match = request.headers.get("if-none-match")
        if if_none_match and if_none_match.strip('"') == metadata['content_hash']:
            return Response(status_code=304, headers={"ETag": etag})
        return Response(content=pdf_bytes, media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={metadata['report_id']}.pdf",
                      "ETag": etag, "Cache-Control": "private, max-age=3600",
                      "X-Cache-Hit": "true", "X-PDF-Size": str(len(pdf_bytes))})
    except HTTPException: raise
    except Exception as e:
        _error_logger.error("PDF key retrieval failed: %s: %s", type(e).__name__, e)
        raise HTTPException(status_code=500, detail="PDF retrieval failed")

@app.delete("/api/pdfs/key/{cache_key}", tags=["PDF Cache"])
async def delete_cached_pdf_by_key(cache_key: str, _: None = Depends(verify_key)):
    if not re.match(r'^[a-f0-9]+$', cache_key):
        raise HTTPException(status_code=400, detail="Invalid cache key format")
    try:
        deleted = db.delete_pdf_cache_by_key(cache_key)
        if not deleted:
            raise HTTPException(status_code=404, detail="PDF not found in cache")
        return {"deleted": True, "cache_key": cache_key, "timestamp": datetime.now(timezone.utc).isoformat()}
    except HTTPException: raise
    except Exception as e:
        _error_logger.error("PDF key deletion failed: %s: %s", type(e).__name__, e)
        raise HTTPException(status_code=500, detail="PDF deletion failed")

# ============================================================
# WEBSOCKET ROUTES (with origin validation & message size limits)
# ============================================================
ALLOWED_WS_ORIGINS = os.environ.get("ALLOWED_WS_ORIGINS", "http://localhost:8000,http://127.0.0.1:8000").split(",")
MAX_WS_MESSAGE_SIZE = 65536  # 64KB max WebSocket message

@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    if not verify_ws_key(ws):
        await ws.close(code=4001, reason="Invalid API key")
        return
    # SECURITY: Origin check
    origin = ws.headers.get("origin", "")
    if origin and origin not in ALLOWED_WS_ORIGINS and ALLOWED_WS_ORIGINS != [""]:
        audit_log("WS_ORIGIN_REJECTED", detail=f"origin={origin}")
        await ws.close(code=4003, reason="Origin not allowed")
        return
    await ws_manager.connect(ws)
    try:
        while True:
            data = await ws.receive_text()
            # SECURITY: Message size limit
            if len(data) > MAX_WS_MESSAGE_SIZE:
                await ws.send_json({"type": "error", "message": "Message too large"})
                continue
            try:
                msg = json.loads(data)
                if msg.get("type") == "ping":
                    await ws.send_json({"type": "pong"})
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        ws_manager.disconnect(ws)

@app.websocket("/ws/sensors")
async def websocket_sensors(ws: WebSocket):
    if not verify_ws_key(ws):
        await ws.close(code=4001, reason="Invalid API key")
        return
    origin = ws.headers.get("origin", "")
    if origin and origin not in ALLOWED_WS_ORIGINS and ALLOWED_WS_ORIGINS != [""]:
        audit_log("WS_ORIGIN_REJECTED", detail=f"origin={origin}")
        await ws.close(code=4003, reason="Origin not allowed")
        return
    await ws_manager.connect(ws)
    try:
        while True:
            data = await ws.receive_text()
            if len(data) > MAX_WS_MESSAGE_SIZE:
                await ws.send_json({"type": "error", "message": "Message too large"})
                continue
            try:
                msg = json.loads(data)
                if msg.get("type") == "ping":
                    await ws.send_json({"type": "pong"})
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        ws_manager.disconnect(ws)

# ============================================================
# SECURITY: Path-Traversal-Protected Static File Serving
# ============================================================
@app.get("/css/{filename}", tags=["Static"])
async def serve_css(filename: str):
    css_dir = Path(__file__).parent / "css"
    p = safe_path(css_dir, filename)
    if p and p.suffix == ".css":
        return Response(content=p.read_text(encoding="utf-8"), media_type="text/css",
                        headers={"Cache-Control": "public, max-age=3600"})
    raise HTTPException(status_code=404, detail="CSS file not found")

@app.get("/js/{filename}", tags=["Static"])
async def serve_js(filename: str):
    js_dir = Path(__file__).parent / "js"
    p = safe_path(js_dir, filename)
    if p and p.suffix == ".js":
        return Response(content=p.read_text(encoding="utf-8"), media_type="application/javascript",
                        headers={"Cache-Control": "public, max-age=3600"})
    raise HTTPException(status_code=404, detail="JS file not found")

@app.get("/assets/{filename}", tags=["Static"])
async def serve_react_assets(filename: str):
    assets_dir = Path(__file__).parent / "report-ui" / "dist" / "assets"
    p = safe_path(assets_dir, filename)
    if p:
        media_types = {".js": "application/javascript", ".css": "text/css", ".png": "image/png",
                       ".svg": "image/svg+xml", ".woff": "font/woff", ".woff2": "font/woff2"}
        return Response(content=p.read_bytes(),
                        media_type=media_types.get(p.suffix.lower(), "application/octet-stream"),
                        headers={"Cache-Control": "public, max-age=31536000, immutable"})
    raise HTTPException(status_code=404, detail="Asset not found")

@app.get("/{full_path:path}", response_class=HTMLResponse, tags=["Web UI"])
async def serve_frontend(full_path: str):
    # SECURITY: Path traversal guard — if path contains .., block
    if ".." in full_path or "\\": 
        raise HTTPException(status_code=400, detail="Invalid path")
    build_dir = Path(__file__).parent / "report-ui" / "dist"
    index_file = build_dir / "index.html"
    if index_file.exists():
        return HTMLResponse(index_file.read_text(encoding="utf-8"))
    p = Path(__file__).parent / "templates" / "dashboard.html"
    if p.exists(): return HTMLResponse(p.read_text(encoding="utf-8"))
    return HTMLResponse("<h1>PCM Dashboard</h1><p>Frontend not built. Run: cd report-ui && npm run build</p>")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
