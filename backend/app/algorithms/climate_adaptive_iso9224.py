"""
Phase 3.2 — Climate-Adaptive ISO 9224 Degradation Modelling.

Extends ISO 9224 long-term corrosion progression with climate-adaptive
exponents derived from regional environmental conditions.

Standard ISO 9224 uses fixed exponents (n):
  - C1-C4: n = 0.5  (parabolic, diffusion-controlled)
  - C5:    n = 0.6
  - CX:    n = 0.7  (linear, no protection)

This module replaces the fixed exponents with climate-adaptive values
based on temperature, humidity, chloride, and UV exposure.

Reference: ISO 9224:2012 Clause 5 — Long-term corrosion of metals
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from enum import Enum

from app.algorithms.global_corrosion_model import RegionCalibrationPack


class CorrosivityCategory(str, Enum):
    C1 = "C1"
    C2 = "C2"
    C3 = "C3"
    C4 = "C4"
    C5 = "C5"
    CX = "CX"


@dataclass(frozen=True)
class ClimateAdaptiveParams:
    """
    Climate-adaptive long-term corrosion parameters.

    The exponent 'n' controls the time-dependence of corrosion:
      d(t) = r₁ · tⁿ
    where r₁ is the first-year corrosion rate and t is time in years.

    Traditional ISO 9224 uses fixed n values per category.
    Climate-adaptive approach adjusts n based on environmental factors.
    """

    n_exponent: float
    time_to_stabilization_years: float
    steady_state_rate_ratio: float  # Ratio of steady-state rate to first-year rate
    confidence_factor: float  # 0-1, how well the environment is characterised
    description: str


# ── Base exponent by category (ISO 9224) ─────────────────────────────

ISO9224_BASE_EXPONENTS: dict[CorrosivityCategory, float] = {
    CorrosivityCategory.C1: 0.5,
    CorrosivityCategory.C2: 0.5,
    CorrosivityCategory.C3: 0.5,
    CorrosivityCategory.C4: 0.5,
    CorrosivityCategory.C5: 0.6,
    CorrosivityCategory.CX: 0.7,
}


# ── Climate-adaptive exponent adjustment ─────────────────────────────


def _compute_climate_adaptive_exponent(
    base_n: float,
    *,
    temperature_c: float,
    relative_humidity_pct: float,
    chloride_ppm: float,
    uv_index: float,
    time_of_wetness_hours: float,
) -> float:
    """
    Compute a climate-adaptive exponent 'n' based on environmental conditions.

    Physical basis:
      - High humidity + temperature: more sustained electrolyte → more linear (n → 1.0)
      - High chloride: breaks down protective rust layers → more linear (n → 1.0)
      - High UV: degrades protective layers → more linear (n → 1.0)
      - Dry/cold conditions: protective layers form → more parabolic (n → 0.3-0.4)

    The base exponent is adjusted by environmental factors, with the result
    clamped to [0.25, 0.95] to remain physically plausible.
    """
    # Humidity factor: RH > 80% sustains electrolyte film
    if relative_humidity_pct >= 80:
        rh_factor = 1.0 + (relative_humidity_pct - 80.0) / 20.0 * 0.30
    elif relative_humidity_pct >= 60:
        rh_factor = 1.0 + (relative_humidity_pct - 60.0) / 20.0 * 0.15
    elif relative_humidity_pct >= 40:
        rh_factor = 0.85 + (relative_humidity_pct - 40.0) / 20.0 * 0.15
    else:
        rh_factor = 0.70  # Very dry — protective layers form quickly
    rh_factor = max(0.60, min(1.40, rh_factor))

    # Temperature factor: Arrhenius-type acceleration of diffusion
    temp_factor = 1.0 + (temperature_c - 20.0) * 0.008
    temp_factor = max(0.80, min(1.30, temp_factor))

    # Chloride factor: Cl⁻ breaks down passive/protective layers
    if chloride_ppm > 1000:
        cl_factor = 1.0 + math.log10(chloride_ppm / 100.0) * 0.10
    elif chloride_ppm > 100:
        cl_factor = 1.0 + math.log10(chloride_ppm / 100.0) * 0.05
    else:
        cl_factor = 1.0
    cl_factor = max(0.90, min(1.35, cl_factor))

    # UV factor: UV degrades protective rust layers and coatings
    uv_factor = 1.0 + max(0.0, uv_index - 5.0) * 0.02
    uv_factor = max(0.95, min(1.20, uv_factor))

    # Time-of-wetness factor: more wetness = more sustained corrosion
    tow_factor = 1.0
    annual_hours = 365.25 * 24.0
    if time_of_wetness_hours > 0:
        tow_ratio = time_of_wetness_hours / annual_hours
        tow_factor = 0.7 + tow_ratio * 0.6  # Range: 0.7 (dry) to 1.3 (wet)
    tow_factor = max(0.70, min(1.30, tow_factor))

    # Composite adjustment
    adjustment = (rh_factor + temp_factor + cl_factor + uv_factor + tow_factor) / 5.0

    # Scale: if adjustment > 1.0, exponent increases (more linear)
    # If adjustment < 1.0, exponent decreases (more parabolic)
    if adjustment >= 1.0:
        n_adaptive = base_n + (adjustment - 1.0) * 0.4
    else:
        n_adaptive = base_n - (1.0 - adjustment) * 0.3

    return max(0.25, min(0.95, n_adaptive))


# ── Public API ───────────────────────────────────────────────────────


def compute_climate_adaptive_degradation(
    category: CorrosivityCategory | str,
    *,
    temperature_c: float,
    relative_humidity_pct: float,
    chloride_ppm: float,
    uv_index: float = 5.0,
    time_of_wetness_hours: float = 2500.0,
    region_pack: RegionCalibrationPack | None = None,
) -> ClimateAdaptiveParams:
    """
    Compute climate-adaptive long-term corrosion parameters.

    This is the main entry point for Phase 3.2. It replaces the fixed
    ISO 9224 exponents with values that adapt to the local environment.

    Args:
        category: ISO 9223 corrosivity category (C1-CX).
        temperature_c: Annual mean temperature (°C).
        relative_humidity_pct: Annual mean relative humidity (%).
        chloride_ppm: Chloride concentration (ppm).
        uv_index: Annual mean UV index (0-20).
        time_of_wetness_hours: Annual time of wetness (hours).
        region_pack: Optional region calibration pack for refinement.

    Returns:
        ClimateAdaptiveParams with the adaptive exponent and metadata.
    """
    # Normalize category
    if isinstance(category, str):
        try:
            cat = CorrosivityCategory(category.upper())
        except ValueError:
            cat = CorrosivityCategory.C3  # Default to moderate
    else:
        cat = category

    base_n = ISO9224_BASE_EXPONENTS.get(cat, 0.5)

    # Apply region pack refinement if available
    if region_pack is not None:
        temperature_c = temperature_c * region_pack.temperature_multiplier
        relative_humidity_pct = min(100.0, relative_humidity_pct * region_pack.humidity_multiplier)
        chloride_ppm = chloride_ppm * region_pack.chloride_multiplier
        uv_index = uv_index * region_pack.uv_multiplier
        time_of_wetness_hours = min(365.25 * 24.0, time_of_wetness_hours * region_pack.humidity_multiplier)

    n_adaptive = _compute_climate_adaptive_exponent(
        base_n,
        temperature_c=temperature_c,
        relative_humidity_pct=relative_humidity_pct,
        chloride_ppm=chloride_ppm,
        uv_index=uv_index,
        time_of_wetness_hours=time_of_wetness_hours,
    )

    # Time to stabilization (years) — inversely related to corrosion activity
    if n_adaptive > 0.7:
        stabilization = 8.0  # Active environment — slow stabilisation
    elif n_adaptive > 0.55:
        stabilization = 12.0  # Moderate
    else:
        stabilization = 18.0  # Passive environment — fast stabilisation

    # Steady-state rate ratio (relative to first-year rate)
    # Higher n = less protection = higher steady-state relative rate
    steady_state_ratio = 0.2 + (n_adaptive - 0.3) * 0.6
    steady_state_ratio = max(0.10, min(0.80, steady_state_ratio))

    # Confidence in the adaptive estimate
    confidence = 0.85 - abs(n_adaptive - 0.5) * 0.3
    confidence = max(0.50, min(0.95, confidence))

    # Build description
    if n_adaptive > 0.7:
        desc = (
            f"Climate-adaptive exponent n={n_adaptive:.3f}: corrosion progression is nearly linear, "
            f"indicating sustained aggressive conditions with minimal protective layer formation. "
            f"Typical of high-humidity coastal or tropical environments."
        )
    elif n_adaptive > 0.55:
        desc = (
            f"Climate-adaptive exponent n={n_adaptive:.3f}: moderate protective layer formation, "
            f"consistent with typical inland environments with seasonal humidity variation."
        )
    else:
        desc = (
            f"Climate-adaptive exponent n={n_adaptive:.3f}: strongly parabolic progression with "
            f"effective protective layer formation. Typical of dry or cold environments where "
            f"corrosion products provide significant passivation."
        )

    return ClimateAdaptiveParams(
        n_exponent=round(n_adaptive, 3),
        time_to_stabilization_years=stabilization,
        steady_state_rate_ratio=round(steady_state_ratio, 3),
        confidence_factor=round(confidence, 3),
        description=desc,
    )


def long_term_corrosion_depth_adaptive(
    first_year_rate_mm: float,
    years: float,
    adaptive_params: ClimateAdaptiveParams,
) -> float:
    """
    Compute cumulative corrosion depth using the climate-adaptive exponent.

    d(t) = r₁ · tⁿ

    Where:
      r₁ = first-year corrosion rate (mm/year)
      t  = time (years)
      n  = climate-adaptive exponent

    After stabilization, corrosion continues at the steady-state rate.
    """
    if years <= 0:
        return 0.0

    n = adaptive_params.n_exponent
    t_stab = adaptive_params.time_to_stabilization_years

    if years <= t_stab:
        # Pre-stabilization: power law
        return first_year_rate_mm * (years ** n)
    else:
        # Post-stabilization: power law up to t_stab, then linear at steady-state rate
        depth_at_stab = first_year_rate_mm * (t_stab ** n)
        steady_rate = first_year_rate_mm * adaptive_params.steady_state_rate_ratio
        return depth_at_stab + steady_rate * (years - t_stab)


def remaining_life_adaptive(
    first_year_rate_mm: float,
    corrosion_allowance_mm: float,
    adaptive_params: ClimateAdaptiveParams,
    max_life_years: float = 999.0,
) -> float:
    """
    Estimate remaining life using climate-adaptive corrosion progression.

    Finds the time 't' such that cumulative corrosion depth equals
    the corrosion allowance.
    """
    if first_year_rate_mm <= 0 or corrosion_allowance_mm <= 0:
        return max_life_years

    n = adaptive_params.n_exponent
    t_stab = adaptive_params.time_to_stabilization_years
    steady_rate = first_year_rate_mm * adaptive_params.steady_state_rate_ratio

    # Try pre-stabilization first
    depth_at_stab = first_year_rate_mm * (t_stab ** n)
    if depth_at_stab >= corrosion_allowance_mm:
        # Life is within the stabilization period
        t = (corrosion_allowance_mm / first_year_rate_mm) ** (1.0 / n)
        return min(t, max_life_years)

    # Life extends beyond stabilization
    remaining = corrosion_allowance_mm - depth_at_stab
    t = t_stab + remaining / max(steady_rate, 0.0001)
    return min(t, max_life_years)
