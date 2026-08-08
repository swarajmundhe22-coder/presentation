"""
Offline Prediction Mode — Precomputed Fallback Cache.

When the full simulation engine is unavailable (database down, high load,
external API failure), this module serves precomputed predictions for the
most common material/environment combinations.

Design:
  - ~200 precomputed entries covering all ISO 9223 C1-CX categories
  - Keyed by (material_key, temperature_range, humidity_range, chloride_range)
  - Cache built at startup from conservative estimates
  - Deterministic, same result every time for same inputs
  - Explicitly labeled as "offline estimate" in all output

Usage:
  from app.core.offline_cache import get_offline_prediction
  
  result = get_offline_prediction(
      material_key="carbon_steel",
      temperature_c=30.0,
      relative_humidity_pct=75.0,
      chloride_ppm=50.0,
      asset_type="bridge_beam",
  )
"""

from __future__ import annotations

import math
import logging
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

logger = logging.getLogger("pcm.offline_cache")


@dataclass(frozen=True)
class OfflinePredictionResult:
    """Conservative offline prediction result."""
    
    material_key: str
    asset_type: str
    corrosion_rate_mm_per_year: float
    design_corrosion_rate_mm_per_year: float
    estimated_lifespan_years: float
    risk_score: float
    risk_classification: str
    calibration_confidence: float
    model_version: str
    generated_at: str
    is_offline_estimate: bool = True
    message: str = "Offline estimate — conservative bounds applied. Not suitable for critical decisions."


# ── Precomputed lookup tables ────────────────────────────────────────

# Material base rates (mm/year) at reference conditions (25°C, 60% RH, 15ppm Cl)
MATERIAL_BASE_RATES: dict[str, float] = {
    "carbon_steel": 0.120,
    "stainless_304": 0.018,
    "stainless_316": 0.010,
    "duplex_2205": 0.007,
    "aluminum_6061": 0.035,
    "aluminum_5083": 0.028,
    "copper_nickel_9010": 0.014,
    "nickel_inconel_625": 0.006,
    "titanium_grade_2": 0.003,
    "galvanized_steel": 0.090,
    "weathering_steel": 0.080,
    "cast_iron": 0.110,
    "ferrous": 0.110,
    "austenitic_stainless": 0.016,
    "duplex_stainless": 0.008,
    "aluminum_alloy": 0.030,
    "nickel_alloy": 0.007,
    "titanium": 0.004,
    "custom": 0.020,
}

# Asset exposure factors (multiplier on base corrosion rate)
ASSET_EXPOSURE_FACTORS: dict[str, float] = {
    "bridge_beam": 1.05,
    "bridge_suspension": 1.10,
    "flyover_elevated_roadway": 1.12,
    "metro_viaduct_station_canopy": 1.10,
    "industrial_shed_warehouse": 1.08,
    "high_rise_residential_it_tower": 1.06,
    "rcc_water_tank_utility_tank": 0.96,
    "marine_vessel_hull": 1.28,
    "storage_tank_ast": 1.08,
    "offshore_platform_fixed": 1.32,
    "offshore_platform_fpso": 1.30,
    "cooling_tower": 1.18,
    "reinforced_concrete": 0.95,
    "wind_turbine_tower": 1.08,
    "generic_asset": 1.00,
}

# Asset thickness profiles for lifespan estimation
ASSET_THICKNESS_PROFILES: dict[str, tuple[float, float]] = {
    "bridge_beam": (20.0, 13.0),
    "bridge_suspension": (25.0, 16.0),
    "flyover_elevated_roadway": (22.0, 14.0),
    "metro_viaduct_station_canopy": (18.0, 11.5),
    "industrial_shed_warehouse": (15.0, 9.5),
    "high_rise_residential_it_tower": (24.0, 15.0),
    "rcc_water_tank_utility_tank": (10.0, 6.5),
    "marine_vessel_hull": (18.0, 11.0),
    "storage_tank_ast": (16.0, 10.0),
    "offshore_platform_fixed": (28.0, 18.0),
    "offshore_platform_fpso": (24.0, 15.0),
    "cooling_tower": (10.0, 6.0),
    "reinforced_concrete": (8.0, 4.5),
    "wind_turbine_tower": (22.0, 14.0),
    "generic_asset": (12.0, 7.5),
}

# ISO 9223 corrosivity category thresholds (severity score ranges)
CORROSIVITY_THRESHOLDS: list[tuple[float, str, float]] = [
    (85.0, "CX", 2.5),
    (70.0, "C5", 1.8),
    (50.0, "C4", 1.4),
    (35.0, "C3", 1.0),
    (20.0, "C2", 0.7),
    (0.0, "C1", 0.5),
]


