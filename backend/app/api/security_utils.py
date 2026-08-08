"""
SECURITY: Centralized error handling utilities.

All route files should use safe_error_response() instead of detail=str(exc)
to prevent internal error details (DB errors, file paths, algorithm internals)
from leaking to clients.
"""
from __future__ import annotations

import logging
from typing import Any

from fastapi import HTTPException

logger = logging.getLogger("pcm.security")

# Maps internal exception types to safe, user-facing messages
_ERROR_MESSAGES: dict[type, str] = {
    # Not found
    "not_found": "The requested resource was not found.",
    # Conflict
    "conflict": "A conflict occurred with the current state of the resource.",
    # Persistence
    "persistence": "A storage error occurred. Please try again.",
    # Quota
    "quota": "You have exceeded your usage quota.",
    # Validation
    "validation": "The request contains invalid parameters.",
    # Timeout
    "timeout": "The operation timed out. Please try again.",
    # Permission
    "permission": "You do not have permission to perform this action.",
    # Generic
    "internal": "An internal error occurred. Please contact support.",
}


def safe_error_response(
    exc: Exception,
    status_code: int = 500,
    context: str = "",
    include_detail: bool = False,
) -> HTTPException:
    """
    Create an HTTPException with a safe, non-leaking error message.

    Args:
        exc: The original exception (logged internally, never exposed)
        status_code: HTTP status code
        context: Optional context for logging (e.g., endpoint name)
        include_detail: If True, include sanitized error type (NOT message)

    Returns:
        HTTPException with safe message
    """
    # Log the full error internally for debugging
    exc_type = type(exc).__name__
    logger.error(
        "Route error [%s]: %s: %s",
        context or "unknown",
        exc_type,
        exc,
        exc_info=True,
    )

    # Build safe message based on status code or exception type
    if status_code == 404:
        detail = "The requested resource was not found."
    elif status_code == 409:
        detail = "A conflict occurred with the current state of the resource."
    elif status_code == 422:
        detail = "The request contains invalid parameters."
    elif status_code == 429:
        detail = "Too many requests. Please slow down."
    elif status_code == 503:
        detail = "The service is temporarily unavailable. Please try again later."
    elif "not found" in str(exc).lower():
        detail = "The requested resource was not found."
    elif "already" in str(exc).lower():
        detail = "A conflict occurred with the current state of the resource."
    else:
        detail = "An internal error occurred. Please contact support."

    # Optionally include sanitized error type (NOT the message)
    if include_detail and exc_type:
        detail = f"{detail} (ref: {exc_type})"

    return HTTPException(status_code=status_code, detail=detail)


def safe_route_error(
    exc: Exception,
    status_code: int = 500,
    context: str = "",
    log_level: str = "error",
) -> None:
    """
    Log a route error securely. Call this in except blocks before raising.

    Usage:
        except ValueError as exc:
            safe_route_error(exc, status_code=400, context="generate_report")
            raise HTTPException(status_code=400, detail="Invalid request parameters")
    """
    exc_type = type(exc).__name__
    if log_level == "error":
        logger.error(
            "Route error [%s]: %s: %s", context or "unknown", exc_type, exc,
            exc_info=True,
        )
    elif log_level == "warning":
        logger.warning(
            "Route warning [%s]: %s: %s", context or "unknown", exc_type, exc,
        )
    else:
        logger.info(
            "Route info [%s]: %s: %s", context or "unknown", exc_type, exc,
        )
