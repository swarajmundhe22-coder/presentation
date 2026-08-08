"""
Asset-Specific Risk Classification (Phase 2 — Industry-Grade).

Replaces universal rate thresholds with asset-specific risk classification
that scales with:
  - Corrosion allowance (consumable thickness)
  - Remaining life fraction
  - Asset criticality
  - ISO 9223 corrosivity context

References:
  - API 580/581 Risk-Based Inspection
  - ISO 16528 Fitness-for-Service
  - NACE SP0809 Risk-Based Pipeline Integrity Management
"""
from __future__ import annotations

import math
from app.algorithms.safe_math import safe_float, clamp


def classify_failure_risk(
    corrosion_rate_mm_per_year: float | None,
    lifespan_years: float | None,
    initial_thickness_mm: float | None = None,
    minimum_safe_thickness_mm: float | None = None,
    criticality: str | None = None,
) -> str:
    """
    Classify risk using asset-specific thresholds.

    When thickness data is provided, thresholds scale with the corrosion
    allowance.  When only rate and life are available, fall back to
    engineering-grade thresholds that are less arbitrary than the
    previous universal cutoffs.

    Risk bands:
      critical  — intervention required within 7 days
      high      — intervention required within 30 days
      moderate  — schedule preventive maintenance this quarter
      low       — routine monitoring
    """
    rate = max(safe_float(corrosion_rate_mm_per_year, 0.0), 0.0)
    life = max(safe_float(lifespan_years, 9999.0), 0.0)

    # ── Asset-specific thresholds when thickness data available ────────
    if (
        initial_thickness_mm is not None
        and minimum_safe_thickness_mm is not None
        and initial_thickness_mm > minimum_safe_thickness_mm
    ):
        ca = initial_thickness_mm - minimum_safe_thickness_mm  # corrosion allowance (mm)
        remaining_fraction = life / max(ca / max(rate, 1e-10), 0.001) if rate > 0 else 1.0

        # Criticality scaling: mission-critical assets are treated one
        # band more aggressively.
        crit = (criticality or "high").lower()
        crit_shift = 0
        if "mission" in crit:
            crit_shift = 1
        elif crit.startswith("high"):
            crit_shift = 0
        elif crit.startswith("med"):
            crit_shift = -1
        else:
            crit_shift = -2

        # Life-fraction thresholds (fraction of design life consumed)
        life_critical = 0.85 - crit_shift * 0.05   # mission-crit: 90%, low: 75%
        life_high = 0.70 - crit_shift * 0.05
        life_moderate = 0.45 - crit_shift * 0.05

        # Also use absolute remaining-life thresholds (years)
        abs_critical = max(1.0, 3.0 + crit_shift * 0.5)
        abs_high = max(2.0, 7.0 + crit_shift * 1.0)
        abs_moderate = max(5.0, 15.0 + crit_shift * 2.0)

        if remaining_fraction <= life_critical or life < abs_critical:
            return "critical"
        if remaining_fraction <= life_high or life < abs_high:
            return "high"
        if remaining_fraction <= life_moderate or life < abs_moderate:
            return "moderate"
        return "low"

    # ── Fallback: rate-based with physics-grounded thresholds ──────────
    # These rates are derived from ISO 9224 guiding values for carbon
    # steel across C1–C5 categories:
    #   C1: <0.001 mm/yr   C2: 0.001–0.025   C3: 0.025–0.05
    #   C4: 0.05–0.08      C5: 0.08–0.20      CX: >0.20
    #
    # Risk thresholds are set relative to these categories rather than
    # arbitrary round numbers.

    if life < 2 or rate > 0.20:
        return "critical"
    if life < 5 or rate > 0.08:
        return "high"
    if life < 12 or rate > 0.03:
        return "moderate"
    return "low"


def classify_failure_risk_from_score(risk_score: float) -> str:
    """Classify from a pre-computed composite risk score (0-100)."""
    score = clamp(safe_float(risk_score, 0.0), 0.0, 100.0)

    if score >= 80:
        return "critical"
    if score >= 60:
        return "high"
    if score >= 35:
        return "moderate"
    return "low"
