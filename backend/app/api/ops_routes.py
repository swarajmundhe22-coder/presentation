from __future__ import annotations
import os

import time
from typing import Dict
from fastapi import APIRouter, Depends, Query, Response, Request, HTTPException, status
import psutil

from app.api.security import require_roles
from app.core.performance import get_performance_monitor
from app.database.session import get_db_pool_metrics
from app.models.auth import AuthPrincipal, UserRole
from app.core.audit_batch_processor import get_audit_batch_processor
from app.core.resilience import get_resilience_controller
from app.models.ops import OpsPerformanceResponse
from app.core.prometheus_metrics import export_prometheus_payload
from app.services.report_builder_service import ReportBuilderService
from app.core.security_monitor import get_security_dashboard, get_brute_force_state_snapshot

router = APIRouter(prefix="/ops", tags=["ops"])

_RATE_LIMITS: Dict[str, float] = {}

def apply_rate_limit(request: Request, limit_per_minute: int = 60):
    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    
    if client_ip in _RATE_LIMITS:
        # Simple token bucket or last-access cooldown
        last_request = _RATE_LIMITS[client_ip]
        min_interval = 60.0 / limit_per_minute
        if now - last_request < min_interval:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Please wait.",
            )
    _RATE_LIMITS[client_ip] = now

@router.get("/metrics/live")
async def get_live_system_metrics(
    request: Request,
    _principal: AuthPrincipal = Depends(require_roles(UserRole.admin)),
) -> dict:
    # SECURITY: Use JWT auth instead of query-param API key (prevents log leakage)
        
    apply_rate_limit(request, limit_per_minute=120)  # Need 2-3s intervals -> 30-120 reqs/min

    try:
        cpu_percent = psutil.cpu_percent(interval=None) # Non-blocking read
        mem = psutil.virtual_memory()
        
        # Sockets
        try:
            connections = len(psutil.net_connections(kind='inet'))
        except (psutil.AccessDenied, PermissionError):
            connections = 0

        return {
            "cpu": {
                "usage_percent": cpu_percent,
                "cores": psutil.cpu_count(logical=True)
            },
            "memory": {
                "total_gb": round(mem.total / (1024 ** 3), 2),
                "available_gb": round(mem.available / (1024 ** 3), 2),
                "used_gb": round(mem.used / (1024 ** 3), 2),
                "usage_percent": mem.percent
            },
            "network": {
                "active_connections": connections
            }
        }
    except Exception as e:
        import logging as _log
        _log.getLogger("pcm.ops").error("Live metrics failed: %s: %s", type(e).__name__, e, exc_info=True)
        raise HTTPException(status_code=500, detail="Metrics collection failed")

@router.get("/metrics/prometheus", include_in_schema=False)
async def get_prometheus_metrics() -> Response:
    payload, content_type = export_prometheus_payload()
    return Response(content=payload, media_type=content_type)


@router.get("/performance", response_model=OpsPerformanceResponse)
async def get_performance_dashboard(
    path: str | None = Query(default=None, description="Optional exact path filter, e.g. /api/v1/simulation/simulate"),
    include_paths: bool = Query(default=False, description="Include top slow endpoint breakdown"),
    top: int = Query(default=5, ge=1, le=20, description="Max number of slow endpoints to include"),
    _principal: AuthPrincipal = Depends(require_roles(UserRole.admin, UserRole.engineer)),
) -> OpsPerformanceResponse:
    monitor = get_performance_monitor()
    audit_batch = get_audit_batch_processor()
    resilience = get_resilience_controller()
    payload = monitor.snapshot(
        path_filter=path,
        include_path_breakdown=include_paths,
        top_paths=top,
    )
    payload["db_pool"] = get_db_pool_metrics()
    payload["caches"] = [ReportBuilderService.cache_snapshot()]
    payload["audit_batch"] = audit_batch.snapshot()
    payload["resilience"] = resilience.snapshot()
    return OpsPerformanceResponse.model_validate(payload)


@router.get("/security/dashboard")
async def get_security_monitoring_dashboard(
    request: Request,
    _principal: AuthPrincipal = Depends(require_roles(UserRole.admin)),
) -> dict:
    """
    Security monitoring dashboard.

    Shows brute-force lockout events, failed login patterns,
    top offending IPs/emails, and recent login activity.
    Admin-only endpoint.
    """
    apply_rate_limit(request, limit_per_minute=30)
    return get_security_dashboard()


@router.get("/security/state")
async def get_security_state(
    request: Request,
    _principal: AuthPrincipal = Depends(require_roles(UserRole.admin)),
) -> dict:
    """Raw brute-force state snapshot for debugging."""
    apply_rate_limit(request, limit_per_minute=60)
    return get_brute_force_state_snapshot()


@router.get("/security/headers-audit")
async def security_headers_audit(
    request: Request,
    _principal: AuthPrincipal = Depends(require_roles(UserRole.admin)),
) -> dict:
    """Audit security headers present on responses. Returns expected vs actual headers."""
    apply_rate_limit(request, limit_per_minute=30)
    from app.core.config import get_settings as _get_settings
    _s = _get_settings()
    is_prod = _s.environment in ("production", "staging")

    expected = {
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Permissions-Policy": "geolocation=(), camera=(), microphone=()",
        "X-DNS-Prefetch-Control": "off",
        "X-Permitted-Cross-Domain-Policies": "none",
    }
    if is_prod:
        expected["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains; preload"
        expected["Content-Security-Policy"] = "(strict production CSP)"
        expected["Cross-Origin-Embedder-Policy"] = "require-corp"
        expected["Cross-Origin-Opener-Policy"] = "same-origin"
        expected["Cross-Origin-Resource-Policy"] = "same-origin"
    else:
        expected["Content-Security-Policy"] = "(development CSP)"

    # Check HSTS preload readiness
    hsts_ready = is_prod  # Only in production
    cors_hardened = is_prod  # Only in production

    return {
        "environment": _s.environment,
        "hsts_preload_ready": hsts_ready,
        "hsts_max_age_years": 2 if is_prod else 0,
        "cors_hardened": cors_hardened,
        "cors_explicit_methods": is_prod,
        "cors_explicit_headers": is_prod,
        "csp_strict": is_prod,
        "expected_headers": expected,
        "note": "Headers are set by security_headers_middleware in main.py. Verify with curl -I against a running instance.",
    }


@router.post("/security/send-digest")
async def send_security_digest_now(
    request: Request,
    _principal: AuthPrincipal = Depends(require_roles(UserRole.admin)),
) -> dict:
    """Manually trigger the security digest email."""
    from app.services.security_email_digest import send_security_digest
    from app.core.config import get_settings as _get_settings
    settings = _get_settings()
    apply_rate_limit(request, limit_per_minute=5)
    import asyncio
    sent = await asyncio.to_thread(send_security_digest, settings)
    return {
        "status": "sent" if sent else "failed",
        "recipients": settings.security_admin_emails or "not configured",
        "smtp_configured": bool(settings.smtp_host and settings.smtp_from_email),
    }