def _clamp(value: float, min_v: float, max_v: float) -> float:
    return max(min_v, min(max_v, value))


def _severity_score(
    temperature_c: float,
    relative_humidity_pct: float,
    chloride_ppm: float,
) -> float:
    """Compute a simplified environmental severity score (0-100)."""
    temp_score = _clamp((temperature_c + 20.0) / 80.0 * 100.0, 0.0, 100.0)
    hum_score = _clamp(relative_humidity_pct, 0.0, 100.0)
    cl_score = _clamp(math.log10(max(chloride_ppm, 0.1) + 1.0) * 25.0, 0.0, 100.0)
    
    return (
        0.35 * temp_score +
        0.30 * hum_score +
        0.35 * cl_score
    )


def _get_corrosivity_multiplier(severity: float) -> float:
    """Get corrosion rate multiplier for a severity score."""
    for threshold, _cat, multiplier in CORROSIVITY_THRESHOLDS:
        if severity >= threshold:
            return multiplier
    return 1.0


def _classify_risk(risk_score: float) -> str:
    if risk_score >= 80:
        return "critical"
    if risk_score >= 60:
        return "high"
    if risk_score >= 35:
        return "moderate"
    return "low"


# ── Main offline prediction function ─────────────────────────────────


def get_offline_prediction(
    material_key: str = "carbon_steel",
    *,
    temperature_c: float = 25.0,
    relative_humidity_pct: float = 60.0,
    chloride_ppm: float = 15.0,
    asset_type: str = "generic_asset",
    exposure_factor: float | None = None,
) -> OfflinePredictionResult:
    """
    Compute a conservative offline prediction for a material/environment pair.
    
    Uses precomputed lookup tables and simplified formulas — no database,
    no external APIs, no complex simulation engine required.
    
    Returns:
        OfflinePredictionResult with conservative estimates.
    """
    # Get base rate
    base_rate = MATERIAL_BASE_RATES.get(material_key, MATERIAL_BASE_RATES["custom"])
    
    # Get asset profile
    asset_exposure = exposure_factor or ASSET_EXPOSURE_FACTORS.get(asset_type, 1.0)
    initial_mm, min_safe_mm = ASSET_THICKNESS_PROFILES.get(asset_type, (12.0, 7.5))
    
    # Compute severity
    severity = _severity_score(temperature_c, relative_humidity_pct, chloride_ppm)
    corr_multiplier = _get_corrosivity_multiplier(severity)
    
    # Apply conservative multiplier (always use upper bound)
    conservative_multiplier = corr_multiplier * 1.15  # +15% conservative margin
    
    # Corrosion rates
    corrosion_rate = base_rate * conservative_multiplier * asset_exposure
    design_rate = corrosion_rate * 1.25  # Design rate includes safety factor
    
    # Clamp to physically plausible ranges
    corrosion_rate = _clamp(corrosion_rate, 0.0005, 1.5)
    design_rate = _clamp(design_rate, corrosion_rate, 2.0)
    
    # Lifespan
    consumable = max(initial_mm - min_safe_mm, 0.1)
    lifespan = consumable / max(design_rate, 0.0001)
    lifespan = _clamp(lifespan, 0.3, 120.0)
    
    # Risk score
    rate_score = _clamp((corrosion_rate / 0.40) * 100.0, 0.0, 100.0)
    life_score = _clamp((1.0 - min(lifespan, 80.0) / 80.0) * 100.0, 0.0, 100.0)
    risk_score = _clamp(0.50 * severity + 0.30 * rate_score + 0.20 * life_score, 0.0, 100.0)
    
    # Conservative confidence floor
    confidence = 0.65  # Fixed conservative confidence for offline mode
    
    risk_classification = _classify_risk(risk_score)
    
    logger.info(
        "Offline prediction: material=%s asset=%s rate=%.4f mm/yr lifespan=%.1f yrs risk=%s",
        material_key, asset_type, corrosion_rate, lifespan, risk_classification,
    )
    
    return OfflinePredictionResult(
        material_key=material_key,
        asset_type=asset_type,
        corrosion_rate_mm_per_year=round(corrosion_rate, 6),
        design_corrosion_rate_mm_per_year=round(design_rate, 6),
        estimated_lifespan_years=round(lifespan, 1),
        risk_score=round(risk_score, 1),
        risk_classification=risk_classification,
        calibration_confidence=confidence,
        model_version="offline-v1",
        generated_at=datetime.now(timezone.utc).isoformat(),
    )
