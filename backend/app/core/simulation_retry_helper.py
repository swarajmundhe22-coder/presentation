"""
Phase 2.2 — Backend Failure Recovery.

Provides simulation-level retry logic with:
  - Request timeout (default 15 seconds)
  - Automatic retry with exponential backoff (1s → 2s → 4s)
  - Graceful fallback to deterministic local computation
  - Clear user-facing error messages with recovery guidance
"""

from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass, field
from datetime import datetime, timezone
from functools import wraps
from typing import Any, Callable, Coroutine, TypeVar

from app.core.config import get_settings

logger = logging.getLogger("pcm.simulation.retry")

T = TypeVar("T")

# ── Error types ──────────────────────────────────────────────────────


class SimulationTimeoutError(TimeoutError):
    """Raised when a simulation exceeds the configured timeout."""

    def __init__(self, timeout_seconds: float, context: str = "") -> None:
        self.timeout_seconds = timeout_seconds
        self.context = context
        super().__init__(
            f"Simulation timed out after {timeout_seconds:.0f}s"
            + (f" [{context}]" if context else "")
        )


class SimulationRetryExhaustedError(RuntimeError):
    """Raised when all retry attempts have been exhausted."""

    def __init__(self, attempts: int, last_error: str, context: str = "") -> None:
        self.attempts = attempts
        self.last_error = last_error
        self.context = context
        super().__init__(
            f"Simulation failed after {attempts} retries: {last_error}"
            + (f" [{context}]" if context else "")
        )


class SimulationFallbackTriggered(Exception):
    """Signals that a fallback computation was used."""

    def __init__(self, reason: str, fallback_result: Any = None) -> None:
        self.reason = reason
        self.fallback_result = fallback_result
        super().__init__(f"Fallback triggered: {reason}")


# ── Retry configuration ──────────────────────────────────────────────


@dataclass
class RetryPolicy:
    """Configuration for simulation retry behaviour."""

    max_attempts: int = 3
    base_delay_seconds: float = 1.0
    max_delay_seconds: float = 4.0
    timeout_seconds: float = 15.0
    backoff_factor: float = 2.0
    jitter: bool = True

    # Fallback configuration
    enable_fallback: bool = True
    fallback_on_timeout: bool = True
    fallback_on_any_error: bool = False

    # Error messages
    user_message_timeout: str = (
        "The simulation is taking longer than expected. "
        "This may be due to complex environmental conditions or high traffic. "
        "Please try again or use the Quick Estimate option for faster results."
    )
    user_message_retry_exhausted: str = (
        "The simulation could not complete after multiple attempts. "
        "This may indicate a transient system issue. "
        "Please try again later, or contact support if the problem persists."
    )
    user_message_fallback: str = (
        "The full simulation encountered an issue. "
        "A conservative estimate has been provided based on available data. "
        "Please review the results and consider re-running when the system is less busy."
    )
    recovery_guidance: str = (
        "Suggested actions:\n"
        "1. Wait a few moments and try again.\n"
        "2. Reduce the simulation complexity (fewer materials, shorter exposure).\n"
        "3. Use a pre-calibrated region pack instead of auto-detection.\n"
        "4. Contact Predictive Corrosion Modeling support if the issue persists."
    )


# ── Fallback result ──────────────────────────────────────────────────


@dataclass
class FallbackResult:
    """Wraps a result that was obtained via fallback computation."""

    result: Any
    fallback_reason: str
    fallback_timestamp: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    fallback_is_conservative: bool = True
    original_error: str | None = None
    retry_attempts_made: int = 0


# ── Retry executor ───────────────────────────────────────────────────


async def run_with_timeout(
    coro: Coroutine[Any, Any, T],
    timeout_seconds: float,
    context: str = "",
) -> T:
    """Run a coroutine with a timeout, raising SimulationTimeoutError on expiry."""
    try:
        return await asyncio.wait_for(coro, timeout=timeout_seconds)
    except asyncio.TimeoutError:
        raise SimulationTimeoutError(timeout_seconds, context) from None


