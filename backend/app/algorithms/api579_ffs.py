"""
API 579-1/ASME FFS-1 Fitness-For-Service Level 1 Assessment.
General metal loss assessment for pressure vessels, piping, and tanks.
References: API 579-1/ASME FFS-1 2021 Edition, Part 4 (General Metal Loss)
"""
from __future__ import annotations
import math
from dataclasses import dataclass
from enum import Enum


class ComponentType(str, Enum):
    CYLINDRICAL_SHELL = "cylindrical_shell"
    SPHERICAL_SHELL = "spherical_shell"
    ELLIPTICAL_HEAD = "elliptical_head"
    HEMISPHERICAL_HEAD = "hemispherical_head"
    CONICAL_SECTION = "conical_section"
    PIPE = "pipe"
    TANK_BOTTOM = "tank_bottom"


class AssessmentLevel(str, Enum):
    LEVEL_1 = "Level 1"
    LEVEL_2 = "Level 2"
    LEVEL_3 = "Level 3"


@dataclass
class MetalLossAssessment:
    """API 579 Part 4 general metal loss assessment result."""
    component: ComponentType
    material: str
    design_pressure_mpa: float
    design_temperature_c: float
    current_min_wall_mm: float
    required_wall_mm: float
    original_wall_mm: float
    corrosion_rate_mm_per_year: float
    remaining_life_years: float
    assessment_passes: bool
    mawp_mpa: float
    inspection_interval_years: float
    notes: list[str]


@dataclass
class PittingAssessment:
    """API 579 Part 6 pitting corrosion assessment."""
    passes: bool
    pit_density: float
    max_pit_depth_mm: float
    avg_pit_depth_mm: float
    pit_critical_depth_mm: float
    remaining_life_years: float
    mawp_reduced_mpa: float
    notes: list[str]


# Material allowable stress values (MPa) at temperature
# Sources: ASME BPVC Section II Part D
MATERIAL_ALLOWABLE_STRESS: dict[str, dict[float, float]] = {
    "carbon_steel": {20: 138.0, 100: 138.0, 200: 129.0, 300: 111.0, 400: 76.0},
    "stainless_304": {20: 138.0, 100: 128.0, 200: 111.0, 300: 100.0, 400: 90.0},
    "stainless_316": {20: 138.0, 100: 130.0, 200: 115.0, 300: 104.0, 400: 95.0},
}


WELD_JOINT_EFFICIENCY: dict[str, float] = {
    "full_radiographed": 1.0,
    "spot_radiographed": 0.85,
    "not_radiographed": 0.70,
}


def interpolate_stress(material: str, temp_c: float) -> float:
    """Interpolate allowable stress at temperature."""
    stresses = MATERIAL_ALLOWABLE_STRESS.get(material, MATERIAL_ALLOWABLE_STRESS["carbon_steel"])
    temps = sorted(stresses.keys())
    if temp_c <= temps[0]: return stresses[temps[0]]
    if temp_c >= temps[-1]: return stresses[temps[-1]]
    for i in range(len(temps) - 1):
        if temps[i] <= temp_c <= temps[i + 1]:
            frac = (temp_c - temps[i]) / (temps[i + 1] - temps[i])
            return stresses[temps[i]] + frac * (stresses[temps[i + 1]] - stresses[temps[i]])
    return stresses[temps[-1]]
def required_wall_thickness_pressure_vessel(
    design_pressure_mpa: float,
    inside_diameter_mm: float,
    allowable_stress_mpa: float,
    weld_efficiency: float = 1.0,
    corrosion_allowance_mm: float = 2.0,
    component: ComponentType = ComponentType.CYLINDRICAL_SHELL,
) -> float:
    """
    API 579 Part 4 / ASME BPVC Section VIII Div 1 required wall thickness.
    Cylindrical shell: t = P*R / (S*E - 0.6*P) + CA
    Spherical shell: t = P*R / (2*S*E - 0.2*P) + CA
    """
    r = inside_diameter_mm / 2.0
    if component == ComponentType.CYLINDRICAL_SHELL or component == ComponentType.PIPE:
        t_min = design_pressure_mpa * r / (allowable_stress_mpa * weld_efficiency - 0.6 * design_pressure_mpa)
    elif component in (ComponentType.SPHERICAL_SHELL, ComponentType.HEMISPHERICAL_HEAD):
        t_min = design_pressure_mpa * r / (2.0 * allowable_stress_mpa * weld_efficiency - 0.2 * design_pressure_mpa)
    else:
        t_min = design_pressure_mpa * r / (allowable_stress_mpa * weld_efficiency - 0.6 * design_pressure_mpa)
    return max(0.0, t_min) + corrosion_allowance_mm


def calculate_mawp(
    current_wall_mm: float,
    inside_diameter_mm: float,
    allowable_stress_mpa: float,
    weld_efficiency: float = 1.0,
    component: ComponentType = ComponentType.CYLINDRICAL_SHELL,
    corrosion_allowance_mm: float = 2.0,
) -> float:
    """Calculate Maximum Allowable Working Pressure from current wall thickness."""
    t_effective = max(0.1, current_wall_mm - corrosion_allowance_mm)
    r = inside_diameter_mm / 2.0
    if component == ComponentType.CYLINDRICAL_SHELL:
        mawp = allowable_stress_mpa * weld_efficiency * t_effective / (r + 0.6 * t_effective)
    elif component in (ComponentType.SPHERICAL_SHELL, ComponentType.HEMISPHERICAL_HEAD):
        mawp = 2.0 * allowable_stress_mpa * weld_efficiency * t_effective / (r + 0.2 * t_effective)
    else:
        mawp = allowable_stress_mpa * weld_efficiency * t_effective / (r + 0.6 * t_effective)
    return max(0.0, mawp)


