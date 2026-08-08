"""
Phase 3.3 — Galvanic Corrosion Modelling.

Implements:
  - Galvanic pair detection based on material electrochemistry
  - Galvanic series reference table (seawater, atmospheric)
  - Estimated galvanic acceleration factors
  - Anodic/cathodic behaviour identification
  - Impact on lifecycle prediction
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from enum import Enum
from typing import Literal


class GalvanicEnvironment(str, Enum):
    SEAWATER = "seawater"
    ATMOSPHERIC = "atmospheric"
    FRESHWATER = "freshwater"
    SOIL = "soil"


class GalvanicSeverity(str, Enum):
    NEGLIGIBLE = "negligible"
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    SEVERE = "severe"


@dataclass(frozen=True)
class GalvanicSeriesEntry:
    """An entry in the galvanic series for a specific material."""

    material_key: str
    material_name: str
    # Potential vs Ag/AgCl (seawater) in volts
    potential_seawater_v: float
    # Potential vs Cu/CuSO4 (soil) in volts
    potential_soil_v: float | None = None
    # Atmospheric corrosion rate category (lower = more noble)
    atmospheric_category: str = "moderate"
    # Whether this material typically forms a passive film
    is_passive: bool = False


# ── Galvanic Series Reference Table ──────────────────────────────────
# Potentials vs Ag/AgCl in seawater (ASTM G82, DNV-RP-B401)
# More negative = more anodic (active), More positive = more cathodic (noble)

GALVANIC_SERIES_SEAWATER: dict[str, GalvanicSeriesEntry] = {
    "magnesium": GalvanicSeriesEntry("magnesium", "Magnesium", -1.60, -1.50, "low", False),
    "zinc": GalvanicSeriesEntry("zinc", "Zinc", -1.03, -1.00, "moderate", False),
    "aluminum_5083": GalvanicSeriesEntry("aluminum_5083", "Aluminium 5083", -0.86, -0.80, "moderate", True),
    "aluminum_6061": GalvanicSeriesEntry("aluminum_6061", "Aluminium 6061", -0.83, -0.78, "moderate", True),
    "aluminum_alloy": GalvanicSeriesEntry("aluminum_alloy", "Aluminium Alloy", -0.85, -0.79, "moderate", True),
    "cadmium": GalvanicSeriesEntry("cadmium", "Cadmium", -0.80, -0.75, "moderate", False),
    "carbon_steel": GalvanicSeriesEntry("carbon_steel", "Carbon Steel", -0.72, -0.70, "high", False),
    "ferrous": GalvanicSeriesEntry("ferrous", "Ferrous Alloy", -0.71, -0.69, "high", False),
    "cast_iron": GalvanicSeriesEntry("cast_iron", "Cast Iron", -0.70, -0.68, "high", False),
    "galvanized_steel": GalvanicSeriesEntry("galvanized_steel", "Galvanized Steel", -0.95, -0.90, "moderate", False),
    "weathering_steel": GalvanicSeriesEntry("weathering_steel", "Weathering Steel", -0.68, -0.65, "high", True),
    "stainless_304_active": GalvanicSeriesEntry("stainless_304_active", "Stainless 304 (Active)", -0.55, -0.50, "moderate", False),
    "stainless_316_active": GalvanicSeriesEntry("stainless_316_active", "Stainless 316 (Active)", -0.50, -0.45, "low", False),
    "stainless_304": GalvanicSeriesEntry("stainless_304", "Stainless 304 (Passive)", -0.08, -0.05, "very_low", True),
    "stainless_316": GalvanicSeriesEntry("stainless_316", "Stainless 316 (Passive)", -0.05, -0.02, "very_low", True),
    "austenitic_stainless": GalvanicSeriesEntry("austenitic_stainless", "Austenitic Stainless", -0.06, -0.03, "very_low", True),
    "duplex_stainless": GalvanicSeriesEntry("duplex_stainless", "Duplex Stainless", -0.04, -0.01, "very_low", True),
    "duplex_2205": GalvanicSeriesEntry("duplex_2205", "Duplex 2205", -0.03, 0.00, "very_low", True),
    "nickel_inconel_625": GalvanicSeriesEntry("nickel_inconel_625", "Inconel 625", -0.02, 0.01, "negligible", True),
    "nickel_alloy": GalvanicSeriesEntry("nickel_alloy", "Nickel Alloy", -0.01, 0.02, "negligible", True),
    "copper_nickel_9010": GalvanicSeriesEntry("copper_nickel_9010", "Copper-Nickel 90/10", 0.02, 0.04, "very_low", True),
    "copper": GalvanicSeriesEntry("copper", "Copper", 0.05, 0.07, "low", True),
    "brass": GalvanicSeriesEntry("brass", "Brass", 0.06, 0.08, "low", True),
    "bronze": GalvanicSeriesEntry("bronze", "Bronze", 0.05, 0.07, "low", True),
    "titanium": GalvanicSeriesEntry("titanium", "Titanium", 0.10, 0.12, "negligible", True),
    "titanium_grade_2": GalvanicSeriesEntry("titanium_grade_2", "Titanium Grade 2", 0.10, 0.12, "negligible", True),
    "graphite": GalvanicSeriesEntry("graphite", "Graphite/Carbon", 0.30, 0.35, "negligible", False),
}


# ── Material mapping ─────────────────────────────────────────────────

# Maps our material calibration keys to galvanic series entries
MATERIAL_TO_GALVANIC_MAP: dict[str, str] = {
    "carbon_steel": "carbon_steel",
    "stainless_304": "stainless_304",
    "stainless_316": "stainless_316",
    "duplex_2205": "duplex_2205",
    "aluminum_6061": "aluminum_6061",
    "aluminum_5083": "aluminum_5083",
    "copper_nickel_9010": "copper_nickel_9010",
    "nickel_inconel_625": "nickel_inconel_625",
    "titanium_grade_2": "titanium_grade_2",
    "galvanized_steel": "galvanized_steel",
    "weathering_steel": "weathering_steel",
    "cast_iron": "cast_iron",
    "ferrous": "ferrous",
    "austenitic_stainless": "austenitic_stainless",
    "duplex_stainless": "duplex_stainless",
    "aluminum_alloy": "aluminum_alloy",
    "nickel_alloy": "nickel_alloy",
    "titanium": "titanium",
    "custom": "carbon_steel",  # Default assumption
}

# Minimum potential difference (V) to consider galvanic coupling significant
MIN_POTENTIAL_DIFFERENCE_V = 0.05
# Maximum potential difference for severe coupling
SEVERE_POTENTIAL_DIFFERENCE_V = 0.50


# ── Data models ──────────────────────────────────────────────────────


@dataclass(frozen=True)
class GalvanicPairResult:
    """Result for a single galvanic pair."""

    anode_material: str
    cathode_material: str
    potential_difference_v: float
    anode_material_key: str
    cathode_material_key: str
    area_ratio_anode_to_cathode: float
    acceleration_factor: float
    severity: str
    current_density_estimate_ma_cm2: float
    description: str


@dataclass(frozen=True)
class GalvanicAssessmentResult:
    """Complete galvanic assessment for a set of materials."""

    pairs: list[GalvanicPairResult]
    overall_severity: str
    dominant_anode: str | None
    dominant_cathode: str | None
    max_acceleration_factor: float
    recommendations: list[str]


# ── Helper functions ─────────────────────────────────────────────────


def _get_galvanic_entry(material_key: str) -> GalvanicSeriesEntry | None:
    """Look up a material in the galvanic series."""
    galvanic_key = MATERIAL_TO_GALVANIC_MAP.get(material_key)
    if galvanic_key is None:
        return None
    return GALVANIC_SERIES_SEAWATER.get(galvanic_key)


def _potential_difference_v(potential_a: float, potential_b: float) -> float:
    """Absolute potential difference between two materials."""
    return abs(potential_a - potential_b)


def _acceleration_factor(
    potential_diff_v: float,
    area_ratio_a_c: float,  # anode area / cathode area
) -> float:
    """
    Estimate galvanic acceleration factor based on potential difference and area ratio.

    Larger cathode / smaller anode = more severe acceleration.
    Uses a mixed-potential theory approximation.
    """
    if potential_diff_v < MIN_POTENTIAL_DIFFERENCE_V:
        return 1.0  # No significant coupling

    # Base acceleration from potential difference
    base = 1.0 + (potential_diff_v / 0.15) * 2.0
    base = min(base, 15.0)

    # Area ratio effect: smaller anode relative to cathode = more acceleration
    if area_ratio_a_c > 0:
        # Normalize: area_ratio_a_c = 1.0 means equal areas
        area_factor = max(0.5, 1.0 / max(area_ratio_a_c, 0.01))
        area_factor = min(area_factor, 20.0)
    else:
        area_factor = 1.0

    return base * area_factor


def _severity_from_factor(factor: float) -> GalvanicSeverity:
    if factor >= 10.0:
        return GalvanicSeverity.SEVERE
    if factor >= 5.0:
        return GalvanicSeverity.HIGH
    if factor >= 3.0:
        return GalvanicSeverity.MODERATE
    if factor >= 1.5:
        return GalvanicSeverity.LOW
    return GalvanicSeverity.NEGLIGIBLE


def _current_density_estimate(
    potential_diff_v: float,
    electrolyte_conductivity_factor: float = 1.0,
) -> float:
    """
    Estimate galvanic current density (mA/cm²).

    Uses Ohm's law approximation: i = ΔE / R
    where R is estimated from electrolyte conductivity and polarization resistance.
    """
    if potential_diff_v < MIN_POTENTIAL_DIFFERENCE_V:
        return 0.0

    # Effective polarization resistance (ohm·cm²) as a function of environment
    # Higher conductivity = lower resistance = higher current
    base_resistance = 100.0  # ohm·cm² in seawater
    effective_resistance = base_resistance / max(electrolyte_conductivity_factor, 0.1)

    current_ma_cm2 = (potential_diff_v / effective_resistance) * 1000.0
    return max(0.0, current_ma_cm2)


# ── Main assessment API ──────────────────────────────────────────────


_ELECTROLYTE_CONDUCTIVITY_FACTORS: dict[str, float] = {
    "seawater": 1.0,
    "atmospheric": 0.3,
    "freshwater": 0.5,
    "soil": 0.7,
}


def assess_galvanic_coupling(
    materials_present: list[tuple[str, str, float]],  # (material_key, material_name, surface_area_m2)
    environment: str = "seawater",
) -> GalvanicAssessmentResult:
    """
    Assess galvanic coupling between multiple materials present in an asset.

    Args:
        materials_present: List of (material_key, material_name, surface_area_m2) tuples.
        environment: Corrosion environment ("seawater", "atmospheric", "freshwater", "soil").

    Returns:
        GalvanicAssessmentResult with pair-level and overall assessments.
    """
    if len(materials_present) < 2:
        return GalvanicAssessmentResult(
            pairs=[],
            overall_severity="negligible",
            dominant_anode=None,
            dominant_cathode=None,
            max_acceleration_factor=1.0,
            recommendations=["Single material — no galvanic coupling possible."],
        )

    # Look up galvanic potentials
    entries: list[tuple[str, str, float, GalvanicSeriesEntry | None]] = []
    for mat_key, mat_name, area in materials_present:
        entry = _get_galvanic_entry(mat_key)
        entries.append((mat_key, mat_name, area, entry))

    # Filter to those with known potentials
    known = [(mk, mn, a, e) for mk, mn, a, e in entries if e is not None]
    if len(known) < 2:
        return GalvanicAssessmentResult(
            pairs=[],
            overall_severity="negligible",
            dominant_anode=None,
            dominant_cathode=None,
            max_acceleration_factor=1.0,
            recommendations=[
                "Insufficient galvanic data for the present materials. "
                "Assume standard material compatibility."
            ],
        )

    # Select correct potential based on environment
    env_key = environment.lower()
    if env_key not in _ELECTROLYTE_CONDUCTIVITY_FACTORS:
        env_key = "seawater"

    conductivity = _ELECTROLYTE_CONDUCTIVITY_FACTORS[env_key]

    def get_potential(entry: GalvanicSeriesEntry) -> float:
        if env_key in ("seawater", "atmospheric", "freshwater"):
            return entry.potential_seawater_v
        if entry.potential_soil_v is not None:
            return entry.potential_soil_v
        return entry.potential_seawater_v

    # Evaluate all unique pairs
    pairs: list[GalvanicPairResult] = []
    for i in range(len(known)):
        for j in range(i + 1, len(known)):
            mk_a, mn_a, area_a, entry_a = known[i]
            mk_b, mn_b, area_b, entry_b = known[j]

            pot_a = get_potential(entry_a)
            pot_b = get_potential(entry_b)
            diff = _potential_difference_v(pot_a, pot_b)

            if diff < MIN_POTENTIAL_DIFFERENCE_V:
                continue

            # Determine anode (more negative) and cathode (more positive)
            if pot_a < pot_b:
                anode_key, anode_name = mk_a, mn_a
                cathode_key, cathode_name = mk_b, mn_b
                anode_pot, cathode_pot = pot_a, pot_b
                anode_area, cathode_area = area_a, area_b
            else:
                anode_key, anode_name = mk_b, mn_b
                cathode_key, cathode_name = mk_a, mn_a
                anode_pot, cathode_pot = pot_b, pot_a
                anode_area, cathode_area = area_b, area_a

            area_ratio = anode_area / max(cathode_area, 0.001)
            accel = _acceleration_factor(diff, area_ratio)
            severity = _severity_from_factor(accel).value
            current = _current_density_estimate(diff, conductivity)

            # Build description
            if accel >= 3.0:
                desc = (
                    f"{anode_name} (anode, {anode_pot:.3f}V) coupled with "
                    f"{cathode_name} (cathode, {cathode_pot:.3f}V): "
                    f"ΔE = {diff:.3f}V, area ratio A/C = {area_ratio:.2f}. "
                    f"Galvanic acceleration factor: {accel:.1f}x. "
                    f"{'SEVERE — immediate galvanic protection recommended.' if accel >= 8.0 else ''}"
                    f"{'Significant — consider electrical isolation or coating.' if 3.0 <= accel < 8.0 else ''}"
                )
            else:
                desc = (
                    f"Minor galvanic coupling between {anode_name} and "
                    f"{cathode_name}: acceleration factor {accel:.1f}x."
                )

            pairs.append(GalvanicPairResult(
                anode_material=anode_name,
                cathode_material=cathode_name,
                potential_difference_v=round(diff, 4),
                anode_material_key=anode_key,
                cathode_material_key=cathode_key,
                area_ratio_anode_to_cathode=round(area_ratio, 2),
                acceleration_factor=round(accel, 1),
                severity=severity,
                current_density_estimate_ma_cm2=round(current, 3),
                description=desc.strip(),
            ))

    # Overall assessment
    if not pairs:
        return GalvanicAssessmentResult(
            pairs=[],
            overall_severity="negligible",
            dominant_anode=None,
            dominant_cathode=None,
            max_acceleration_factor=1.0,
            recommendations=["No significant galvanic coupling detected between present materials."],
        )

    max_accel = max(p.acceleration_factor for p in pairs)
    overall_sev = _severity_from_factor(max_accel).value

    # Find the most anodic and most cathodic materials
    all_anodes: dict[str, float] = {}
    all_cathodes: dict[str, float] = {}
    for p in pairs:
        all_anodes[p.anode_material_key] = max(
            all_anodes.get(p.anode_material_key, 0),
            p.acceleration_factor,
        )
        all_cathodes[p.cathode_material_key] = max(
            all_cathodes.get(p.cathode_material_key, 0),
            p.acceleration_factor,
        )

    dominant_anode = max(all_anodes, key=all_anodes.get) if all_anodes else None
    dominant_cathode = max(all_cathodes, key=all_cathodes.get) if all_cathodes else None

    # Build recommendations
    recommendations = []
    if overall_sev in ("severe", "high"):
        recommendations.append(
            "CRITICAL: Galvanic protection required. Use electrical isolation, "
            "dielectric unions, or cathodic protection to mitigate severe galvanic coupling."
        )
        recommendations.append(
            f"Dominant anode identified: {dominant_anode}. Consider coating or replacing "
            f"with a more noble material."
        )
        recommendations.append(
            f"Dominant cathode identified: {dominant_cathode}. Ensure cathode area is "
            f"minimised relative to anode to reduce acceleration."
        )
    elif overall_sev == "moderate":
        recommendations.append(
            "Moderate galvanic risk detected. Consider coating the cathode surface "
            "or installing insulating gaskets at dissimilar metal junctions."
        )
    else:
        recommendations.append(
            "Low galvanic risk. Standard material compatibility is adequate."
        )

    recommendations.append(
        "For submerged or buried assets, consider cathodic protection design "
        "that accounts for the most anodic material in the galvanic series."
    )

    return GalvanicAssessmentResult(
        pairs=pairs,
        overall_severity=overall_sev,
        dominant_anode=dominant_anode,
        dominant_cathode=dominant_cathode,
        max_acceleration_factor=round(max_accel, 1),
        recommendations=recommendations,
    )


def get_galvanic_correction_factor(
    assessment: GalvanicAssessmentResult,
    base_corrosion_rate_mm_per_year: float,
    is_anodic_material: bool = True,
) -> float:
    """
    Compute a corrosion rate correction factor from galvanic assessment.

    For anodic materials, the rate is accelerated.
    For cathodic materials, the rate may be slightly reduced (cathodic protection).
    """
    if not assessment.pairs:
        return base_corrosion_rate_mm_per_year

    if is_anodic_material:
        # The anodic material experiences accelerated corrosion
        acceleration = 1.0 + (assessment.max_acceleration_factor - 1.0) * 0.3
        return base_corrosion_rate_mm_per_year * acceleration
    else:
        # The cathodic material may experience slight reduction
        reduction = max(0.5, 1.0 - (assessment.max_acceleration_factor - 1.0) * 0.05)
        return base_corrosion_rate_mm_per_year * reduction
