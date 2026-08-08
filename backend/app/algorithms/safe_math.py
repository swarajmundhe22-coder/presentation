"""
Safe Math Utilities — Bulletproof Numerical Computation.

Provides shared helpers used across all algorithm modules:
  - safe_divide(): Never raises ZeroDivisionError
  - clamp(): Bounds a value within [lo, hi]
  - safe_float(): Rejects NaN / Inf / None with a fallback
  - safe_log / safe_log10 / safe_sqrt: Log/root operations with floor guard
  - safe_apply(): Decorator-style validation wrapper

All functions accept float | int and return float.
"""
from __future__ import annotations

import math
from typing import Callable, TypeVar

T = TypeVar("T", float, int)


def safe_float(value: T | float | None, fallback: float = 0.0) -> float:
    """Return a valid finite float, substituting *fallback* for NaN / Inf / None."""
    if value is None:
        return fallback
    try:
        v = float(value)
    except (ValueError, TypeError):
        return fallback
    if math.isnan(v) or math.isinf(v):
        return fallback
    return v


def clamp(value: float, lo: float, hi: float) -> float:
    """Constrain *value* to the inclusive interval [*lo*, *hi*]."""
    if lo > hi:
        lo, hi = hi, lo
    return max(lo, min(hi, safe_float(value, lo)))


def safe_divide(numerator: float, denominator: float, fallback: float = 0.0) -> float:
    """Divide *numerator* by *denominator*; return *fallback* on zero / NaN / Inf."""
    d = safe_float(denominator)
    if abs(d) < 1e-15:
        return fallback
    n = safe_float(numerator)
    result = n / d
    if math.isnan(result) or math.isinf(result):
        return fallback
    return result


def safe_log(value: float, fallback: float = 0.0) -> float:
    """Natural log with a positive floor (1e-15)."""
    v = safe_float(value, 1.0)
    if v <= 1e-15:
        return fallback
    return math.log(v)


def safe_log10(value: float, fallback: float = 0.0) -> float:
    """Base-10 log with a positive floor (1e-15)."""
    v = safe_float(value, 1.0)
    if v <= 1e-15:
        return fallback
    return math.log10(v)


def safe_sqrt(value: float, fallback: float = 0.0) -> float:
    """Square root with a floor at zero."""
    v = safe_float(value, 0.0)
    if v < 0:
        return fallback
    return math.sqrt(v)


def safe_exp(value: float, fallback: float = 1.0) -> float:
    """Exponential with result clamped to prevent overflow."""
    v = safe_float(value, 0.0)
    try:
        r = math.exp(min(v, 709.0))  # exp(>709) overflows float64
    except (OverflowError, ValueError):
        return fallback
    if math.isnan(r) or math.isinf(r):
        return fallback
    return r


def safe_pow(base: float, exponent: float, fallback: float = 0.0) -> float:
    """Power with domain validation."""
    b = safe_float(base, 1.0)
    e = safe_float(exponent, 1.0)
    try:
        r = b ** e
    except (ValueError, OverflowError, ZeroDivisionError):
        return fallback
    if math.isnan(r) or math.isinf(r):
        return fallback
    return r


def validate_inputs(**kwargs: float) -> None:
    """Raise ValueError if any keyword argument is NaN, Inf, or None."""
    bad = []
    for name, val in kwargs.items():
        if val is None:
            bad.append(name)
            continue
        try:
            v = float(val)
            if math.isnan(v) or math.isinf(v):
                bad.append(name)
        except (ValueError, TypeError):
            bad.append(name)
    if bad:
        raise ValueError(f"Invalid (NaN/Inf/None) input(s): {', '.join(bad)}")


def safe_apply(
    func: Callable[..., T],
    *args: object,
    fallback: T | None = None,
    **kwargs: object,
) -> T:
    """Execute *func* and return *fallback* on any arithmetic exception."""
    try:
        return func(*args, **kwargs)
    except (ValueError, ZeroDivisionError, OverflowError, TypeError, ArithmeticError):
        if fallback is not None:
            return fallback
        raise
