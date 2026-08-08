"""
Security Monitor — Brute-force tracking and login pattern analytics.

Shared state for per-IP brute-force protection and security dashboard.
Used by:
  - auth_routes.py: writes failed attempts, checks lockouts
  - ops_routes.py: reads state for security dashboard endpoint

Thread-safe: all shared state mutations are guarded by a threading.Lock.
"""
from __future__ import annotations

import logging
import threading
import time as _time
from collections import defaultdict, deque

from fastapi import HTTPException, status

__all__ = [
    "check_brute_force",
    "record_failed_login",
    "record_successful_login",
    "clear_failed_logins",
    "get_security_dashboard",
    "get_brute_force_state_snapshot",
]

logger = logging.getLogger("pcm.security")
_lock = threading.Lock()

# ── Per-IP brute-force state ──────────────────────────────────────────
# Tracks failed login attempts per IP address with progressive lockout.
# First lockout: 5 minutes, doubles each subsequent lockout up to 1 hour max.
_failed_logins: dict[str, list[float]] = {}   # ip -> [timestamps]
_lockouts: dict[str, float] = {}               # ip -> lockout_expires_at
_lockout_multiplier: dict[str, int] = {}       # ip -> current multiplier (doubles)

_MAX_ATTEMPTS = 5          # Failed attempts before lockout
_ATTEMPT_WINDOW = 300      # 5-minute sliding window
_INITIAL_LOCKOUT = 300     # 5 minutes
_MAX_LOCKOUT = 3600        # 1 hour cap

# ── Login event log (for dashboard) — O(1) deque with max length ──────
_login_events: deque[dict] = deque(maxlen=500)
_lockout_events: deque[dict] = deque(maxlen=200)


def _mask_email(email: str) -> str:
    """Mask email for dashboard display to prevent PII leakage.

    Examples:
        'john@company.com'  -> 'j***@company.com'
        'a@b.com'          -> '**@b.com'
        ''                  -> '***'
    """
    if not email or "@" not in email:
        return "***"
    local, domain = email.rsplit("@", 1)
    if len(local) <= 1:
        return f"**@{domain}"
    return f"{local[0]}{'*' * (len(local) - 1)}@{domain}"


def check_brute_force(ip: str) -> None:
    """Raise HTTPException if IP is locked out due to brute-force attempts.

    SECURITY: Check and raise happen inside the same lock acquisition
    to prevent TOCTOU race conditions between concurrent requests.
    """
    now = _time.time()
    with _lock:
        expires = _lockouts.get(ip, 0.0)
        # Clean expired lockout
        if expires > 0 and now >= expires:
            _lockouts.pop(ip, None)
            _lockout_multiplier.pop(ip, None)
            expires = 0.0

        if expires > 0 and now < expires:
            remaining = int(expires - now)
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail={
                    "code": "account_locked",
                    "message": f"Too many failed attempts. Try again in {remaining} seconds.",
                    "retry_after_seconds": remaining,
                },
            )


def record_failed_login(ip: str, email: str = "") -> None:
    """Record a failed login attempt. Triggers lockout if threshold exceeded."""
    now = _time.time()
    lockout_seconds_val = 0
    with _lock:
        _failed_logins.setdefault(ip, [])
        _failed_logins[ip].append(now)
        _failed_logins[ip] = [t for t in _failed_logins[ip] if now - t < _ATTEMPT_WINDOW]

        _login_events.append({
            "timestamp": now, "ip": ip, "email": email, "success": False,
        })

        if len(_failed_logins[ip]) >= _MAX_ATTEMPTS:
            multiplier = _lockout_multiplier.get(ip, 1)
            lockout_seconds_val = min(_INITIAL_LOCKOUT * multiplier, _MAX_LOCKOUT)
            _lockouts[ip] = now + lockout_seconds_val
            _lockout_multiplier[ip] = multiplier * 2
            _failed_logins.pop(ip, None)

            _lockout_events.append({
                "timestamp": now, "ip": ip, "email": email,
                "lockout_seconds": lockout_seconds_val,
                "lockout_until": now + lockout_seconds_val,
            })

    if lockout_seconds_val > 0:
        logger.warning(
            "BRUTE_FORCE_LOCKOUT ip=%s lockout_seconds=%d",
            ip, lockout_seconds_val,
        )


def record_successful_login(ip: str, email: str = "") -> None:
    """Record a successful login event for the dashboard."""
    now = _time.time()
    with _lock:
        _login_events.append({
            "timestamp": now, "ip": ip, "email": email, "success": True,
        })


