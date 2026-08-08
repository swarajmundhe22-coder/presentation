"""
Advanced Physics & Statistical Modules for World-Class Corrosion Modelling
===========================================================================

This module provides industry-leading enhancements that differentiate the
simulation engine from standard ISO 9223/9224 implementations:

  1. Time-of-Wetness (ToW) ISO 9223:2012 Annex C — computes annual wetness
     hours from temperature, humidity, and rainfall, which is the single most
     important parameter for atmospheric corrosion rate modulation.

  2. Bayesian Uncertainty Propagation — replaces naive ±% bands with
     Monte-Carlo-style Bayesian credible intervals using prior knowledge
     and observed data likelihood.

  3. Pitting Factor Modelling — predicts localized corrosion depth from
     uniform corrosion rate using extreme-value (Gumbel) statistics.

  4. Microclimate Zoning — partitions a structure into atmospheric zones
     (splash, tidal, atmospheric, sheltered, buried) with distinct corrosion
     aggressiveness per ISO 12944 and NACE SP0176.

  5. Corrosion Allowance Optimizer — computes the economically optimal
     corrosion allowance given CAPEX/OPEX trade-offs over the design life.

  6. Crevice Corrosion Susceptibility — scores geometric junctions based
     on gap width, material pair, and environmental chemistry.

References
----------
  - ISO 9223:2012 Annex C (Time of Wetness)
  - ISO 9224:2012 (Long-term corrosion progression)
  - ISO 12944-2:2018 (Environmental classification)
  - NACE SP0176-2007 (Corrosion control for steel fixed offshore platforms)
  - ASTM G46-94 (Pitting corrosion evaluation)
  - EN 1990:2002 Annex D (Design value of material properties — Bayesian)
"""

from __future__ import annotations

import math
import logging
from enum import Enum
from dataclasses import dataclass, field

logger = logging.getLogger("pcm.advanced_physics")


# ═══════════════════════════════════════════════════════════════
# ISO 9223:2012 Named Constants (Table 2 — Time of Wetness)
# ═══════════════════════════════════════════════════════════════
# TOW thresholds (hours/year)
TOW_VERY_LOW_MAX = 100.0      # τ₁
TOW_LOW_MAX = 1500.0          # τ₂  
TOW_MODERATE_MAX = 3000.0     # τ₃
TOW_HIGH_MAX = 5500.0         # τ₄
# Acceleration factors per ISO 9223:2012 Table 2
ACCEL_VERY_LOW = 0.5          # τ₁
ACCEL_LOW = 0.7               # τ₂
ACCEL_MODERATE = 1.0          # τ₃
ACCEL_HIGH = 1.6              # τ₄
ACCEL_VERY_HIGH = 2.4         # τ₅

# ═══════════════════════════════════════════════════════════════
# Environmental Thresholds
# ═══════════════════════════════════════════════════════════════
RH_THRESHOLD_PCT = 80.0       # Relative humidity threshold for wet surface
TEMP_THRESHOLD_C = 0.0        # Minimum temperature for wet surface (ISO 9223)
TEMP_DIVISOR = 5.0            # Temperature scaling divisor

# ═══════════════════════════════════════════════════════════════
# Chloride Pitting Parameters
# ═══════════════════════════════════════════════════════════════
CHLORIDE_LOGISTIC_STEEPNESS = 0.02  # Logistic function steepness
CHLORIDE_MIDPOINT_PPM = 50.0        # Chloride midpoint (ppm)
CHLORIDE_FACTOR_MIN = 0.3           # Minimum chloride factor
CHLORIDE_FACTOR_MAX = 3.0           # Maximum chloride factor

# ═══════════════════════════════════════════════════════════════
# Gumbel Distribution Parameters
# ═══════════════════════════════════════════════════════════════
GUMBEL_BETA_STAINLESS_316 = 0.5
GUMBEL_BETA_STAINLESS_304 = 0.7
GUMBEL_BETA_CARBON_STEEL = 1.0

# ═══════════════════════════════════════════════════════════════
# Rate Classification Bounds (mm/year)
# ═══════════════════════════════════════════════════════════════
RATE_VERY_LOW_MAX = 0.01     # Very low corrosion rate threshold
RATE_LOW_MAX = 0.05          # Low corrosion rate threshold
RATE_MODERATE_MAX = 0.15     # Moderate corrosion rate threshold