def assess_general_metal_loss(
    component: ComponentType = ComponentType.CYLINDRICAL_SHELL,
    material: str = "carbon_steel",
    design_pressure_mpa: float = 1.5,
    design_temp_c: float = 100.0,
    inside_diameter_mm: float = 1000.0,
    original_wall_mm: float = 12.0,
    current_min_wall_mm: float = 9.0,
    years_in_service: float = 10.0,
    weld_quality: str = "full_radiographed",
    corrosion_allowance_mm: float = 2.0,
) -> MetalLossAssessment:
    """
    API 579-1 Part 4 Level 1 general metal loss assessment.
    """
    S = interpolate_stress(material, design_temp_c)
    E = WELD_JOINT_EFFICIENCY.get(weld_quality, 0.85)
    
    t_required = required_wall_thickness_pressure_vessel(
        design_pressure_mpa, inside_diameter_mm, S, E,
        corrosion_allowance_mm, component)
    
    # Corrosion rate (historical)
    metal_loss = original_wall_mm - current_min_wall_mm
    if years_in_service > 0:
        corrosion_rate = metal_loss / years_in_service
    else:
        corrosion_rate = 0.0
    
    # Remaining life (wall loss until t_required)
    available_loss = current_min_wall_mm - t_required
    
    # Check if assessment is acceptable
    t_min_future = current_min_wall_mm - corrosion_rate * 5.0  # 5-year inspection interval
    passes = t_required <= current_min_wall_mm and t_min_future >= t_required * 0.9
    
    if corrosion_rate > 0:
        remaining_life = available_loss / corrosion_rate
    else:
        remaining_life = 20.0
    
    remaining_life = max(0.0, min(remaining_life, 30.0))
    
    # MAWP
    mawp = calculate_mawp(current_min_wall_mm, inside_diameter_mm, S, E, component, corrosion_allowance_mm)
    
    notes = []
    if passes:
        notes.append(f"Level 1 assessment PASSES. Required t={t_required:.2f}mm <= current t={current_min_wall_mm:.2f}mm")
    else:
        notes.append(f"Level 1 assessment FAILS. Required t={t_required:.2f}mm > current t={current_min_wall_mm:.2f}mm")
    notes.append(f"Corrosion rate: {corrosion_rate:.4f} mm/year (over {years_in_service:.0f} years)")
    notes.append(f"Remaining life: {remaining_life:.1f} years at current corrosion rate")
    notes.append(f"MAWP: {mawp:.3f} MPa vs Design: {design_pressure_mpa:.2f} MPa")
    if not passes:
        notes.append("Recommend Level 2 assessment or repair/replacement")
    
    inspection_interval = min(remaining_life / 2.0, 10.0) if remaining_life > 0 else 1.0
    
    return MetalLossAssessment(
        component=component, material=material,
        design_pressure_mpa=design_pressure_mpa,
        design_temperature_c=design_temp_c,
        current_min_wall_mm=current_min_wall_mm,
        required_wall_mm=round(t_required, 2),
        original_wall_mm=original_wall_mm,
        corrosion_rate_mm_per_year=round(corrosion_rate, 4),
        remaining_life_years=round(remaining_life, 1),
        assessment_passes=passes,
        mawp_mpa=round(mawp, 3),
        inspection_interval_years=round(inspection_interval, 1),
        notes=notes,
    )


def assess_pitting(
    max_pit_depth_mm: float,
    avg_pit_depth_mm: float,
    wall_thickness_mm: float,
    pit_density_pct: float = 5.0,
    years_in_service: float = 10.0,
) -> PittingAssessment:
    """
    API 579-1 Part 6 Level 1 pitting assessment.
    """
    rt = (wall_thickness_mm - max_pit_depth_mm) / wall_thickness_mm
    rs = pit_density_pct / 100.0
    
    # API 579 Part 6 Table 6.2 acceptance criteria
    if rt >= 0.9 and rs <= 0.10:
        passes = True
        notes = ["Pitting assessment PASSES - Minor pitting only"]
    elif rt >= 0.8 and rs <= 0.05:
        passes = True
        notes = ["Pitting assessment PASSES - Moderate pitting, low density"]
    else:
        passes = False
        notes = ["Pitting assessment FAILS - Level 2 analysis recommended"]
    
    pit_critical = wall_thickness_mm * 0.4
    pit_growth_rate = avg_pit_depth_mm / max(years_in_service, 1)
    remaining_life = (pit_critical - max_pit_depth_mm) / max(pit_growth_rate, 0.001)
    remaining_life = max(0.0, min(remaining_life, 30.0))
    
    return PittingAssessment(
        passes=passes, pit_density=pit_density_pct,
        max_pit_depth_mm=max_pit_depth_mm, avg_pit_depth_mm=avg_pit_depth_mm,
        pit_critical_depth_mm=round(pit_critical, 2),
        remaining_life_years=round(remaining_life, 1),
        mawp_reduced_mpa=0.0,
        notes=notes,
    )
