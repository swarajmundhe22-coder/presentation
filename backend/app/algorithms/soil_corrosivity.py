"""
Soil Corrosivity Model — NACE SP0169 / ISO 15589-2.

Provides soil corrosivity classification and corrosion rate estimation
for buried and underground infrastructure based on soil parameters.

Parameters modelled:
  - Soil resistivity (primary driver)
  - pH
  - Redox potential (Eh)
  - Moisture content
  - Chloride and sulfate concentrations
  - Microbial activity (SRB)
  - Stray current interference

References:
  - NACE SP0169-2013 — Control of External Corrosion on Underground Piping
  - ISO 15589-2:2015 — Petroleum and natural gas industries — Cathodic protection
  - NACE Publication 5A151/206-93 — Soil Corrosivity Classification
  - ASTM G57 — Resistivity measurement of soil
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from enum import Enum


class SoilCorrosivityCategory(str, Enum):
    A = "A"      # Very Low — corrosivity rate < 0.025 mm/yr
    B = "B"      # Low — 0.025–0.12 mm/yr
    C = "C"      # Moderate — 0.12–0.25 mm/yr
    D = "D"      # High — 0.25–0.50 mm/yr
    E = "E"      # Very High — >0.50 mm/yr


@dataclass(frozen=True)
class SoilCorrosivityInput:
    """Measured or estimated soil parameters."""
    resistivity_ohm_cm: float = 10000.0       # Soil electrical resistivity
    ph: float = 7.0                            # Soil pH
    redox_potential_mv: float = 200.0          # Eh vs SHE (mV)
    moisture_pct: float = 30.0                 # Gravimetric moisture (%)
    chloride_ppm: float = 100.0                # Soluble chloride (ppm)
    sulfate_ppm: float = 50.0                  # Soluble sulfate (ppm)
    organic_matter_pct: float = 2.0            # Organic matter content (%)
    temperature_c: float = 20.0                # Soil temperature
    stray_current_ma: float = 0.0              # Stray DC current (mA/m²)
    soil_type: str = ""                        # Clay, sand, silt, gravel, fill
    water_table_depth_m: float = 2.0           # Depth to water table


@dataclass(frozen=True)
class SoilCorrosivityResult:
    """Complete soil corrosivity assessment."""
    category: SoilCorrosivityCategory
    estimated_corrosion_rate_mm_per_year: float
    resistivity_rating: str
    ph_rating: str
    moisture_rating: str
    dominant_factor: str
    description: str
    factors: dict[str, float]
    recommendations: list[str] = field(default_factory=list)


# ── NACE resistivity classification ─────────────────────────────────

def _resistivity_category(ohm_cm: float) -> tuple[str, float]:
    """NACE SP0169 soil resistivity classification."""
    if ohm_cm >= 10000:
        return "Very Low (improbable)", 0.02
    elif ohm_cm >= 5000:
        return "Low", 0.05
    elif ohm_cm >= 2000:
        return "Moderate", 0.12
    elif ohm_cm >= 1000:
        return "High", 0.25
    elif ohm_cm >= 500:
        return "Very High", 0.40
    else:
        return "Extremely High", 0.60


# ── pH classification ───────────────────────────────────────────────

def _ph_category(ph: float) -> tuple[str, float]:
    """pH-based corrosivity contribution."""
    if ph < 4.0:
        return "Very Acidic (severe)", 0.40
    elif ph < 5.0:
        return "Acidic", 0.25
    elif ph < 6.0:
        return "Slightly Acidic", 0.15
    elif ph <= 8.0:
        return "Neutral", 0.05
    elif ph <= 9.5:
        return "Alkaline (protective)", 0.03
    else:
        return "Very Alkaline", 0.05


# ── Moisture classification ─────────────────────────────────────────

def _moisture_category(moisture_pct: float) -> tuple[str, float]:
    """Moisture content classification per NACE."""
    if moisture_pct < 5:
        return "Very Dry", 0.02
    elif moisture_pct < 15:
        return "Dry", 0.05
    elif moisture_pct < 25:
        return "Moderate", 0.10
    elif moisture_pct < 40:
        return "Wet", 0.18
    else:
        return "Saturated", 0.30


# ── Redox potential ──────────────────────────────────────────────────

def _redox_category(eh_mv: float) -> tuple[str, float]:
    """Redox potential classification — low Eh = reducing (anaerobic) = MIC risk."""
    if eh_mv > 400:
        return "Oxidizing (aerobic)", 0.03
    elif eh_mv > 200:
        return "Weakly Oxidizing", 0.08
    elif eh_mv > 0:
        return "Weakly Reducing", 0.15
    elif eh_mv > -200:
        return "Reducing (anaerobic)", 0.25
    else:
        return "Strongly Reducing (MIC risk)", 0.35


def assess_soil_corrosivity(
    soil_input: SoilCorrosivityInput,
) -> SoilCorrosivityResult:
    """
    Comprehensive soil corrosivity assessment per NACE SP0169.

    Uses a multi-factor scoring system combining:
    1. Soil resistivity (primary factor, weight 40%)
    2. pH (weight 15%)
    3. Moisture content (weight 15%)
    4. Redox potential (weight 10%)
    5. Chloride content (weight 10%)
    6. Sulfate content (weight 10%)
    """
    # Individual factor assessments
    res_desc, res_rate = _resistivity_category(soil_input.resistivity_ohm_cm)
    ph_desc, ph_rate = _ph_category(soil_input.ph)
    moist_desc, moist_rate = _moisture_category(soil_input.moisture_pct)
    redox_desc, redox_rate = _redox_category(soil_input.redox_potential_mv)

    # Chloride contribution
    if soil_input.chloride_ppm > 5000:
        cl_desc, cl_rate = "Very High Cl⁻", 0.20
    elif soil_input.chloride_ppm > 1000:
        cl_desc, cl_rate = "High Cl⁻", 0.12
    elif soil_input.chloride_ppm > 200:
        cl_desc, cl_rate = "Moderate Cl⁻", 0.06
    else:
        cl_desc, cl_rate = "Low Cl⁻", 0.02

    # Sulfate contribution (promotes MIC if anaerobic)
    if soil_input.sulfate_ppm > 1000 and soil_input.redox_potential_mv < 100:
        so4_desc, so4_rate = "High SO₄²⁻ + Anaerobic (MIC risk)", 0.25
    elif soil_input.sulfate_ppm > 500:
        so4_desc, so4_rate = "Moderate SO₄²⁻", 0.08
    else:
        so4_desc, so4_rate = "Low SO₄²⁻", 0.02

    # Stray current (catastrophic if present)
    sc_rate = 0.0
    if soil_input.stray_current_ma > 0:
        sc_rate = min(1.0, soil_input.stray_current_ma * 0.05)  # ~5% per mA/m²
        sc_desc = f"Stray current: {soil_input.stray_current_ma:.1f} mA/m²"
    else:
        sc_desc = "No stray current"

    # Weighted composite
    factors = {
        "resistivity": res_rate * 0.40,
        "ph": ph_rate * 0.15,
        "moisture": moist_rate * 0.15,
        "redox": redox_rate * 0.10,
        "chloride": cl_rate * 0.10,
        "sulfate": so4_rate * 0.10,
        "stray_current": sc_rate * 0.30,  # High weight if present
    }

    composite = sum(factors.values())
    # Add stray current directly (not weighted down by other factors)
    if soil_input.stray_current_ma > 0:
        composite += sc_rate * 0.50

    # Classify
    if composite < 0.05:
        category = SoilCorrosivityCategory.A
    elif composite < 0.12:
        category = SoilCorrosivityCategory.B
    elif composite < 0.25:
        category = SoilCorrosivityCategory.C
    elif composite < 0.45:
        category = SoilCorrosivityCategory.D
    else:
        category = SoilCorrosivityCategory.E

    # Estimated corrosion rate (mm/yr) — from NACE empirical data
    est_rate = max(0.01, composite * 1.5)

    # Find dominant factor
    factor_names = {
        "resistivity": "Soil resistivity",
        "ph": "Soil pH",
        "moisture": "Moisture content",
        "redox": "Redox potential (anaerobic conditions)",
        "chloride": "Chloride concentration",
        "sulfate": "Sulfate concentration",
        "stray_current": "Stray DC current",
    }
    dominant = max(factors, key=factors.get)
    dominant_name = factor_names[dominant]

    # Recommendations
    recommendations = []
    if category in (SoilCorrosivityCategory.D, SoilCorrosivityCategory.E):
        recommendations.append("Cathodic protection is MANDATORY for buried steel in this soil.")
        recommendations.append("Apply high-resistance polyethylene or fusion-bonded-epoxy coating.")
    if soil_input.stray_current_ma > 10:
        recommendations.append(
            "URGENT: Stray current interference detected. Identify source and install "
            "drainage bonds or isolation flanges per NACE SP0177."
        )
    if soil_input.redox_potential_mv < 0 and soil_input.sulfate_ppm > 500:
        recommendations.append(
            "Anaerobic + high sulfate conditions favor sulfate-reducing bacteria (SRB). "
            "Consider biocide treatment and monitor for MIC."
        )
    if soil_input.resistivity_ohm_cm < 1000:
        recommendations.append(
            "Very low soil resistivity — accelerated underground corrosion expected. "
            "Increase cathodic protection current demand accordingly."
        )

    # Description
    if category == SoilCorrosivityCategory.A:
        desc = "Very low soil corrosivity — minimal corrosion risk for buried infrastructure."
    elif category == SoilCorrosivityCategory.B:
        desc = "Low soil corrosivity — standard protection measures adequate."
    elif category == SoilCorrosivityCategory.C:
        desc = "Moderate soil corrosivity — corrosion protection recommended for long service life."
    elif category == SoilCorrosivityCategory.D:
        desc = "High soil corrosivity — corrosion protection required. CP and coating system needed."
    else:
        desc = "Very high soil corrosivity — aggressive underground environment. Full CP + coating + monitoring required."

    return SoilCorrosivityResult(
        category=category,
        estimated_corrosion_rate_mm_per_year=round(est_rate, 4),
        resistivity_rating=res_desc,
        ph_rating=ph_desc,
        moisture_rating=moist_desc,
        dominant_factor=dominant_name,
        description=desc,
        factors={k: round(v, 4) for k, v in factors.items()},
        recommendations=recommendations,
    )