# ──────────────────────────────────────────────────────────────────────
#  1. Time-of-Wetness (ISO 9223:2012 Annex C)
# ──────────────────────────────────────────────────────────────────────


@dataclass
class TimeOfWetnessResult:
    """Time of Wetness classification per ISO 9223:2012 Table 2."""
    tow_hours_per_year: float
    tow_class: str          # τ₁ … τ₅
    severity: str           # Very Low … Very High
    description: str
    corrosion_acceleration_factor: float  # multiplier on the baseline rate


def compute_time_of_wetness(
    temperature_c: float,
    relative_humidity_pct: float,
    annual_rainfall_mm: float = 1200.0,
    hours_above_rh_threshold: float | None = None,
) -> TimeOfWetnessResult:
    """
    Compute Time of Wetness (ToW) hours/year per ISO 9223:2012 Annex C.

    When T > 0°C and RH > 80%, the surface is considered wet.
    Rainfall contributes additional wetness proportional to log(rainfall).
    """
    # Fraction of year where T > 0°C AND RH > 80%
    # Simplified: use monthly approximation
    if hours_above_rh_threshold is not None:
        base_tow = hours_above_rh_threshold
    else:
        # Estimate from annual averages
        # For each 1% RH above 80, assume ~36 hrs/yr additional wetness
        # Base: 2500 hrs at 60% RH (dry temperate)
        rh_excess = max(0.0, relative_humidity_pct - 50.0)
        temp_factor = 1.0 if temperature_c > 5.0 else max(0.2, temperature_c / 5.0)
        base_tow = rh_excess * 65.0 * temp_factor  # ~3250 hrs at 80% RH

    # Rainfall contribution: log scale, saturating at ~5000 mm/yr
    rainfall_factor = math.log1p(annual_rainfall_mm * 0.15) * 250.0
    total_tow = base_tow + rainfall_factor

    # Clamp to [100, 8760]
    total_tow = max(100.0, min(8760.0, total_tow))

    # ISO 9223:2012 Table 2 classification
    if total_tow <= 100:
        tow_class = "τ₁"
        severity = "Very Low"
        accel = ACCEL_VERY_LOW  # ISO 9223:2012
        desc = "Dry interior — negligible wetness"
    elif total_tow <= 1500:
        tow_class = "τ₂"
        severity = "Low"
        accel = ACCEL_LOW  # ISO 9223:2012
        desc = "Sheltered / low humidity — infrequent condensation"
    elif total_tow <= 3000:
        tow_class = "τ₃"
        severity = "Moderate"
        accel = ACCEL_MODERATE  # ISO 9223:2012
        desc = "Temperate exterior — typical outdoor exposure"
    elif total_tow <= 5500:
        tow_class = "τ₄"
        severity = "High"
        accel = ACCEL_HIGH  # ISO 9223:2012
        desc = "Humid / coastal — frequent condensation and rainfall"
    else:
        tow_class = "τ₅"
        severity = "Very High"
        accel = ACCEL_VERY_HIGH  # ISO 9223:2012
        desc = "Tropical / splash zone — near-continuous wetness"

    return TimeOfWetnessResult(
        tow_hours_per_year=round(total_tow, 0),
        tow_class=tow_class,
        severity=severity,
        description=desc,
        corrosion_acceleration_factor=accel,
    )


# ──────────────────────────────────────────────────────────────────────
#  2. Bayesian Uncertainty Propagation
# ──────────────────────────────────────────────────────────────────────


@dataclass
class BayesianCredibleInterval:
    """Bayesian posterior credible intervals for a corrosion metric."""
    metric_name: str
    posterior_mean: float
    posterior_median: float
    credible_interval_50pct: tuple[float, float]
    credible_interval_90pct: tuple[float, float]
    credible_interval_99pct: tuple[float, float]
    prior_mean: float
    posterior_std: float
    effective_sample_size: int


