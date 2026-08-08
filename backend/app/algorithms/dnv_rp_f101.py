"""
DNV-RP-F101 Corroded Pipelines Assessment.
Burst pressure assessment for pipelines with corrosion defects.
References: DNV-RP-F101 (2021) - Corroded Pipelines
"""
from __future__ import annotations
import math
from dataclasses import dataclass
from enum import Enum


class SafetyClass(str, Enum):
    LOW = "low"
    NORMAL = "normal"
    HIGH = "high"


class InspectionMethod(str, Enum):
    MAGNETIC_FLUX_LEAKAGE = "mfl"
    ULTRASONIC = "ultrasonic"
    VISUAL = "visual"


@dataclass
class PipelineAssessment:
    pipe_od_mm: float
    wall_thickness_mm: float
    steel_grade: str
    smys_mpa: float
    design_pressure_mpa: float
    defect_depth_mm: float
    defect_length_mm: float
    corrosion_rate_mm_per_year: float
    burst_pressure_mpa: float
    safe_working_pressure_mpa: float
    usage_factor: float
    assessment_passes: bool
    remaining_life_years: float
    inspection_interval_years: float
    notes: list[str]


@dataclass
class CorrosionRateAssessment:
    current_wall_mm: float
    original_wall_mm: float
    years_in_service: float
    corrosion_rate_mm_per_year: float
    remaining_wall_at_next_inspection_mm: float
    next_inspection_years: float
    critical_wall_mm: float
    notes: list[str]


# SMYS (Specified Minimum Yield Strength) for common pipeline grades
SMYS_GRADES: dict[str, float] = {
    "X42": 290.0,
    "X46": 317.0,
    "X52": 359.0,
    "X56": 386.0,
    "X60": 414.0,
    "X65": 448.0,
    "X70": 483.0,
    "X80": 552.0,
    "X100": 690.0,
    "API_5L_GrB": 241.0,
}


# Safety class usage factors (DNV-RP-F101 Table 3-1)
SAFETY_CLASS_FACTORS: dict[SafetyClass, float] = {
    SafetyClass.LOW: 0.72,
    SafetyClass.NORMAL: 0.67,
    SafetyClass.HIGH: 0.56,
}

