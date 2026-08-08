"""
Reliability-Based Assessment — Probability of Failure (PoF).

Implements load-resistance interference models for quantitative
risk assessment of corroding structures.

Uses the First-Order Reliability Method (FORM) to estimate the
probability of failure based on:
  - Resistance degradation (corrosion reducing wall thickness)
  - Load variability (environmental and operational loads)
  - Material property variability

References:
  - ISO 2394:2015 — Reliability of Structures
  - JCSS Probabilistic Model Code (2001)
  - EN 1990:2002 — Basis of Structural Design
  - API 580/581 — Risk-Based Inspection
  - NACE SP0809 — Risk-Based Pipeline Integrity
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from enum import Enum


class ReliabilityClass(str, Enum):
    RC1 = "RC1"     # Low — β ≥ 3.1, PoF ≤ 10⁻³ (50-yr)
    RC2 = "RC2"     # Medium — β ≥ 3.8, PoF ≤ 10⁻⁴ (50-yr)
    RC3 = "RC3"     # High — β ≥ 4.3, PoF ≤ 10⁻⁵ (50-yr)
    RC4 = "RC4"     # Very High — β ≥ 4.7, PoF ≤ 10⁻⁶ (50-yr)


@dataclass(frozen=True)
class ReliabilityInput:
    """Input parameters for reliability-based assessment."""
    nominal_resistance_mpa: float = 250.0      # Yield or ultimate strength
    resistance_mean_factor: float = 1.0        # Bias factor for resistance
    resistance_cov: float = 0.07               # Coefficient of variation for resistance
    applied_load_mean_mpa: float = 150.0       # Mean applied stress
    applied_load_cov: float = 0.20             # Coefficient of variation for loads
    load_type: str = "dead_load"               # dead_load, live_load, wind, seismic
    corrosion_rate_mm_per_year: float = 0.05
    initial_wall_thickness_mm: float = 12.0
    minimum_wall_thickness_mm: float = 6.0
    current_age_years: float = 0.0
    target_reliability_class: str = "RC2"      # Default target
    design_life_years: float = 50.0
    load_correlation_factor: float = 0.5  # Reserved for future multi-load extension       # ρ between loads (for combination)
    partial_safety_factor_resistance: float = 1.0  # γ_R
    partial_safety_factor_load: float = 1.0         # γ_Q


@dataclass(frozen=True)
class ReliabilityResult:
    """Reliability-based assessment result."""
    reliability_index_beta: float
    probability_of_failure: float
    reliability_class: ReliabilityClass
    meets_target: bool
    remaining_wall_thickness_mm: float
    corrosion_loss_mm: float
    margin_of_safety: float
    probability_at_design_life: float
    description: str
    recommendations: list[str] = field(default_factory=list)


# ── Standard Normal CDF approximation (Abramowitz & Stegun) ──────────

def _phi(x: float) -> float:
    """Standard normal PDF."""
    return math.exp(-0.5 * x * x) / math.sqrt(2.0 * math.pi)


def _Phi(x: float) -> float:
    """Standard normal CDF — Abramowitz & Stegun approximation."""
    # Rational approximation for -∞ < x < ∞
    if x < -8:
        return 0.0
    if x > 8:
        return 1.0

    if x < 0:
        return 1.0 - _Phi(-x)

    # Abramowitz & Stegun formula 26.2.17
    a1 = 0.254829592
    a2 = -0.284496736
    a3 = 1.421413741
    a4 = -1.453152027
    a5 = 1.061405429
    p = 0.3275911

    t = 1.0 / (1.0 + p * abs(x))
    erf_approx = 1.0 - (a1*t + a2*t**2 + a3*t**3 + a4*t**4 + a5*t**5) * math.exp(-x**2)
    return 0.5 * (1.0 + erf_approx)


def _inv_Phi(p: float) -> float:
    """Inverse standard normal CDF (percent-point function)."""
    if p <= 0:
        return -8.0
    if p >= 1:
        return 8.0

    # Rational approximation (Abramowitz & Stegun 26.2.23)
    if p < 0.5:
        return -_inv_Phi(1.0 - p)

    t = math.sqrt(-2.0 * math.log(1.0 - p))
    c0 = 2.515517
    c1 = 0.802853
    c2 = 0.010328
    d1 = 1.432788
    d2 = 0.189269
    d3 = 0.001308

    return t - (c0 + c1*t + c2*t**2) / (1.0 + d1*t + d2*t**2 + d3*t**3)


# ── FORM-based reliability calculation ───────────────────────────────

def compute_reliability_index(
    resistance_mean: float,
    resistance_std: float,
    load_mean: float,
    load_std: float,
) -> tuple[float, float]:
    """
    First-Order Reliability Method (FORM) — β index for R - S > 0.

    For R ~ N(μ_R, σ_R²) and S ~ N(μ_S, σ_S²), the reliability index is:
      β = (μ_R - μ_S) / √(σ_R² + σ_S²)

    And probability of failure:
      P_f = Φ(-β)

    Returns: (β, P_f)
    """
    combined_std = math.sqrt(resistance_std**2 + load_std**2)
    if combined_std < 1e-10:
        # Zero variability — deterministic assessment
        if resistance_mean > load_mean:
            return 8.0, 0.0  # Effectively zero probability
        else:
            return 0.0, 0.5  # 50/50

    beta = (resistance_mean - load_mean) / combined_std
    p_f = _Phi(-beta)

    return beta, p_f


def assess_reliability(
    input_data: ReliabilityInput,
) -> ReliabilityResult:
    """
    Complete reliability-based assessment for a corroding structure.

    Steps:
    1. Calculate current remaining wall thickness
    2. Compute resistance (from remaining wall)
    3. Combine load effects
    4. Calculate reliability index β and PoF
    5. Project reliability to design life
    6. Compare against target reliability class
    """
    # Corrosion loss
    corrosion_loss = input_data.corrosion_rate_mm_per_year * input_data.current_age_years
    remaining_wall = max(
        input_data.initial_wall_thickness_mm - corrosion_loss,
        0.0,
    )

    # Resistance: based on remaining wall (proportional to remaining thickness)
    wall_fraction = remaining_wall / input_data.initial_wall_thickness_mm
    resistance_mean = input_data.nominal_resistance_mpa * input_data.resistance_mean_factor * wall_fraction
    resistance_std = resistance_mean * input_data.resistance_cov

    # Applied load
    load_mean = input_data.applied_load_mean_mpa
    load_std = load_mean * input_data.applied_load_cov

    # Current reliability index
    beta, p_f = compute_reliability_index(resistance_mean, resistance_std, load_mean, load_std)

    # Margin of safety
    margin = (resistance_mean - load_mean) / max(load_mean, 1e-10)

    # Target reliability
    target_beta_map = {
        "RC1": 3.1,
        "RC2": 3.8,
        "RC3": 4.3,
        "RC4": 4.7,
    }
    target_beta = target_beta_map.get(input_data.target_reliability_class, 3.8)
    meets_target = beta >= target_beta

    # Project to design life
    future_loss = input_data.corrosion_rate_mm_per_year * input_data.design_life_years
    future_wall = max(input_data.initial_wall_thickness_mm - future_loss, 0.0)
    future_fraction = future_wall / input_data.initial_wall_thickness_mm
    future_resistance_mean = input_data.nominal_resistance_mpa * input_data.resistance_mean_factor * future_fraction
    future_resistance_std = future_resistance_mean * input_data.resistance_cov

    future_beta, future_p_f = compute_reliability_index(
        future_resistance_mean, future_resistance_std, load_mean, load_std
    )

    # Reliability class
    if beta >= 4.7:
        rc = ReliabilityClass.RC4
    elif beta >= 4.3:
        rc = ReliabilityClass.RC3
    elif beta >= 3.8:
        rc = ReliabilityClass.RC2
    else:
        rc = ReliabilityClass.RC1

    # Description
    desc = (
        f"Reliability index β = {beta:.2f} (P_f = {p_f:.2e}), "
        f"class {rc.value}. "
        f"{'MEETS' if meets_target else 'DOES NOT MEET'} target β = {target_beta:.1f} "
        f"({input_data.target_reliability_class})."
    )
    if future_p_f > 1e-4:
        desc += (
            f" Projected PoF at {input_data.design_life_years:.0f} years: "
            f"{future_p_f:.2e} (β = {future_beta:.2f})."
        )

    recommendations = []
    if not meets_target:
        recommendations.append(
            f"Reliability index ({beta:.2f}) below target ({target_beta:.1f}). "
            "Consider CP upgrade, coating repair, wall-thickness monitoring, or alloy upgrade."
        )
    if future_p_f > 1e-4:
        recommendations.append(
            f"Projected PoF ({future_p_f:.2e}) at design life exceeds RC2 limit (10⁻⁴). "
            "Implement additional integrity management measures."
        )
    if remaining_wall < input_data.minimum_wall_thickness_mm:
        recommendations.append(
            f"CRITICAL: Remaining wall ({remaining_wall:.1f} mm) < minimum safe thickness "
            f"({input_data.minimum_wall_thickness_mm:.1f} mm). Immediate action required."
        )

    return ReliabilityResult(
        reliability_index_beta=round(beta, 3),
        probability_of_failure=p_f,
        reliability_class=rc,
        meets_target=meets_target,
        remaining_wall_thickness_mm=round(remaining_wall, 2),
        corrosion_loss_mm=round(corrosion_loss, 3),
        margin_of_safety=round(margin, 3),
        probability_at_design_life=future_p_f,
        description=desc,
        recommendations=recommendations,
    )