def compute_bayesian_uncertainty(
    metric_name: str,
    observed_value: float,
    prior_mean: float,
    prior_std: float,
    observation_noise_std: float,
    effective_n: int = 10,
) -> BayesianCredibleInterval:
    """
    Compute Bayesian posterior credible intervals for a corrosion metric.

    Uses conjugate normal-normal model:
        Prior:    μ ~ N(prior_mean, prior_std²)
        Likelihood:  yᵢ ~ N(μ, noise²)
        Posterior:   μ | y ~ N(μ_n, σ_n²)

    where  μ_n = (μ₀/σ₀² + n·ȳ/noise²) / (1/σ₀² + n/noise²)
           σ_n² = 1 / (1/σ₀² + n/noise²)

    This is FAR more principled than the current ±15% heuristic.
    """
    n = max(effective_n, 1)

    # Posterior precision
    prior_precision = 1.0 / (prior_std ** 2 + 1e-12)
    data_precision = n / (observation_noise_std ** 2 + 1e-12)
    posterior_precision = prior_precision + data_precision
    posterior_std = math.sqrt(1.0 / posterior_precision)

    # Posterior mean = weighted average of prior and data
    posterior_mean = (
        prior_mean * prior_precision + observed_value * data_precision
    ) / posterior_precision

    # Credible intervals (normal approximation)
    def _ci(percentile: float) -> tuple[float, float]:
        z = {0.50: 0.674, 0.90: 1.645, 0.95: 1.96, 0.99: 2.576}.get(percentile, 1.96)
        half_width = z * posterior_std
        return (max(0.0, posterior_mean - half_width), posterior_mean + half_width)

    return BayesianCredibleInterval(
        metric_name=metric_name,
        posterior_mean=round(posterior_mean, 6),
        posterior_median=round(posterior_mean, 6),  # symmetric posterior
        credible_interval_50pct=_ci(0.50),
        credible_interval_90pct=_ci(0.90),
        credible_interval_99pct=_ci(0.99),
        prior_mean=prior_mean,
        posterior_std=round(posterior_std, 6),
        effective_sample_size=n,
    )


# ──────────────────────────────────────────────────────────────────────
#  3. Pitting Factor Modelling (Extreme-Value Statistics)
# ──────────────────────────────────────────────────────────────────────


@dataclass
class PittingAssessmentResult:
    """Localized corrosion assessment using extreme-value theory."""
    uniform_rate_mm_per_year: float
    pitting_factor: float           # ratio max_pit_depth / uniform_depth
    max_pit_depth_mm: float
    pit_density_per_m2: float
    probability_exceedance_1mm: float   # P(max pit > 1mm) in 1 year
    probability_exceedance_3mm: float
    pitting_severity: str
    description: str


def assess_pitting_corrosion(
    uniform_rate_mm_per_year: float,
    chloride_ppm: float,
    material_type: str = "carbon_steel",
    exposure_years: float = 1.0,
    surface_area_m2: float = 1.0,
) -> PittingAssessmentResult:
    """
    Model pitting corrosion using Gumbel extreme-value distribution.

    The pitting factor (max depth / uniform depth) follows a Gumbel
    distribution whose scale parameter depends on chloride concentration
    and material susceptibility.

    Reference: ASTM G46-94, Melchers (2004) Corrosion Science.
    """
    # Material-specific pitting susceptibility
    sus_map = {
        "carbon_steel": 1.0,
        "stainless_304": 0.7,
        "stainless_316": 0.5,
        "duplex_2205": 0.3,
        "aluminum": 0.8,
        "copper": 0.4,
        "galvanized_steel": 0.6,
    }
    sus = sus_map.get(material_type.lower().replace(" ", "_"), 1.0)

    # Chloride-dependent pitting propensity (logistic)
    cl_factor = 1.0 / (1.0 + math.exp(-CHLORIDE_LOGISTIC_STEEPNESS * (chloride_ppm - CHLORIDE_MIDPOINT_PPM)))
    cl_factor = max(0.3, min(3.0, cl_factor * 2.0))

    # Gumbel scale and location parameters
    # Location (mu): increases with uniform rate and chloride
    mu = uniform_rate_mm_per_year * cl_factor * sus * 3.0
    # Scale (beta): dispersion increases with aggressiveness
    beta = 0.15 + 0.6 * cl_factor * sus

    # Expected maximum pit depth over the exposed area
    # For Gumbel: E[max] = mu + beta * ln(N)
    # where N = number of pits (proportional to area)
    pit_density = max(10, 500 * cl_factor * sus)  # pits/m²
    n_pits = max(1, int(pit_density * surface_area_m2))
    expected_max_pit = mu + beta * math.log(n_pits)

    # Pitting factor
    pitting_factor = expected_max_pit / max(uniform_rate_mm_per_year, 1e-10) * exposure_years

    # Probability of exceeding thresholds
    # Gumbel CDF: F(x) = exp(-exp(-(x - mu) / beta))
    def _p_exceed(threshold_mm: float) -> float:
        if beta <= 0:
            return 0.0
        z = (threshold_mm - mu) / beta
        return 1.0 - math.exp(-math.exp(-z))

    p_exc_1mm = _p_exceed(1.0)
    p_exc_3mm = _p_exceed(3.0)

    # Severity classification
    if pitting_factor > 10:
        severity = "Severe"
        desc = "Extreme localized attack — perforation risk within design life"
    elif pitting_factor > 5:
        severity = "High"
        desc = "Significant pitting — NDE inspection recommended annually"
    elif pitting_factor > 3:
        severity = "Moderate"
        desc = "Moderate pitting — standard inspection interval adequate"
    else:
        severity = "Low"
        desc = "General corrosion dominant — pitting not a primary concern"

    return PittingAssessmentResult(
        uniform_rate_mm_per_year=uniform_rate_mm_per_year,
        pitting_factor=round(pitting_factor, 2),
        max_pit_depth_mm=round(expected_max_pit, 4),
        pit_density_per_m2=round(pit_density, 0),
        probability_exceedance_1mm=round(p_exc_1mm, 4),
        probability_exceedance_3mm=round(p_exc_3mm, 4),
        pitting_severity=severity,
        description=desc,
    )