def assess_single_defect(
    pipe_od_mm: float = 508.0,
    wall_thickness_mm: float = 12.7,
    steel_grade: str = "X52",
    design_pressure_mpa: float = 6.0,
    defect_depth_mm: float = 4.0,
    defect_length_mm: float = 200.0,
    safety_class: SafetyClass = SafetyClass.NORMAL,
    years_in_service: float = 15.0,
) -> PipelineAssessment:
    """
    DNV-RP-F101 Section 8 - Single defect assessment.
    
    Burst pressure (single defect):
    P_burst = SMYS * (2*t/D) * ((1-d/t) / (1 - (d/t)/Q))
    where Q = sqrt(1 + 0.31 * (L/sqrt(D*t))^2)
    """
    smys = SMYS_GRADES.get(steel_grade, 359.0)
    D = pipe_od_mm
    t = wall_thickness_mm
    d = defect_depth_mm
    L = defect_length_mm
    
    # Folias factor (bulging factor)
    z = L * L / (D * t)  # Normalized length parameter
    if z <= 50:
        Q = math.sqrt(1 + 0.31 * z)
    else:
        Q = 0.032 * z + 3.3  # For long defects
    
    # Burst pressure
    d_t_ratio = d / t
    if d_t_ratio >= 0.85:
        return PipelineAssessment(
            pipe_od_mm=D, wall_thickness_mm=t, steel_grade=steel_grade,
            smys_mpa=smys, design_pressure_mpa=design_pressure_mpa,
            defect_depth_mm=d, defect_length_mm=L,
            corrosion_rate_mm_per_year=0.0,
            burst_pressure_mpa=0.0, safe_working_pressure_mpa=0.0,
            usage_factor=0.0, assessment_passes=False,
            remaining_life_years=0.0, inspection_interval_years=0.0,
            notes=["Defect depth exceeds 85% of wall thickness - immediate repair required"])
    
    p_burst = smys * (2.0 * t / D) * ((1.0 - d_t_ratio) / (1.0 - d_t_ratio / Q))
    
    # Usage factor from safety class
    usage_factor = SAFETY_CLASS_FACTORS.get(safety_class, 0.67)
    
    # Safe working pressure
    p_safe = p_burst * usage_factor
    
    # Assessment
    passes = p_safe >= design_pressure_mpa
    
    # Corrosion rate
    corrosion_rate = d / years_in_service if years_in_service > 0 else 0.1
    
    # Remaining life (time until d/t = 0.85)
    max_allowed_depth = t * 0.85
    remaining_depth = max_allowed_depth - d
    if corrosion_rate > 0:
        remaining_life = remaining_depth / corrosion_rate
    else:
        remaining_life = 20.0
    remaining_life = max(0.0, min(remaining_life, 30.0))
    
    notes = []
    if passes:
        notes.append(f"DNV-RP-F101 single defect: PASS. Burst P={p_burst:.2f} MPa, Safe P={p_safe:.2f} MPa")
    else:
        notes.append(f"DNV-RP-F101 single defect: FAIL. Burst P={p_burst:.2f} MPa, Safe P={p_safe:.2f} MPa")
    notes.append(f"Folias factor Q={Q:.3f}, d/t ratio={d_t_ratio:.3f}")
    notes.append(f"Remaining life: {remaining_life:.1f} years")
    
    return PipelineAssessment(
        pipe_od_mm=D, wall_thickness_mm=t, steel_grade=steel_grade,
        smys_mpa=smys, design_pressure_mpa=design_pressure_mpa,
        defect_depth_mm=d, defect_length_mm=L,
        corrosion_rate_mm_per_year=round(corrosion_rate, 4),
        burst_pressure_mpa=round(p_burst, 3),
        safe_working_pressure_mpa=round(p_safe, 3),
        usage_factor=usage_factor, assessment_passes=passes,
        remaining_life_years=round(remaining_life, 1),
        inspection_interval_years=round(min(remaining_life / 2.0, 5.0), 1),
        notes=notes,
    )


def assess_corrosion_rate(
    current_wall_mm: float, original_wall_mm: float,
    years_in_service: float, design_life_years: float = 25.0,
    safety_factor: float = 0.8,
) -> CorrosionRateAssessment:
    """Corrosion rate assessment per DNV-RP-F101 Section 5."""
    metal_loss = original_wall_mm - current_wall_mm
    corrosion_rate = metal_loss / max(years_in_service, 0.5)
    
    # Critical wall thickness (safety factor applied)
    critical_wall = original_wall_mm * (1.0 - safety_factor)
    
    # Remaining life
    if corrosion_rate > 0:
        remaining_years = (current_wall_mm - critical_wall) / corrosion_rate
    else:
        remaining_years = design_life_years
    remaining_years = max(0.0, min(remaining_years, design_life_years))
    
    # Wall at next inspection
    next_inspection = max(1.0, min(remaining_years / 2.0, 5.0))
    wall_at_inspection = current_wall_mm - corrosion_rate * next_inspection
    
    notes = [
        f"Corrosion rate: {corrosion_rate:.4f} mm/year",
        f"Remaining life: {remaining_years:.1f} years (design life: {design_life_years} yrs)",
        f"Estimated wall at next inspection ({next_inspection:.0f} yrs): {wall_at_inspection:.2f} mm",
    ]
    if wall_at_inspection < critical_wall:
        notes.append("WARNING: Wall thickness may reach critical before next inspection")
    
    return CorrosionRateAssessment(
        current_wall_mm=current_wall_mm, original_wall_mm=original_wall_mm,
        years_in_service=years_in_service,
        corrosion_rate_mm_per_year=round(corrosion_rate, 4),
        remaining_wall_at_next_inspection_mm=round(wall_at_inspection, 2),
        next_inspection_years=round(next_inspection, 1),
        critical_wall_mm=round(critical_wall, 2),
        notes=notes,
    )
