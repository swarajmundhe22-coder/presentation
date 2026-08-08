"""
ASME B31G — Remaining Strength of Corroded Pipelines.

Implements the ASME B31G-2012 (R2017) standard methods for assessing
corroded pipeline defects and determining safe operating pressure.

References:
  - ASME B31G-2012 (R2017) — Manual for Determining the Remaining
    Strength of Corroded Pipelines
  - RSTRENG (Modified B31G) — PRCI / Kiefner & Associates
  - 49 CFR Part 192 — Transportation of Natural Gas (MAOP)

Methods implemented:
  1. Original B31G (parabolic area approximation, 2/3*d*L)
  2. Modified B31G / RSTRENG (0.85*d*L rectangular area)
  3. Effective Area (river-bottom profile) — Level 2
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from enum import Enum
from typing import Literal

from app.algorithms.safe_math import safe_divide, clamp, validate_inputs, safe_apply


class B31GMethod(str, Enum):
    """ASME B31G assessment method."""
    ORIGINAL = "original"           # Parabolic area (2/3*d*L)
    MODIFIED = "modified"           # Rectangular area (0.85*d*L)
    EFFECTIVE_AREA = "effective_area"  # River-bottom profile (Level 2)


class AssessmentResult(str, Enum):
    PASS = "pass"  # nosec B105
    FAIL = "fail"
    CONDITIONAL = "conditional"   # Requires further investigation


@dataclass(frozen=True)
class B31GInput:
    """Input parameters for B31G assessment."""
    pipe_od_mm: float              # Outer diameter (mm)
    wall_thickness_mm: float       # Nominal wall thickness (mm)
    smys_mpa: float                # Specified Minimum Yield Strength (MPa)
    design_pressure_mpa: float     # MAOP or design pressure (MPa)
    defect_depth_mm: float         # Maximum defect depth (mm)
    defect_length_mm: float        # Axial defect length (mm)
    defect_width_mm: float | None = None  # Width (used in effective area)
    weld_factor: float = 1.0       # Weld strength factor (0.8-1.0)
    temperature_derating: float = 1.0  # Temperature derating factor


@dataclass(frozen=True)
class B31GResult:
    """Complete ASME B31G assessment result."""
    method: B31GMethod
    flow_stress_mpa: float
    folias_factor: float
    burst_pressure_mpa: float
    safe_pressure_mpa: float
    usage_factor: float
    assessment: AssessmentResult
    remaining_life_years: float
    d_t_ratio: float
    defect_length_parameter: float  # L²/(D*t)
    notes: list[str] = field(default_factory=list)


# ── Grade look-up ────────────────────────────────────────────────────

PIPE_GRADES: dict[str, float] = {
    "A25": 172.0,
    "A": 207.0,
    "B": 241.0,
    "X42": 290.0,
    "X46": 317.0,
    "X52": 359.0,
    "X56": 386.0,
    "X60": 414.0,
    "X65": 448.0,
    "X70": 483.0,
    "X80": 552.0,
    "X90": 621.0,
    "X100": 690.0,
}

# Long-form pipe specification → grade key
PIPE_SPECS: dict[str, str] = {
    # API 5L (American Petroleum Institute)
    "api_5l_gr_a": "A",
    "api_5l_gr_b": "B",
    "api_5l_x42": "X42",
    "api_5l_x46": "X46",
    "api_5l_x52": "X52",
    "api_5l_x56": "X56",
    "api_5l_x60": "X60",
    "api_5l_x65": "X65",
    "api_5l_x70": "X70",
    "api_5l_x80": "X80",
    # ASTM equivalences
    "astm_a53_gr_b": "B",
    "astm_a106_gr_b": "B",
    "astm_a106_gr_c": "X42",
    "astm_a333_gr_6": "B",
    "astm_a333_gr_3": "A",
    # ISO 3183 / ISO 245 (European standard)
    "iso_3183_l245": "X42",
    "iso_3183_l290": "X46",
    "iso_3183_l360": "X52",
    "iso_3183_l415": "X60",
    "iso_3183_l450": "X65",
    "iso_3183_l485": "X70",
    "iso_3183_l555": "X80",
    "iso_l245": "X42",
    "iso_l290": "X46",
    "iso_l360": "X52",
    "iso_l415": "X60",
    "iso_l450": "X65",
    "iso_l485": "X70",
    "iso_l555": "X80",
    # EN 10208 (European standard for line pipe)
    "en_10208_l360": "X52",
    "en_10208_l415": "X60",
    "en_10208_l450": "X65",
    "en_10208_l485": "X70",
    "en_10208_l555": "X80",
    # EN 10216 / EN 10217 (European pressure pipe)
    "en_10216_p235gh": "B",      # P235GH: 235 MPa ≈ B (241 MPa)
    "en_10216_p265gh": "B",      # P265GH: 265 MPa — map to B (241) for conservatism
    "en_10217_p235gh": "B",
    "en_10217_p265gh": "B",      # P265GH mapped conservatively to B
    # DIN (German)
    "din_st35": "B",
    "din_st52": "X52",
    "din_st37": "A",
    "din_l290": "X46",
    "din_l360": "X52",
    "din_l415": "X60",
    "din_l450": "X65",
    "din_l485": "X70",
    # GB/T 9711 (Chinese national standard — line pipe)
    "gb_t9711_l245": "X42",
    "gb_t9711_l290": "X46",
    "gb_t9711_l320": "X46",
    "gb_t9711_l360": "X52",
    "gb_t9711_l390": "X56",
    "gb_t9711_l415": "X60",
    "gb_t9711_l450": "X65",
    "gb_t9711_l485": "X70",
    "gb_t9711_l555": "X80",
    # GB/T 8163 (Chinese seamless steel pipe)
    "gb_t8163_10": "A",
    "gb_t8163_20": "B",
    "gb_t8163_q345": "X52",
    # GB/T 3091 (Chinese welded steel pipe)
    "gb_t3091_q235": "A",
    "gb_t3091_q345": "X52",
    # GOST (Russian / Eurasian standard — SMYS in MPa directly)
    "gost_8731_st20": "B",      # St20: ~245 MPa yield ≈ API 5L B
    "gost_8731_st45": "X52",    # St45: ~355 MPa yield ≈ X52
    "gost_8731_17g1s": "X42",   # 17G1S: ~295 MPa yield ≈ X42
    "gost_8731_17g1su": "X42",
    "gost_20295_k34": "X46",    # K34: 333 MPa yield ≈ X46 (317 MPa)
    "gost_20295_k38": "X52",    # K38: 373 MPa yield ≈ X52 (359 MPa)
    "gost_20295_k42": "X56",    # K42: 412 MPa yield ≈ X56 (386 MPa)
    "gost_20295_k50": "X70",    # K50: 490 MPa yield ≈ X70 (483 MPa)
    "gost_20295_k52": "X70",    # K52: 510 MPa yield ≈ X70 (483 MPa)
    "gost_20295_k55": "X70",    # K55: 539 MPa yield → X70 (483 MPa) for conservatism
    "gost_20295_k60": "X80",    # K60: 588 MPa yield ≈ X80 (552 MPa)
    # JIS (Japanese Industrial Standard)
    "jis_g3454_stpg370": "B",
    "jis_g3454_stpg410": "X42",
    "jis_g3455_sts370": "B",
    "jis_g3455_sts410": "X42",
    "jis_g3456_stpt370": "B",
    "jis_g3456_stpt410": "X42",
    "jis_g3457_sgp": "A",
    # JIS G 3444 (carbon steel pipes for general structural purposes)
    "jis_g3444_stk400": "A",
    "jis_g3444_stk490": "B",
    # CSA Z245.1 (Canadian standard)
    "csa_z245_1_241": "B",
    "csa_z245_1_290": "X42",
    "csa_z245_1_359": "X52",
    "csa_z245_1_414": "X60",
    "csa_z245_1_448": "X65",
    "csa_z245_1_483": "X70",
    "csa_z245_1_552": "X80",
}


def resolve_smys(grade_or_spec: str) -> float:
    """Resolve SMYS from a grade key, pipe specification, or raw float string."""
    g = grade_or_spec.upper().strip()

    # Already a numeric value?
    try:
        return float(g)
    except ValueError:
        pass

    # Direct grade key
    if g in PIPE_GRADES:
        return PIPE_GRADES[g]

    # Pipe spec (normalised lookup key)
    lookup = g.lower().replace("-", "_").replace(" ", "_")
    resolved = PIPE_SPECS.get(lookup)
    if resolved and resolved in PIPE_GRADES:
        return PIPE_GRADES[resolved]

    # Fallback: X52 (most common)
    return PIPE_GRADES["X52"]


# ── Folias (bulging) factor ──────────────────────────────────────────

def _folias_factor_original(z: float) -> float:
    """
    Original B31G Folias factor.

    M = sqrt(1 + 0.8 * L²/(D*t))
    Valid for all L.
    """
    return math.sqrt(1.0 + 0.8 * z)


def _folias_factor_modified(z: float) -> float:
    """
    Modified B31G (RSTRENG) Folias factor.

    For z ≤ 50:  M = sqrt(1 + 0.6275*z - 0.003375*z²)
    For z > 50:  M = 0.032*z + 3.3
    """
    if z <= 50.0:
        return math.sqrt(1.0 + 0.6275 * z - 0.003375 * z * z)
    return 0.032 * z + 3.3


# ── Failure pressure ─────────────────────────────────────────────────

def _failure_pressure_original(
    flow_stress_mpa: float,
    t: float,
    D: float,
    d: float,
    M: float,
    z: float = 0.0,
) -> float:
    """
    Original B31G failure pressure (parabolic 2/3*d*L area).

    For z ≤ 20:
        Pf = (2*S_flow*t/D) * [(1 - 2/3*(d/t)) / (1 - 2/3*(d/t)*(1/M))]
    For z > 20:
        Pf = (2*S_flow*t/D) * (1 - d/t)
    """
    d_t = safe_divide(d, t, 0.0)
    if d_t >= 0.80:
        return 0.0  # Per 80% rule — immediate repair

    term_1 = (2.0 * flow_stress_mpa * t) / max(D, 1.0)

    if z <= 20.0:
        numerator = 1.0 - (2.0 / 3.0) * d_t
        denominator = 1.0 - (2.0 / 3.0) * d_t * (1.0 / max(M, 1.0))
        return term_1 * safe_divide(numerator, denominator, 0.0)
    else:
        return term_1 * (1.0 - d_t)


def _failure_pressure_modified(
    flow_stress_mpa: float,
    t: float,
    D: float,
    d: float,
    M: float,
) -> float:
    """
    Modified B31G (RSTRENG) failure pressure (0.85*d*L rectangular area).

    Pf = (2*S_flow*t/D) * [(1 - 0.85*(d/t)) / (1 - 0.85*(d/t)*(1/M))]
    """
    d_t = safe_divide(d, t, 0.0)
    if d_t >= 0.80:
        return 0.0

    term_1 = (2.0 * flow_stress_mpa * t) / max(D, 1.0)
    numerator = 1.0 - 0.85 * d_t
    denominator = 1.0 - 0.85 * d_t * (1.0 / max(M, 1.0))
    return term_1 * safe_divide(numerator, denominator, 0.0)


# ── Defect length parameter ──────────────────────────────────────────

def _defect_length_parameter(L: float, D: float, t: float) -> float:
    """Normalised defect length parameter z = L²/(D*t)."""
    return safe_divide(L * L, D * t, 0.0)


# ── Level 2: Effective Area (river-bottom profile) ───────────────────

@dataclass(frozen=True)
class DefectProfilePoint:
    """Single axial point in a corrosion defect profile."""
    axial_position_mm: float      # Distance from reference edge (mm)
    depth_mm: float               # Measured depth at this position (mm)


@dataclass(frozen=True)
class EffectiveAreaResult:
    """Level 2 effective area assessment result."""
    effective_depth_mm: float
    effective_area_fraction: float    # A/A₀ ratio
    critical_sub_length_mm: float
    profile_point_count: int
    slope_adjusted: bool


def compute_effective_area(
    profile: list[DefectProfilePoint],
    wall_thickness_mm: float,
) -> EffectiveAreaResult:
    """
    Compute the effective area from a measured river-bottom profile (Level 2).

    The method uses a sliding window approach to find the critical sub-length
    that produces the lowest remaining strength ratio.

    Args:
        profile: List of measured depth points along the axial direction.
                 Each point is (axial_position_mm, depth_mm).
        wall_thickness_mm: Nominal wall thickness.

    Returns:
        EffectiveAreaResult with the effective depth and area fraction.
    """
    if not profile or len(profile) < 2:
        return EffectiveAreaResult(
            effective_depth_mm=0.0,
            effective_area_fraction=1.0,
            critical_sub_length_mm=0.0,
            profile_point_count=len(profile),  # noqa: FURB129
            slope_adjusted=False,
        )

    # Sort by axial position
    sorted_pts = sorted(profile, key=lambda p: p.axial_position_mm)
    n = len(sorted_pts)
    t = max(wall_thickness_mm, 1.0)

    total_length = sorted_pts[-1].axial_position_mm - sorted_pts[0].axial_position_mm

    # Compute the total metal loss area (A) via trapezoidal integration
    total_area = 0.0
    for i in range(n - 1):
        x0 = sorted_pts[i].axial_position_mm
        x1 = sorted_pts[i + 1].axial_position_mm
        d0 = min(sorted_pts[i].depth_mm, t * 0.99)
        d1 = min(sorted_pts[i + 1].depth_mm, t * 0.99)
        dx = max(x1 - x0, 0.001)
        # Trapezoidal area
        segment_area = (d0 + d1) * dx / 2.0
        total_area += segment_area

    # Maximum depth
    d_max = min(max(p.depth_mm for p in sorted_pts), t * 0.99)

    # Original rectangular area (A₀ = d_max * L_total)
    a0 = d_max * max(total_length, 1.0)

    # Effective area fraction
    area_fraction = safe_divide(total_area, a0, 1.0)

    # Effective depth: the uniform depth that would give the same total area
    effective_depth = safe_divide(total_area, max(total_length, 1.0), 0.0)

    # Slope adjustment: if adjacent depth changes exceed 20% of wall thickness,
    # the profile represents a complex multi-peak defect
    max_delta = 0.0
    for i in range(n - 1):
        delta = abs(sorted_pts[i + 1].depth_mm - sorted_pts[i].depth_mm)
        if delta > max_delta:
            max_delta = delta
    slope_adjusted = (max_delta / max(t, 1.0)) > 0.20

    # Find critical sub-length via sliding window
    min_window_ratio = 1.0
    critical_sub_length = total_length
    min_window_length = max(total_length * 0.2, 10.0)  # Min 20% of total or 10mm

    for start_idx in range(n):
        for end_idx in range(start_idx + 1, n):
            sub_len = sorted_pts[end_idx].axial_position_mm - sorted_pts[start_idx].axial_position_mm
            if sub_len < min_window_length:
                continue

            # Area of sub-window
            window_area = 0.0
            for i in range(start_idx, end_idx):
                x0 = sorted_pts[i].axial_position_mm
                x1 = sorted_pts[i + 1].axial_position_mm
                d0 = min(sorted_pts[i].depth_mm, t * 0.99)
                d1 = min(sorted_pts[i + 1].depth_mm, t * 0.99)
                window_area += (d0 + d1) * (x1 - x0) / 2.0

            # Max depth in window
            max_d_in_window = min(max(sorted_pts[k].depth_mm for k in range(start_idx, end_idx + 1)), t * 0.99)
            a0_window = max_d_in_window * sub_len
            window_ratio = safe_divide(window_area, a0_window, 1.0)

            if window_ratio < min_window_ratio:
                min_window_ratio = window_ratio
                critical_sub_length = sub_len

    return EffectiveAreaResult(
        effective_depth_mm=round(effective_depth, 3),
        effective_area_fraction=round(area_fraction, 4),
        critical_sub_length_mm=round(critical_sub_length, 1),
        profile_point_count=n,
        slope_adjusted=slope_adjusted,
    )


def assess_effective_area(
    pipe_od_mm: float,
    wall_thickness_mm: float,
    smys_mpa: float,
    design_pressure_mpa: float,
    profile: list[DefectProfilePoint],
    *,
    safety_factor: float = 1.39,
    years_in_service: float = 15.0,
    steel_grade: str | None = None,
) -> B31GResult:
    """
    Level 2 effective area pipeline assessment.

    Uses the actual measured river-bottom profile of the defect instead of
    approximating with a single depth/length pair.

    The failure pressure is calculated using the effective area (A/A₀) ratio:

        Pf = (2*S_flow*t/D) * [(1 - A/A₀*(d_eff/t)) / (1 - A/A₀*(d_eff/t)*(1/M))]

    where:
        A    = total metal loss area from profile integration
        A₀   = d_max * L (rectangular envelope)
        d_eff = effective uniform depth from profile
        M    = Folias bulging factor (modified B31G)
    """
    if not profile or len(profile) < 2:
        return B31GResult(
            method=B31GMethod.EFFECTIVE_AREA,
            flow_stress_mpa=0.0,
            folias_factor=0.0,
            burst_pressure_mpa=0.0,
            safe_pressure_mpa=0.0,
            usage_factor=0.0,
            assessment=AssessmentResult.FAIL,
            remaining_life_years=0.0,
            d_t_ratio=0.0,
            defect_length_parameter=0.0,
            notes=["Invalid profile: at least 2 profile points required for effective area assessment."],
        )

    for name, val in [
        ("pipe_od_mm", pipe_od_mm),
        ("wall_thickness_mm", wall_thickness_mm),
        ("design_pressure_mpa", design_pressure_mpa),
    ]:
        if val is None or val <= 0:
            return B31GResult(
                method=B31GMethod.EFFECTIVE_AREA,
                flow_stress_mpa=0.0,
                folias_factor=0.0,
                burst_pressure_mpa=0.0,
                safe_pressure_mpa=0.0,
                usage_factor=0.0,
                assessment=AssessmentResult.FAIL,
                remaining_life_years=0.0,
                d_t_ratio=0.0,
                defect_length_parameter=0.0,
                notes=[f"Invalid input: {name}={val} — assessment cannot proceed."],
            )

    # Resolve SMYS
    if steel_grade:
        smys_mpa = resolve_smys(steel_grade)
    smys = max(clamp(smys_mpa, 100.0, 1200.0), 100.0)

    t = clamp(wall_thickness_mm, 1.0, 100.0)
    D = clamp(pipe_od_mm, 10.0, 3000.0)
    design_p = max(design_pressure_mpa, 0.01)

    # Flow stress (modified B31G method: SMYS + 69 MPa)
    flow_stress = clamp(smys + 68.95, 100.0, 1500.0)

    # Compute effective area from profile
    ea = compute_effective_area(profile, t)

    total_length = profile[-1].axial_position_mm - profile[0].axial_position_mm \
        if len(profile) >= 2 else 0.0
    L = max(total_length, 1.0)
    d_eff = ea.effective_depth_mm
    d_max = min(max(p.depth_mm for p in profile), t * 0.99)

    # Defect length parameter (use total profile length)
    z = _defect_length_parameter(L, D, t)

    # Folias factor (modified B31G)
    M = _folias_factor_modified(z)
    M = max(M, 1.0)

    # d/t ratio using effective depth
    d_t_eff = safe_divide(d_eff, t, 0.0)
    d_t_max = safe_divide(d_max, t, 0.0)

    notes = []

    # 80% rule check (against max depth)
    if d_t_max >= 0.80:
        notes.append("FAIL: Maximum defect depth exceeds 80% of wall thickness (80% rule) — immediate repair required.")
        return B31GResult(
            method=B31GMethod.EFFECTIVE_AREA,
            flow_stress_mpa=round(flow_stress, 1),
            folias_factor=round(M, 3),
            burst_pressure_mpa=0.0,
            safe_pressure_mpa=0.0,
            usage_factor=0.0,
            assessment=AssessmentResult.FAIL,
            remaining_life_years=0.0,
            d_t_ratio=round(d_t_max, 3),
            defect_length_parameter=round(z, 1),
            notes=notes,
        )

    # 10% screening rule (against effective depth)
    if d_t_eff <= 0.10:
        notes.append(f"Effective defect depth (d_eff/t={d_t_eff:.3f}) ≤10% — screening pass per B31G Section 3.2.")

    # Burst pressure using effective area formula
    # Pf = (2*S_flow*t/D) * [(1 - A/A₀) / (1 - (A/A₀)/M)]
    # Where A/A₀ = effective_area_fraction (the actual metal loss area fraction
    # from profile integration, directly replacing the geometric coefficients
    # 2/3 or 0.85 used in Level 1 methods)
    term_1 = (2.0 * flow_stress * t) / max(D, 1.0)
    area_fraction = ea.effective_area_fraction  # A/A₀ — the metal loss area fraction
    numerator = 1.0 - area_fraction
    denominator = 1.0 - area_fraction * (1.0 / max(M, 1.0))
    p_burst = term_1 * safe_divide(numerator, denominator, 0.0)
    p_burst = max(p_burst, 0.0)

    # Safe working pressure
    if safety_factor > 0:
        p_safe = p_burst / safety_factor
    else:
        p_safe = p_burst
    p_safe = max(p_safe, 0.0)

    # Assessment
    if p_safe >= design_p:
        assessment = AssessmentResult.PASS
        notes.append(f"PASS: Safe working pressure ({p_safe:.2f} MPa) ≥ MAOP ({design_p:.2f} MPa)")
    elif p_burst >= design_p:
        assessment = AssessmentResult.CONDITIONAL
        notes.append(f"CONDITIONAL: Burst pressure ({p_burst:.2f} MPa) ≥ MAOP ({design_p:.2f} MPa) but safe pressure ({p_safe:.2f} MPa) is below.")
    else:
        assessment = AssessmentResult.FAIL
        notes.append(f"FAIL: Burst pressure ({p_burst:.2f} MPa) < MAOP ({design_p:.2f} MPa) — immediate repair or replacement needed.")

    usage = safe_divide(design_p, p_burst, 0.0)

    # Remaining life estimation
    years = max(years_in_service, 1.0)
    corrosion_rate = safe_divide(d_max, years, 0.01)
    if corrosion_rate > 0:
        allowable_depth = t * 0.80
        remaining_depth = max(0.0, allowable_depth - d_max)
        remaining_life = safe_divide(remaining_depth, corrosion_rate, 0.0)
        remaining_life = clamp(remaining_life, 0.0, 50.0)
    else:
        remaining_life = 30.0

    notes.append(
        f"Effective area method: A/A₀={ea.effective_area_fraction:.4f}, "
        f"d_eff={d_eff:.3f}mm, d_max={d_max:.3f}mm, "
        f"critical sub-length={ea.critical_sub_length_mm:.1f}mm, "
        f"{ea.profile_point_count} profile points."
    )
    notes.append(
        f"Corrosion rate: {corrosion_rate:.4f} mm/yr. "
        f"Remaining life: {remaining_life:.1f} years."
    )
    notes.append(
        f"Method: EFFECTIVE_AREA (Level 2). Flow stress: {flow_stress:.0f} MPa, "
        f"Folias M={M:.3f}, d_eff/t={d_t_eff:.3f}, z={z:.1f}."
    )

    return B31GResult(
        method=B31GMethod.EFFECTIVE_AREA,
        flow_stress_mpa=round(flow_stress, 1),
        folias_factor=round(M, 3),
        burst_pressure_mpa=round(p_burst, 3),
        safe_pressure_mpa=round(p_safe, 3),
        usage_factor=round(usage, 3),
        assessment=assessment,
        remaining_life_years=round(remaining_life, 1),
        d_t_ratio=round(d_t_eff, 3),
        defect_length_parameter=round(z, 1),
        notes=notes,
    )


# ── Main assessment API ──────────────────────────────────────────────

def assess_pipeline(
    pipe_od_mm: float,
    wall_thickness_mm: float,
    smys_mpa: float,
    design_pressure_mpa: float,
    defect_depth_mm: float,
    defect_length_mm: float,
    *,
    method: B31GMethod | str = B31GMethod.MODIFIED,
    safety_factor: float = 1.39,  # 1/0.72 = 1.39 for Class 1 per 49 CFR 192
    years_in_service: float = 15.0,
    steel_grade: str | None = None,
) -> B31GResult:
    """
    ASME B31G pipeline remaining strength assessment.

    Args:
        pipe_od_mm: Outer diameter in mm.
        wall_thickness_mm: Nominal wall thickness in mm.
        smys_mpa: SMYS in MPa (or a grade string like "X52").
        design_pressure_mpa: MAOP or design pressure in MPa.
        defect_depth_mm: Maximum defect depth in mm.
        defect_length_mm: Axial defect length in mm.
        method: B31G assessment method.
        safety_factor: Factor for safe working pressure (default 1.39 for 0.72).
        years_in_service: Years since installation (for corrosion rate calc).
        steel_grade: Optional pipe specification for SMYS resolution.

    Returns:
        B31GResult with all assessment parameters.
    """
    # Validate inputs
    for name, val in [
        ("pipe_od_mm", pipe_od_mm),
        ("wall_thickness_mm", wall_thickness_mm),
        ("design_pressure_mpa", design_pressure_mpa),
        ("defect_depth_mm", defect_depth_mm),
        ("defect_length_mm", defect_length_mm),
    ]:
        if val is None or val <= 0:
            return B31GResult(
                method=B31GMethod(method) if isinstance(method, str) else method,
                flow_stress_mpa=0.0,
                folias_factor=0.0,
                burst_pressure_mpa=0.0,
                safe_pressure_mpa=0.0,
                usage_factor=0.0,
                assessment=AssessmentResult.FAIL,
                remaining_life_years=0.0,
                d_t_ratio=0.0,
                defect_length_parameter=0.0,
                notes=[f"Invalid input: {name}={val} — assessment cannot proceed."],
            )

    # Normalise method
    if isinstance(method, str):
        try:
            method = B31GMethod(method.lower())
        except ValueError:
            method = B31GMethod.MODIFIED

    # Resolve SMYS
    if steel_grade:
        smys_mpa = resolve_smys(steel_grade)
    smys = max(clamp(smys_mpa, 100.0, 1200.0), 100.0)

    t = clamp(wall_thickness_mm, 1.0, 100.0)
    D = clamp(pipe_od_mm, 10.0, 3000.0)
    d = clamp(defect_depth_mm, 0.0, t * 0.99)
    L = max(defect_length_mm, 1.0)
    design_p = max(design_pressure_mpa, 0.01)

    # Flow stress per method
    if method == B31GMethod.ORIGINAL:
        flow_stress = 1.1 * smys
    else:
        flow_stress = smys + 68.95  # SMYS + 10,000 psi in MPa (69.0 MPa)

    flow_stress = clamp(flow_stress, 100.0, 1500.0)

    # Defect length parameter (z)
    z = _defect_length_parameter(L, D, t)

    # Folias factor
    if method == B31GMethod.ORIGINAL:
        M = _folias_factor_original(z)
    else:
        M = _folias_factor_modified(z)
    M = max(M, 1.0)

    # d/t ratio
    d_t = safe_divide(d, t, 0.0)

    # 80% rule
    notes = []
    if d_t >= 0.80:
        notes.append("FAIL: Defect depth exceeds 80% of wall thickness (80% rule) — immediate repair required.")
        return B31GResult(
            method=method,
            flow_stress_mpa=round(flow_stress, 1),
            folias_factor=round(M, 3),
            burst_pressure_mpa=0.0,
            safe_pressure_mpa=0.0,
            usage_factor=0.0,
            assessment=AssessmentResult.FAIL,
            remaining_life_years=0.0,
            d_t_ratio=round(d_t, 3),
            defect_length_parameter=round(z, 1),
            notes=notes,
        )

    # 10% screening rule
    if d_t <= 0.10:
        notes.append("Defect depth ≤10% of wall thickness — screening pass per B31G Section 3.2.")

    # Burst pressure
    if method == B31GMethod.ORIGINAL:
        p_burst = _failure_pressure_original(flow_stress, t, D, d, M, z=z)
    else:
        p_burst = _failure_pressure_modified(flow_stress, t, D, d, M)
    p_burst = max(p_burst, 0.0)

    # Safe working pressure
    if safety_factor > 0:
        p_safe = p_burst / safety_factor
    else:
        p_safe = p_burst
    p_safe = max(p_safe, 0.0)

    # Assessment
    if p_safe >= design_p:
        assessment = AssessmentResult.PASS
        notes.append(f"PASS: Safe working pressure ({p_safe:.2f} MPa) ≥ MAOP ({design_p:.2f} MPa)")
    elif p_burst >= design_p:
        assessment = AssessmentResult.CONDITIONAL
        notes.append(f"CONDITIONAL: Burst pressure ({p_burst:.2f} MPa) ≥ MAOP ({design_p:.2f} MPa) but safe pressure ({p_safe:.2f} MPa) is below — reduce operating pressure or repair.")
    else:
        assessment = AssessmentResult.FAIL
        notes.append(f"FAIL: Burst pressure ({p_burst:.2f} MPa) < MAOP ({design_p:.2f} MPa) — immediate repair or replacement needed.")

    # Usage factor
    usage = safe_divide(design_p, p_burst, 0.0)

    # Remaining life estimation (time until d/t reaches 0.80)
    years = max(years_in_service, 1.0)
    corrosion_rate = safe_divide(d, years, 0.01)
    if corrosion_rate > 0:
        allowable_depth = t * 0.80
        remaining_depth = max(0.0, allowable_depth - d)
        remaining_life = safe_divide(remaining_depth, corrosion_rate, 0.0)
        remaining_life = clamp(remaining_life, 0.0, 50.0)
    else:
        remaining_life = 30.0

    notes.append(
        f"Corrosion rate estimate: {corrosion_rate:.4f} mm/yr over {years:.0f} years. "
        f"Remaining life: {remaining_life:.1f} years."
    )
    notes.append(
        f"Method: {method.value.upper()}. Flow stress: {flow_stress:.0f} MPa, "
        f"Folias M={M:.3f}, d/t={d_t:.3f}, z={z:.1f}."
    )

    return B31GResult(
        method=method,
        flow_stress_mpa=round(flow_stress, 1),
        folias_factor=round(M, 3),
        burst_pressure_mpa=round(p_burst, 3),
        safe_pressure_mpa=round(p_safe, 3),
        usage_factor=round(usage, 3),
        assessment=assessment,
        remaining_life_years=round(remaining_life, 1),
        d_t_ratio=round(d_t, 3),
        defect_length_parameter=round(z, 1),
        notes=notes,
    )