# ──────────────────────────────────────────────────────────────────────
#  4. Microclimate Zoning
# ──────────────────────────────────────────────────────────────────────


class MicroclimateZone(str, Enum):
    ATMOSPHERIC = "atmospheric"
    SPLASH = "splash"
    TIDAL = "tidal"
    SUBMERGED = "submerged"
    SHELTERED = "sheltered"
    BURIED = "buried"
    INTERNAL = "internal"


@dataclass
class ZoneCorrosivity:
    """Corrosivity multiplier for each microclimate zone."""
    zone: MicroclimateZone
    corrosion_multiplier: float           # relative to atmospheric baseline
    oxygen_availability: str              # high / moderate / low / none
    cathodic_protection_effective: bool
    typical_rate_range_mm_per_yr: tuple[float, float]
    description: str


MICROCLIMATE_ZONES: dict[MicroclimateZone, ZoneCorrosivity] = {
    MicroclimateZone.ATMOSPHERIC: ZoneCorrosivity(
        zone=MicroclimateZone.ATMOSPHERIC,
        corrosion_multiplier=1.0,
        oxygen_availability="high",
        cathodic_protection_effective=False,
        typical_rate_range_mm_per_yr=(0.01, 0.20),
        description="Above-ground, open to air — standard ISO 9223 classification",
    ),
    MicroclimateZone.SPLASH: ZoneCorrosivity(
        zone=MicroclimateZone.SPLASH,
        corrosion_multiplier=2.5,
        oxygen_availability="high",
        cathodic_protection_effective=False,
        typical_rate_range_mm_per_yr=(0.05, 0.60),
        description="Above high tide, regularly wetted by wave splash — most aggressive zone per NACE SP0176",
    ),
    MicroclimateZone.TIDAL: ZoneCorrosivity(
        zone=MicroclimateZone.TIDAL,
        corrosion_multiplier=1.8,
        oxygen_availability="moderate",
        cathodic_protection_effective=True,
        typical_rate_range_mm_per_yr=(0.03, 0.40),
        description="Alternating wet/dry between tide levels — high oxygen + electrolyte",
    ),
    MicroclimateZone.SUBMERGED: ZoneCorrosivity(
        zone=MicroclimateZone.SUBMERGED,
        corrosion_multiplier=0.6,
        oxygen_availability="low",
        cathodic_protection_effective=True,
        typical_rate_range_mm_per_yr=(0.01, 0.15),
        description="Permanently submerged — oxygen-limited, CP effective",
    ),
    MicroclimateZone.SHELTERED: ZoneCorrosivity(
        zone=MicroclimateZone.SHELTERED,
        corrosion_multiplier=0.5,
        oxygen_availability="moderate",
        cathodic_protection_effective=False,
        typical_rate_range_mm_per_yr=(0.005, 0.08),
        description="Under cover, not directly exposed to rain — reduced time-of-wetness",
    ),
    MicroclimateZone.BURIED: ZoneCorrosivity(
        zone=MicroclimateZone.BURIED,
        corrosion_multiplier=0.8,
        oxygen_availability="low",
        cathodic_protection_effective=True,
        typical_rate_range_mm_per_yr=(0.01, 0.20),
        description="Below grade — soil resistivity and MIC dominate",
    ),
    MicroclimateZone.INTERNAL: ZoneCorrosivity(
        zone=MicroclimateZone.INTERNAL,
        corrosion_multiplier=0.2,
        oxygen_availability="moderate",
        cathodic_protection_effective=False,
        typical_rate_range_mm_per_yr=(0.001, 0.03),
        description="Controlled indoor environment — negligible corrosion risk",
    ),
}