def clear_failed_logins(ip: str) -> None:
    """Clear failed attempts on successful login."""
    with _lock:
        _failed_logins.pop(ip, None)
        _lockout_multiplier.pop(ip, None)


# ── Dashboard data accessors ──────────────────────────────────────────

def get_security_dashboard(
    since: float | None = None,
    until: float | None = None,
    ip_filter: str | None = None,
) -> dict:
    """
    Return aggregated security dashboard data for the ops endpoint.

    Includes:
      - Active lockouts count and details
      - Failed login patterns (top IPs, top emails)
      - Recent lockout events
      - Recent login events (success + failure)

    SECURITY: Emails are masked to prevent PII leakage.

    Args:
        since: Unix timestamp — only include events after this time.
        until: Unix timestamp — only include events before this time.
        ip_filter: Optional IP address to filter events by.
    """
    now = _time.time()

    with _lock:
        lockouts_snapshot = dict(_lockouts)
        events_snapshot = list(_login_events)
        lockout_events_snapshot = list(_lockout_events)

    # Apply time/IP filters
    def _matches_filter(e: dict) -> bool:
        if since and e.get("timestamp", 0) < since:
            return False
        if until and e.get("timestamp", 0) > until:
            return False
        if ip_filter and e.get("ip") != ip_filter:
            return False
        return True

    if since or until or ip_filter:
        events_snapshot = [e for e in events_snapshot if _matches_filter(e)]
        lockout_events_snapshot = [e for e in lockout_events_snapshot if _matches_filter(e)]

    # Active lockouts (also filtered by ip_filter for consistency)
    active_lockouts = []
    for ip, expires in lockouts_snapshot.items():
        if now < expires:
            if ip_filter and ip != ip_filter:
                continue
            remaining = int(expires - now)
            active_lockouts.append({
                "ip": ip,
                "lockout_remaining_seconds": remaining,
                "lockout_until": expires,
            })

    # Failed login patterns — top offending IPs
    ip_failure_counts: dict[str, int] = defaultdict(int)
    email_failure_counts: dict[str, int] = defaultdict(int)
    for event in events_snapshot:
        if not event["success"]:
            ip_failure_counts[event["ip"]] += 1
            if event["email"]:
                email_failure_counts[event["email"]] += 1

    top_offending_ips = sorted(
        ip_failure_counts.items(), key=lambda x: x[1], reverse=True
    )[:10]

    top_offending_emails = sorted(
        email_failure_counts.items(), key=lambda x: x[1], reverse=True
    )[:10]

    # Recent events (last 50) — emails masked for PII protection
    recent_events = [
        {
            "timestamp": e["timestamp"],
            "ip": e["ip"],
            "email": _mask_email(e.get("email", "")),
            "success": e["success"],
        }
        for e in events_snapshot[-50:]
    ]

    recent_lockouts = [
        {
            "timestamp": e["timestamp"],
            "ip": e["ip"],
            "email": _mask_email(e.get("email", "")),
            "lockout_seconds": e["lockout_seconds"],
        }
        for e in lockout_events_snapshot[-20:]
    ]

    # Summary stats
    total_events = len(events_snapshot)
    successful = sum(1 for e in events_snapshot if e["success"])
    failed = total_events - successful
    failure_rate = round(failed / total_events * 100, 1) if total_events > 0 else 0.0

    return {
        "summary": {
            "total_login_events": total_events,
            "successful_logins": successful,
            "failed_logins": failed,
            "failure_rate_percent": failure_rate,
            "active_lockouts": len(active_lockouts),
            "unique_offending_ips": len(ip_failure_counts),
        },
        "active_lockouts": active_lockouts,
        "top_offending_ips": [{"ip": ip, "failures": count} for ip, count in top_offending_ips],
        "top_offending_emails": [{"email": _mask_email(email), "failures": count} for email, count in top_offending_emails],
        "recent_lockout_events": recent_lockouts,
        "recent_login_events": recent_events,
    }


def get_brute_force_state_snapshot() -> dict:
    """Return raw brute-force state for debugging/introspection."""
    now = _time.time()
    with _lock:
        return {
            "failed_login_ips": len(_failed_logins),
            "active_lockouts": sum(1 for e in _lockouts.values() if now < e),
            "total_lockout_events": len(_lockout_events),
            "total_login_events": len(_login_events),
        }