async def execute_with_retry(
    operation: Callable[..., Coroutine[Any, Any, T]],
    *args: Any,
    policy: RetryPolicy | None = None,
    context: str = "",
    fallback_operation: Callable[..., Coroutine[Any, Any, T]] | None = None,
    **kwargs: Any,
) -> T:
    """
    Execute a simulation operation with timeout, retry, and optional fallback.

    Behaviour:
      1. Run the operation with the configured timeout.
      2. On timeout or error, wait with exponential backoff (1s → 2s → 4s).
      3. Retry up to `max_attempts` times.
      4. If all attempts fail and a fallback is available, execute the fallback.
      5. If no fallback is available, raise SimulationRetryExhaustedError.

    Returns:
        The result from the primary operation, or a FallbackResult if fallback was used.

    Raises:
        SimulationRetryExhaustedError: If all retries are exhausted and no fallback.
    """
    policy = policy or RetryPolicy()
    last_error: Exception | None = None
    attempt = 0

    for attempt in range(1, policy.max_attempts + 1):
        try:
            logger.info(
                "Simulation attempt %d/%d [%s]",
                attempt,
                policy.max_attempts,
                context or "no context",
            )
            result = await run_with_timeout(
                operation(*args, **kwargs),
                timeout_seconds=policy.timeout_seconds,
                context=f"{context} attempt={attempt}",
            )
            if attempt > 1:
                logger.info("Simulation succeeded on attempt %d [%s]", attempt, context)
            return result

        except SimulationTimeoutError as e:
            last_error = e
            logger.warning(
                "Simulation timeout (attempt %d/%d) [%s]: %.1fs",
                attempt,
                policy.max_attempts,
                context,
                policy.timeout_seconds,
            )
            if attempt < policy.max_attempts:
                await _backoff_delay(attempt, policy)

        except Exception as e:
            last_error = e
            logger.error(
                "Simulation error (attempt %d/%d) [%s]: %s: %s",
                attempt,
                policy.max_attempts,
                context,
                type(e).__name__,
                str(e),
            )
            if attempt < policy.max_attempts:
                await _backoff_delay(attempt, policy)
            else:
                break

    # All retries exhausted — try fallback
    if policy.enable_fallback and fallback_operation is not None:
        try:
            logger.info("Attempting fallback computation [%s]", context)
            fallback_result = await fallback_operation(*args, **kwargs)
            return FallbackResult(  # type: ignore[return-value]
                result=fallback_result,
                fallback_reason=str(last_error) if last_error else "Unknown error",
                original_error=str(last_error) if last_error else None,
                retry_attempts_made=attempt,
            )
        except Exception as fb_error:
            logger.error("Fallback also failed [%s]: %s", context, str(fb_error))
            raise SimulationRetryExhaustedError(
                attempts=attempt,
                last_error=str(last_error) if last_error else "Unknown error",
                context=context,
            ) from fb_error

    # No fallback available
    raise SimulationRetryExhaustedError(
        attempts=attempt,
        last_error=str(last_error) if last_error else "Unknown error",
        context=context,
    )


async def _backoff_delay(attempt: int, policy: RetryPolicy) -> None:
    """Sleep with exponential backoff and optional jitter."""
    import random

    delay = min(
        policy.base_delay_seconds * (policy.backoff_factor ** (attempt - 1)),
        policy.max_delay_seconds,
    )
    if policy.jitter:
        delay *= random.uniform(0.85, 1.15)  # nosec B311
    await asyncio.sleep(delay)


# ── Decorator form ───────────────────────────────────────────────────


def with_simulation_recovery(
    policy: RetryPolicy | None = None,
    context: str = "",
    fallback: Callable[..., Coroutine[Any, Any, T]] | None = None,
) -> Callable:
    """Decorator that wraps an async function with retry and fallback."""

    def decorator(
        func: Callable[..., Coroutine[Any, Any, T]],
    ) -> Callable[..., Coroutine[Any, Any, T]]:
        @wraps(func)
        async def wrapper(*args: Any, **kwargs: Any) -> T:
            return await execute_with_retry(
                func,
                *args,
                policy=policy,
                context=context or func.__name__,
                fallback_operation=fallback,
                **kwargs,
            )

        return wrapper

    return decorator


# ── Public API for error messages ────────────────────────────────────


def get_user_error_message(error: Exception) -> dict[str, str]:
    """
    Return a user-facing error response for a simulation exception.
    """
    policy = RetryPolicy()

    if isinstance(error, SimulationTimeoutError):
        return {
            "error_type": "timeout",
            "message": policy.user_message_timeout,
            "recovery_guidance": policy.recovery_guidance,
            "retry_after_seconds": str(policy.base_delay_seconds),
        }
    if isinstance(error, SimulationRetryExhaustedError):
        return {
            "error_type": "retry_exhausted",
            "message": policy.user_message_retry_exhausted,
            "recovery_guidance": policy.recovery_guidance,
            "attempts": str(error.attempts),
        }
    if isinstance(error, SimulationFallbackTriggered):
        return {
            "error_type": "fallback",
            "message": policy.user_message_fallback,
            "recovery_guidance": policy.recovery_guidance,
            "fallback_reason": str(error),
        }
    # Generic error — NEVER expose str(error) to prevent internal leakage
    return {
        "error_type": "unknown",
        "message": "An unexpected error occurred. Please try again later.",
        "recovery_guidance": policy.recovery_guidance,
    }