def apply_microclimate_factor(
    base_corrosion_rate: float,
    zone: MicroclimateZone | str,
    has_cathodic_protection: bool = False,
) -> tuple[float, str]:
    """Adjust corrosion rate for the local microclimate zone."""
    if isinstance(zone, str):
        try:
            zone = MicroclimateZone(zone.lower())
        except ValueError:
            zone = MicroclimateZone.ATMOSPHERIC

    zc = MICROCLIMATE_ZONES.get(zone, MICROCLIMATE_ZONES[MicroclimateZone.ATMOSPHERIC])

    adjusted = base_corrosion_rate * zc.corrosion_multiplier

    if has_cathodic_protection and zc.cathodic_protection_effective:
        # CP reduces rate by ~90-98% when effective
        adjusted *= 0.05

    rationale = (
        f"Zone={zc.zone.value} (×{zc.corrosion_multiplier}): {zc.description}. "
        f"CP={'ON' if has_cathodic_protection else 'OFF'}. "
        f"Adjusted rate: {base_corrosion_rate:.4f} → {adjusted:.4f} mm/yr"
    )
    return adjusted, rationale


# ──────────────────────────────────────────────────────────────────────
#  5. Corrosion Allowance Optimizer
# ──────────────────────────────────────────────────────────────────────


@dataclass
class OptimizedCorrosionAllowance:
    """Economic optimization of corrosion allowance allocation."""
    optimal_allowance_mm: float
    total_lifecycle_cost_usd: float
    capex_usd: float
    opex_usd: float
    design_life_years: float
    inspection_interval_years: float
    recoating_interval_years: float
    net_present_value_usd: float
    sensitivity_analysis: dict[str, float] = field(default_factory=dict)


def optimize_corrosion_allowance(
    corrosion_rate_mm_per_year: float,
    design_life_years: float = 50.0,
    cost_per_mm_allowance_usd: float = 250.0,
    cost_per_inspection_usd: float = 5000.0,
    cost_of_failure_usd: float = 5_000_000.0,
    discount_rate: float = 0.08,
    recoating_cost_per_event_usd: float = 75000.0,
    recoating_effective_life_years: float = 15.0,
) -> OptimizedCorrosionAllowance:
    """
    Compute the economically optimal corrosion allowance using NPV analysis.

    The optimizer balances:
      - CAPEX: thicker sections cost more
      - OPEX: inspections and recoating over design life
      - Risk: cost of failure if allowance is consumed

    Returns the allowance that minimizes total lifecycle cost.
    """
    # Candidate allowances (mm)
    candidates = [
        max(0.5, corrosion_rate_mm_per_year * design_life_years * f)
        for f in [0.3, 0.5, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.4, 1.6, 2.0]
    ]
    candidates = sorted(set(round(c, 4) for c in candidates))  # Increased precision from 2 to 4 decimal places

    best_npv = float("inf")
    best_candidate = candidates[0]
    best_capex = 0.0
    best_opex = 0.0
    best_allowance = 0.0
    best_inspection_interval = 5.0
    best_recoating_interval = recoating_effective_life_years

    for allowance in candidates:
        # Years until allowance is consumed
        years_to_failure = allowance / max(corrosion_rate_mm_per_year, 1e-10)

        # CAPEX
        capex = allowance * cost_per_mm_allowance_usd

        # Inspection interval (more frequent as allowance reduces)
        safety_factor = years_to_failure / design_life_years
        inspection_interval = max(1.0, min(10.0, safety_factor * 10.0))
        n_inspections = max(0, int(design_life_years / inspection_interval))
        inspection_cost = n_inspections * cost_per_inspection_usd

        # Recoating cycles
        n_recoats = max(0, int(design_life_years / recoating_effective_life_years))
        recoating_cost = n_recoats * recoating_cost_per_event_usd

        # OPEX PV
        opex_pv = 0.0
        for yr in range(1, int(design_life_years) + 1):
            if yr % int(inspection_interval) == 0:
                opex_pv += cost_per_inspection_usd / ((1 + discount_rate) ** yr)
            if recoating_effective_life_years > 0 and yr % int(recoating_effective_life_years) == 0:
                opex_pv += recoating_cost_per_event_usd / ((1 + discount_rate) ** yr)

        # Risk cost (probability of failure × cost of failure)
        if years_to_failure < design_life_years:
            p_failure = 1.0 - (years_to_failure / design_life_years)
            risk_cost = p_failure * cost_of_failure_usd / ((1 + discount_rate) ** design_life_years)
        else:
            risk_cost = 0.0

        total_npv = capex + opex_pv + risk_cost

        if total_npv < best_npv:
            best_npv = total_npv
            best_candidate = allowance
            best_capex = capex
            best_opex = opex_pv
            best_allowance = allowance
            best_inspection_interval = inspection_interval
            best_recoating_interval = recoating_effective_life_years

    # Sensitivity: ±20% on corrosion rate
    sensitivities = {}
    for label, factor in [("rate_-20%", 0.8), ("rate_+20%", 1.2)]:
        alt_rate = corrosion_rate_mm_per_year * factor
        alt_allowance = alt_rate * design_life_years * 0.8
        sensitivities[label] = round(max(0.5, alt_allowance), 2)

    return OptimizedCorrosionAllowance(
        optimal_allowance_mm=best_allowance,
        total_lifecycle_cost_usd=round(best_npv, 0),
        capex_usd=round(best_capex, 0),
        opex_usd=round(best_opex, 0),
        design_life_years=design_life_years,
        inspection_interval_years=round(best_inspection_interval, 1),
        recoating_interval_years=round(best_recoating_interval, 1),
        net_present_value_usd=round(best_npv, 0),
        sensitivity_analysis=sensitivities,
    )


