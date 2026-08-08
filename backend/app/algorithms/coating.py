"""
Phase 3.5 — Protective Coating Modelling.

Models:
  - Coating degradation over time (UV, humidity, temperature, chemical exposure)
  - Maintenance intervals and recoating schedules
  - Failure initiation (blistering, cracking, delamination)
  - Remaining coating life
  - Impact on underlying corrosion progression
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from enum import Enum
from typing import Literal


class CoatingType(str, Enum):
    EPOXY = "epoxy"
    POLYURETHANE = "polyurethane"
    ZINC_RICH = "zinc_rich"
    ALKYD = "alkyd"
    ACRYLIC = "acrylic"
    BITUMEN = "bitumen"
    GALVANIZING = "galvanizing"
    THERMAL_SPRAY = "thermal_spray"
    METALLIZING = "metallizing"
    CERAMIC = "ceramic"
    FLUOROPOLYMER = "fluoropolymer"
    VINYL = "vinyl"
    COAL_TAR = "coal_tar"
    CUSTOM = "custom"


class ExposureCondition(str, Enum):
    INTERIOR = "interior"
    EXTERIOR_MODERATE = "exterior_moderate"
    EXTERIOR_SEVERE = "exterior_severe"
    MARINE = "marine"
    INDUSTRIAL = "industrial"
    SUBMERGED = "submerged"
    BURIED = "buried"
    HIGH_TEMPERATURE = "high_temperature"


class CoatingCondition(str, Enum):
    EXCELLENT = "excellent"       # >90% remaining life, minimal degradation
    GOOD = "good"                 # 70-90%, minor surface wear
    FAIR = "fair"                 # 40-70%, visible degradation, some rust spots
    POOR = "poor"                 # 15-40%, widespread degradation, active corrosion
    CRITICAL = "critical"         # <15%, immediate recoating required
    FAILED = "failed"             # Complete failure


# ── Coating reference database ───────────────────────────────────────


@dataclass(frozen=True)
class CoatingProperties:
    """Physical and durability properties of a coating system."""

    coating_type: CoatingType
    name: str
    # Design life in years under reference conditions (interior/moderate)
    design_life_years: float
    # Maximum service temperature (°C)
    max_service_temperature_c: float
    # UV degradation rate (fraction of life lost per year at UV index 7)
    uv_degradation_rate: float
    # Moisture sensitivity (0-1, 1 = most sensitive)
    moisture_sensitivity: float
    # Chloride resistance (0-1, 1 = most resistant)
    chloride_resistance: float
    # Chemical resistance (0-1, 1 = most resistant)
    chemical_resistance: float
    # Abrasion resistance (0-1, 1 = most resistant)
    abrasion_resistance: float
    # Permeability to O2 and H2O (0-1, 1 = least permeable)
    barrier_effectiveness: float
    # Self-healing capability (0-1, 1 = best self-healing)
    self_healing: float
    # Relative cost factor (1 = baseline)
    cost_factor: float
    # Typical DFT (dry film thickness) in μm
    typical_dft_um: float
    description: str = ""


COATING_DATABASE: dict[CoatingType, CoatingProperties] = {
    CoatingType.EPOXY: CoatingProperties(
        CoatingType.EPOXY, "Epoxy", 15.0, 120.0, 0.08, 0.4, 0.85, 0.9, 0.85, 0.9, 0.3, 1.0, 250,
        "High-build epoxy — excellent barrier and chemical resistance, good adhesion"
    ),
    CoatingType.POLYURETHANE: CoatingProperties(
        CoatingType.POLYURETHANE, "Polyurethane", 12.0, 100.0, 0.06, 0.3, 0.8, 0.7, 0.7, 0.7, 0.2, 1.2, 200,
        "Aliphatic polyurethane — excellent UV resistance and colour retention"
    ),
    CoatingType.ZINC_RICH: CoatingProperties(
        CoatingType.ZINC_RICH, "Zinc-Rich Primer", 10.0, 150.0, 0.12, 0.5, 0.6, 0.6, 0.6, 0.7, 0.8, 1.5, 75,
        "Inorganic zinc-rich — cathodic protection for steel, good for marine/industrial"
    ),
    CoatingType.ALKYD: CoatingProperties(
        CoatingType.ALKYD, "Alkyd", 7.0, 90.0, 0.15, 0.5, 0.4, 0.3, 0.4, 0.4, 0.1, 0.6, 125,
        "Alkyd enamel — economical general-purpose coating, limited chemical resistance"
    ),
    CoatingType.ACRYLIC: CoatingProperties(
        CoatingType.ACRYLIC, "Acrylic", 8.0, 80.0, 0.05, 0.3, 0.5, 0.3, 0.4, 0.4, 0.1, 0.5, 100,
        "Waterborne acrylic — good UV resistance, low VOC, interior/exterior"
    ),
    CoatingType.BITUMEN: CoatingProperties(
        CoatingType.BITUMEN, "Bitumen", 10.0, 70.0, 0.20, 0.2, 0.7, 0.6, 0.5, 0.6, 0.05, 0.4, 400,
        "Bituminous coating — waterproofing for buried/submerged, poor UV resistance"
    ),
    CoatingType.GALVANIZING: CoatingProperties(
        CoatingType.GALVANIZING, "Hot-Dip Galvanizing", 20.0, 200.0, 0.04, 0.2, 0.7, 0.5, 0.9, 0.5, 0.9, 1.8, 85,
        "Hot-dip galvanizing — sacrificial zinc coating, excellent for atmospheric exposure"
    ),
    CoatingType.FLUOROPOLYMER: CoatingProperties(
        CoatingType.FLUOROPOLYMER, "Fluoropolymer (PVDF)", 25.0, 150.0, 0.02, 0.1, 0.95, 0.9, 0.95, 0.95, 0.1, 3.0, 75,
        "PVDF — ultimate UV and chemical resistance, architectural landmark buildings"
    ),
    CoatingType.VINYL: CoatingProperties(
        CoatingType.VINYL, "Vinyl", 10.0, 65.0, 0.10, 0.4, 0.6, 0.5, 0.5, 0.5, 0.1, 0.7, 200,
        "Vinyl — good water resistance, limited temperature range"
    ),
    CoatingType.COAL_TAR: CoatingProperties(
        CoatingType.COAL_TAR, "Coal Tar Epoxy", 20.0, 100.0, 0.18, 0.1, 0.9, 0.95, 0.8, 0.95, 0.05, 1.1, 500,
        "Coal tar epoxy — heavy-duty immersion service, pipelines and marine"
    ),
    CoatingType.CERAMIC: CoatingProperties(
        CoatingType.CERAMIC, "Ceramic", 20.0, 500.0, 0.01, 0.05, 0.95, 0.95, 0.95, 0.99, 0.0, 4.0, 500,
        "Ceramic/epoxy hybrid — extreme abrasion and temperature resistance, specialized"
    ),
    CoatingType.CUSTOM: CoatingProperties(
        CoatingType.CUSTOM, "Custom Coating", 10.0, 100.0, 0.10, 0.4, 0.7, 0.7, 0.7, 0.7, 0.2, 1.0, 200,
        "Custom/user-defined coating with standard properties"
    ),
}


# ── Exposure condition modifiers ─────────────────────────────────────


@dataclass(frozen=True)
class ExposureModifier:
    """Multipliers that modify coating life for different exposure conditions."""

    temperature_acceleration: float  # Arrhenius acceleration factor
    uv_multiplier: float             # UV degradation multiplier
    moisture_multiplier: float       # Moisture/humidity multiplier
    chemical_multiplier: float       # Chemical exposure multiplier
    abrasion_multiplier: float       # Physical wear multiplier
    description: str


EXPOSURE_MODIFIERS: dict[ExposureCondition, ExposureModifier] = {
    ExposureCondition.INTERIOR: ExposureModifier(1.0, 0.1, 0.3, 0.2, 0.2, "Controlled indoor environment"),
    ExposureCondition.EXTERIOR_MODERATE: ExposureModifier(1.0, 0.6, 0.5, 0.3, 0.4, "General exterior, temperate climate"),
    ExposureCondition.EXTERIOR_SEVERE: ExposureModifier(1.15, 0.9, 0.7, 0.5, 0.6, "Severe exterior, hot/arid or cold"),
    ExposureCondition.MARINE: ExposureModifier(1.1, 0.7, 0.9, 0.8, 0.5, "Coastal/splash zone with salt spray"),
    ExposureCondition.INDUSTRIAL: ExposureModifier(1.1, 0.6, 0.6, 0.9, 0.7, "Chemical plants, refineries, heavy industry"),
    ExposureCondition.SUBMERGED: ExposureModifier(0.9, 0.0, 1.0, 0.7, 0.1, "Permanently submerged in water"),
    ExposureCondition.BURIED: ExposureModifier(1.0, 0.0, 0.8, 0.6, 0.5, "Underground burial, soil contact"),
    ExposureCondition.HIGH_TEMPERATURE: ExposureModifier(1.5, 0.3, 0.3, 0.6, 0.3, "Elevated temperature service >60°C"),
}


# ── Data models ──────────────────────────────────────────────────────


@dataclass(frozen=True)
class CoatingAssessmentResult:
    """Complete coating condition and remaining life assessment."""

    coating_type: CoatingType
    coating_name: str
    applied_dft_um: float
    age_years: float
    condition: CoatingCondition
    remaining_life_years: float
    degradation_pct: float
    estimated_corrosion_beneath_mm: float
    time_to_first_maintenance_years: float
    maintenance_interval_years: float
    failure_mode: str
    severity: str
    recommendations: list[str]


@dataclass(frozen=True)
class CoatingProtectionFactor:
    """How much the coating reduces the underlying corrosion rate."""

    barrier_factor: float        # 0-1, how well the barrier works (1 = full protection)
    intact_area_pct: float       # Percentage of coating still intact
    effective_rate_multiplier: float  # Multiplier for bare metal corrosion rate


# ── Condition assessment logic ───────────────────────────────────────


def _condition_from_remaining_pct(remaining_pct: float) -> CoatingCondition:
    if remaining_pct >= 90:
        return CoatingCondition.EXCELLENT
    if remaining_pct >= 70:
        return CoatingCondition.GOOD
    if remaining_pct >= 40:
        return CoatingCondition.FAIR
    if remaining_pct >= 15:
        return CoatingCondition.POOR
    if remaining_pct >= 5:
        return CoatingCondition.CRITICAL
    return CoatingCondition.FAILED


def _degradation_rate(
    coating: CoatingProperties,
    exposure: ExposureModifier,
    *,
    uv_index: float = 5.0,
    temperature_c: float = 25.0,
    relative_humidity_pct: float = 65.0,
    chloride_ppm: float = 15.0,
    dft_factor: float = 1.0,
) -> float:
    """
    Compute the effective annual degradation rate for a coating system.

    Returns fraction of life lost per year (e.g., 0.1 = 10%/year).
    """
    # Base degradation rate (inverse of design life)
    base_rate = 1.0 / max(coating.design_life_years, 1.0)

    # UV degradation
    uv_effect = coating.uv_degradation_rate * exposure.uv_multiplier * (uv_index / 5.0)
    uv_effect = max(0.01, min(0.5, uv_effect))

    # Temperature acceleration (Arrhenius)
    temp_effect = exposure.temperature_acceleration * (
        2.0 ** ((temperature_c - 20.0) / 15.0)
    )
    temp_effect = max(0.5, min(4.0, temp_effect))

    # Moisture/humidity effect
    moisture_effect = coating.moisture_sensitivity * exposure.moisture_multiplier
    if relative_humidity_pct > 80:
        moisture_effect *= 1.5
    moisture_effect = max(0.1, min(3.0, moisture_effect))

    # Chemical effect (chloride + industrial)
    chem_effect = (1.0 - coating.chloride_resistance) * exposure.chemical_multiplier
    if chloride_ppm > 200:
        chem_effect *= 1.3
    chem_effect = max(0.1, min(3.0, chem_effect))

    # Abrasion/physical wear
    abrasion_effect = (1.0 - coating.abrasion_resistance) * exposure.abrasion_multiplier
    abrasion_effect = max(0.1, min(3.0, abrasion_effect))

    # DFT effect: thicker coatings last longer
    dft_effect = 1.0 / max(dft_factor, 0.3)

    # Composite degradation rate
    effective_rate = (
        base_rate * temp_effect * (uv_effect + moisture_effect + chem_effect + abrasion_effect) * dft_effect
    ) / 4.0

    return max(0.005, min(0.50, effective_rate))


def _failure_mode_from_conditions(
    coating: CoatingProperties,
    exposure: ExposureModifier,
    degradation_pct: float,
    *,
    uv_index: float = 5.0,
    relative_humidity_pct: float = 65.0,
) -> str:
    """Predict the likely failure mode based on coating and exposure."""
    if degradation_pct < 30:
        return "Surface weathering and chalking"

    # UV-dominated
    if uv_index >= 7 and coating.uv_degradation_rate > 0.1:
        return "UV-induced chalking and erosion"

    # Moisture-dominated
    if relative_humidity_pct >= 80 and coating.moisture_sensitivity > 0.4:
        if coating.barrier_effectiveness < 0.7:
            return "Moisture blistering and osmotic failure"
        return "Moisture ingress and interfacial delamination"

    # Abrasion-dominated
    if exposure.abrasion_multiplier > 0.6 and coating.abrasion_resistance < 0.6:
        return "Mechanical abrasion and erosion"

    # Chemical-dominated
    if exposure.chemical_multiplier > 0.6 and coating.chemical_resistance < 0.6:
        return "Chemical attack and saponification"

    # General aging
    if degradation_pct >= 70:
        return "Widespread coating breakdown and cathodic disbondment"

    return "Gradual degradation from combined environmental exposure"


# ── Public API ───────────────────────────────────────────────────────


def assess_coating_condition(
    coating_type: CoatingType | str,
    *,
    age_years: float,
    applied_dft_um: float | None = None,
    exposure_condition: ExposureCondition | str = ExposureCondition.EXTERIOR_MODERATE,
    uv_index: float = 5.0,
    temperature_c: float = 25.0,
    relative_humidity_pct: float = 65.0,
    chloride_ppm: float = 15.0,
    substrate_corrosion_rate_mm_per_year: float = 0.12,
) -> CoatingAssessmentResult:
    """
    Assess protective coating condition and remaining life.

    Args:
        coating_type: Type of coating system.
        age_years: Current age of the coating (years since application).
        applied_dft_um: Actual dry film thickness (μm). Uses typical DFT if None.
        exposure_condition: Environmental exposure condition.
        uv_index: Annual mean UV index (0-20).
        temperature_c: Annual mean temperature (°C).
        relative_humidity_pct: Annual mean relative humidity (%).
        chloride_ppm: Chloride concentration (ppm).
        substrate_corrosion_rate_mm_per_year: Corrosion rate of the bare substrate.

    Returns:
        CoatingAssessmentResult with condition, remaining life, recommendations.
    """
    # Normalize types
    if isinstance(coating_type, str):
        try:
            ctype = CoatingType(coating_type.lower().replace("-", "_"))
        except ValueError:
            ctype = CoatingType.CUSTOM
    else:
        ctype = coating_type

    if isinstance(exposure_condition, str):
        try:
            exp = ExposureCondition(exposure_condition.lower().replace("-", "_"))
        except ValueError:
            exp = ExposureCondition.EXTERIOR_MODERATE
    else:
        exp = exposure_condition

    # Get coating properties
    coating = COATING_DATABASE.get(ctype, COATING_DATABASE[CoatingType.CUSTOM])
    exposure = EXPOSURE_MODIFIERS.get(exp, EXPOSURE_MODIFIERS[ExposureCondition.EXTERIOR_MODERATE])

    # DFT factor
    dft = applied_dft_um if applied_dft_um is not None else coating.typical_dft_um
    dft_factor = dft / max(coating.typical_dft_um, 1.0)

    # Compute degradation
    annual_rate = _degradation_rate(
        coating, exposure,
        uv_index=uv_index,
        temperature_c=temperature_c,
        relative_humidity_pct=relative_humidity_pct,
        chloride_ppm=chloride_ppm,
        dft_factor=dft_factor,
    )

    degradation_pct = min(100.0, annual_rate * age_years * 100.0)
    remaining_pct = max(0.0, 100.0 - degradation_pct)
    condition = _condition_from_remaining_pct(remaining_pct)

    # Remaining life
    if annual_rate > 0:
        remaining_life = max(0.0, (100.0 - degradation_pct) / (annual_rate * 100.0))
    else:
        remaining_life = 50.0

    # Time to first maintenance (when condition reaches "fair" = 40% remaining)
    if annual_rate > 0:
        time_to_maintenance = max(0.0, (100.0 - 40.0) / (annual_rate * 100.0))
    else:
        time_to_maintenance = 50.0

    # Maintenance interval (from "excellent" to "fair")
    maintenance_interval = max(1.0, time_to_maintenance * 0.6)

    # Failure mode
    failure_mode = _failure_mode_from_conditions(
        coating, exposure, degradation_pct,
        uv_index=uv_index,
        relative_humidity_pct=relative_humidity_pct,
    )

    # Corrosion beneath coating
    intact_pct = max(0.0, 100.0 - degradation_pct * 0.8)
    barrier_effectiveness = coating.barrier_effectiveness * (intact_pct / 100.0)
    # Corrosion rate beneath coating = bare rate * (1 - barrier_effectiveness)
    effective_rate = substrate_corrosion_rate_mm_per_year * (1.0 - barrier_effectiveness * 0.95)
    corrosion_beneath = effective_rate * age_years

    # Severity
    if condition in (CoatingCondition.CRITICAL, CoatingCondition.FAILED):
        severity = "critical"
    elif condition == CoatingCondition.POOR:
        severity = "high"
    elif condition == CoatingCondition.FAIR:
        severity = "moderate"
    else:
        severity = "low"

    # Build recommendations
    recommendations = []
    if condition in (CoatingCondition.CRITICAL, CoatingCondition.FAILED):
        recommendations.append(
            "URGENT: Complete recoating required. Remove failed coating, prepare surface "
            "to Sa 2.5 (near-white metal blast cleaning), and reapply specified coating system."
        )
    elif condition == CoatingCondition.POOR:
        recommendations.append(
            "Schedule recoating within 6 months. Surface preparation and spot repair "
            "of degraded areas recommended to prevent substrate corrosion."
        )
    elif condition == CoatingCondition.FAIR:
        recommendations.append(
            f"Plan maintenance recoating within {int(time_to_maintenance)} years. "
            "Consider overcoating with compatible system after surface preparation."
        )
    elif condition == CoatingCondition.GOOD:
        recommendations.append(
            f"Continue routine inspection. Next planned maintenance in "
            f"{int(time_to_maintenance)} years. Monitor for localized breakdown at edges and welds."
        )
    else:
        recommendations.append(
            "Coating in excellent condition. Continue annual visual inspection per "
            "ISO 12944-6 / SSPC-PA 2."
        )

    recommendations.append(
        f"Failure mode predicted: {failure_mode}. Targeted inspection of "
        f"failure-prone areas is recommended."
    )

    if condition in (CoatingCondition.POOR, CoatingCondition.CRITICAL, CoatingCondition.FAILED):
        recommendations.append(
            f"Estimated corrosion beneath coating: {corrosion_beneath:.4f} mm. "
            f"Verify substrate condition during recoating."
        )

    return CoatingAssessmentResult(
        coating_type=ctype,
        coating_name=coating.name,
        applied_dft_um=dft,
        age_years=age_years,
        condition=condition,
        remaining_life_years=round(remaining_life, 1),
        degradation_pct=round(degradation_pct, 1),
        estimated_corrosion_beneath_mm=round(corrosion_beneath, 4),
        time_to_first_maintenance_years=round(time_to_maintenance, 1),
        maintenance_interval_years=round(maintenance_interval, 1),
        failure_mode=failure_mode,
        severity=severity,
        recommendations=recommendations,
    )


def compute_coating_protection_factor(
    assessment: CoatingAssessmentResult,
) -> CoatingProtectionFactor:
    """
    Compute how much the coating reduces the underlying corrosion rate.
    """
    coating = COATING_DATABASE.get(assessment.coating_type, COATING_DATABASE[CoatingType.CUSTOM])
    intact_pct = max(0.0, 100.0 - assessment.degradation_pct * 0.8)
    barrier = coating.barrier_effectiveness * (intact_pct / 100.0)

    # Effective multiplier on bare metal corrosion rate
    # If coating is perfect (barrier=1.0, intact=100%), multiplier = 0.0
    # If coating has failed (barrier=0, intact=0%), multiplier = 1.0
    effective_mult = max(0.0, 1.0 - barrier * 0.95)

    return CoatingProtectionFactor(
        barrier_factor=round(barrier, 3),
        intact_area_pct=round(intact_pct, 1),
        effective_rate_multiplier=round(effective_mult, 3),
    )