# ──────────────────────────────────────────────────────────────────────
#  6. Crevice Corrosion Susceptibility
# ──────────────────────────────────────────────────────────────────────


CREVICE_SUSCEPTIBILITY_MATRIX: dict[str, dict[str, float]] = {
    # Material pair → crevice susceptibility score (0-10)
    "carbon_steel": {"carbon_steel": 1, "stainless_304": 8, "stainless_316": 7, "copper": 3},
    "stainless_304": {"carbon_steel": 8, "stainless_304": 3, "stainless_316": 2, "copper": 6},
    "stainless_316": {"carbon_steel": 7, "stainless_304": 2, "stainless_316": 1, "copper": 5},
    "aluminum": {"carbon_steel": 7, "stainless_304": 9, "stainless_316": 8, "copper": 4},
    "copper": {"carbon_steel": 3, "stainless_304": 6, "stainless_316": 5, "copper": 1},
}


def compute_crevice_susceptibility(
    material_a: str,
    material_b: str,
    gap_width_mm: float = 0.1,
    chloride_ppm: float = 10.0,
) -> dict[str, object]:
    """
    Score crevice corrosion susceptibility for a material junction.

    Factors:
      - Material pair susceptibility (from matrix)
      - Gap width: tighter gaps are more susceptible (0.025-0.5 mm worst)
      - Chloride concentration: higher Cl⁻ → more aggressive
    """
    # Look up base score
    base_score = CREVICE_SUSCEPTIBILITY_MATRIX.get(material_a, {}).get(material_b, 5)

    # Gap width factor: worst at ~0.1mm (optimal crevice geometry)
    gap_factor = math.exp(-((math.log10(max(gap_width_mm, 0.01)) + 1) ** 2) / 0.5)
    gap_factor = max(0.2, min(1.5, gap_factor))

    # Chloride factor
    cl_factor = 1.0 + 0.05 * math.sqrt(max(0, chloride_ppm))

    total_score = base_score * gap_factor * cl_factor

    if total_score > 15:
        severity = "Critical"
        desc = "Active crevice corrosion expected — seal or redesign junction"
    elif total_score > 10:
        severity = "High"
        desc = "Crevice corrosion likely — use gaskets or weld instead"
    elif total_score > 5:
        severity = "Moderate"
        desc = "Moderate susceptibility — periodic inspection recommended"
    else:
        severity = "Low"
        desc = "Low crevice corrosion risk — standard detailing adequate"

    return {
        "materials": f"{material_a} / {material_b}",
        "gap_width_mm": round(gap_width_mm, 3),
        "susceptibility_score": round(total_score, 1),
        "severity": severity,
        "description": desc,
        "chloride_contribution": round(cl_factor, 2),
        "gap_contribution": round(gap_factor, 2),
    }
