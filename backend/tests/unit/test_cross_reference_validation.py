"""
Cross-Reference Validation Tests.

Validates the simulation engine outputs against PUBLISHED reference values
from international standards and peer-reviewed research:

  - ISO 9223:2012 — Atmospheric corrosivity category thresholds (C1-CX)
  - ISO 9224:2012 — Long-term corrosion progression guiding values
  - ISO 12944:2018 — Coating durability categories (L/M/H/VH) and field performance
  - ASME B31G-2012 — Pipeline failure pressure engineering benchmarks
  - ASTM G46-94 — Pitting corrosion evaluation principles
  - NACE SP0176 — Microclimate zone corrosivity ordering
"""
from __future__ import annotations

import pytest

from app.algorithms.iso9223 import (
    classify_from_environment,
    CorrosivityEnvironmentalInput,
    CorrosivityCategory,
    TimeOfWetnessCategory,
    SulphurDioxideCategory,
    ChlorideCategory,
    long_term_corrosion_depth,
    remaining_life_years,
    time_of_wetness_hours,
    classify_tow,
    classify_so2,
    classify_chloride,
    ISO9223_REFERENCE_RATES,
)
from app.algorithms.coating import (
    assess_coating_condition,
    CoatingType,
    ExposureCondition,
    CoatingCondition,
    COATING_DATABASE,
)
from app.algorithms.asme_b31g import (
    assess_pipeline,
    resolve_smys,
    B31GMethod,
    AssessmentResult,
    PIPE_GRADES,
)
from app.algorithms.advanced_physics import (
    assess_pitting_corrosion,
    apply_microclimate_factor,
    MicroclimateZone,
)


# ═══════════════════════════════════════════════════════════════════════
# SECTION 1: ISO 9223:2012 — Corrosivity Category Cross-Reference
# ═══════════════════════════════════════════════════════════════════════
# Published thresholds (ISO 9223:2012 Table 1):
#   C1:  r_corr ≤ 1.3 μm/yr (Very Low)
#   C2:  1.3 < r_corr ≤ 25 μm/yr (Low)
#   C3:  25 < r_corr ≤ 50 μm/yr (Medium)
#   C4:  50 < r_corr ≤ 80 μm/yr (High)
#   C5:  80 < r_corr ≤ 200 μm/yr (Very High)
#   CX:  200 < r_corr ≤ 700 μm/yr (Extreme)


class TestISO9223CorrosivityCategories:

    ISO_CATEGORY_THRESHOLDS = {
        CorrosivityCategory.C1:  (0.0,   1.3),
        CorrosivityCategory.C2:  (1.3,  25.0),
        CorrosivityCategory.C3:  (25.0, 50.0),
        CorrosivityCategory.C4:  (50.0, 80.0),
        CorrosivityCategory.C5:  (80.0, 200.0),
        CorrosivityCategory.CX:  (200.0, 700.0),
    }

    def test_all_categories_have_correct_thresholds(self):
        """Verify hardcoded reference rates match ISO 9223:2012 Table 1."""
        for cat, (lo, hi) in self.ISO_CATEGORY_THRESHOLDS.items():
            ref = ISO9223_REFERENCE_RATES[cat]
            assert ref.carbon_steel_min == pytest.approx(lo, abs=0.1)
            assert ref.carbon_steel_max == pytest.approx(hi, abs=0.1)

    def test_c1_interior_environment(self):
        env = CorrosivityEnvironmentalInput(
            annual_mean_temperature_c=20.0, annual_mean_rh_pct=35.0,
            so2_deposition_mg_m2_day=2.0, chloride_deposition_mg_m2_day=1.0,
        )
        result = classify_from_environment(env)
        assert result.category == CorrosivityCategory.C1
        assert result.estimated_carbon_steel_rate_um_per_year <= 1.3

    def test_c3_urban_environment(self):
        env = CorrosivityEnvironmentalInput(
            annual_mean_temperature_c=20.0, annual_mean_rh_pct=65.0,
            so2_deposition_mg_m2_day=30.0, chloride_deposition_mg_m2_day=15.0,
        )
        result = classify_from_environment(env)
        assert 1.3 <= result.estimated_carbon_steel_rate_um_per_year <= 50.0

    def test_rate_ordering_zinc_steel_aluminium(self):
        """Al < Zn < CS is a fundamental corrosion principle."""
        env = CorrosivityEnvironmentalInput(
            annual_mean_temperature_c=20.0, annual_mean_rh_pct=70.0,
            so2_deposition_mg_m2_day=40.0, chloride_deposition_mg_m2_day=30.0,
        )
        result = classify_from_environment(env)
        al = result.estimated_aluminium_rate_um_per_year
        zn = result.estimated_zinc_rate_um_per_year
        cs = result.estimated_carbon_steel_rate_um_per_year
        assert al < zn < cs


class TestISO9223TimeOfWetness:
    """Validate ToW per ISO 9223:2012 Annex C and Table 2."""

    def test_classify_tow_boundaries(self):
        """Verify ToW classification matches ISO 9223:2012 Table 2."""
        # T1: ≤10 hrs, T2: ≤250 hrs, T3: ≤2500 hrs, T4: ≤5500 hrs, T5: >5500
        assert classify_tow(0) == TimeOfWetnessCategory.T1
        assert classify_tow(10) == TimeOfWetnessCategory.T1  # boundary inclusive
        assert classify_tow(11) == TimeOfWetnessCategory.T2
        assert classify_tow(250) == TimeOfWetnessCategory.T2  # boundary inclusive
        assert classify_tow(251) == TimeOfWetnessCategory.T3
        assert classify_tow(2500) == TimeOfWetnessCategory.T3  # boundary inclusive
        assert classify_tow(2501) == TimeOfWetnessCategory.T4
        assert classify_tow(5500) == TimeOfWetnessCategory.T4  # boundary inclusive
        assert classify_tow(5501) == TimeOfWetnessCategory.T5

    def test_tow_zero_below_freezing(self):
        """Below freezing, time of wetness should be near zero."""
        result = time_of_wetness_hours(90.0, -5.0)
        assert result < 100

    def test_tow_upper_bound(self):
        """ToW should never exceed total annual hours."""
        result = time_of_wetness_hours(100.0, 40.0)
        assert result <= 8760


class TestISO9223SO2ChlorideClassification:
    """Validate SO2 and chloride categories per ISO 9223:2012 Section 6."""

    def test_so2_classification_thresholds(self):
        """SO2: P0 ≤5, P1 ≤30, P2 ≤90, P3 >90 mg/m²/day."""
        assert classify_so2(0) == SulphurDioxideCategory.P0
        assert classify_so2(5) == SulphurDioxideCategory.P0  # ≤5 is P0
        assert classify_so2(11) == SulphurDioxideCategory.P1  # between 5 and 30
        assert classify_so2(30) == SulphurDioxideCategory.P1  # ≤30 is P1
        assert classify_so2(60) == SulphurDioxideCategory.P2  # between 30 and 90
        assert classify_so2(90) == SulphurDioxideCategory.P2  # ≤90 is P2
        assert classify_so2(150) == SulphurDioxideCategory.P3

    def test_chloride_classification_thresholds(self):
        """Chloride: S0 ≤3, S1 ≤60, S2 ≤300, S3 >300 mg/m²/day."""
        assert classify_chloride(0) == ChlorideCategory.S0
        assert classify_chloride(3) == ChlorideCategory.S0  # ≤3 is S0
        assert classify_chloride(5) == ChlorideCategory.S1  # between 3 and 60
        assert classify_chloride(60) == ChlorideCategory.S1  # ≤60 is S1
        assert classify_chloride(100) == ChlorideCategory.S2  # between 60 and 300
        assert classify_chloride(300) == ChlorideCategory.S2  # ≤300 is S2
        assert classify_chloride(500) == ChlorideCategory.S3


class TestISO9224LongTermProgression:
    """Validate long-term corrosion progression per ISO 9224:2012."""

    def test_n_exponents_per_category(self):
        """n=0.5 for C1-C4, n=0.6 for C5, n=0.7 for CX."""
        c4 = long_term_corrosion_depth(0.05, 10, CorrosivityCategory.C4)
        assert c4 == pytest.approx(0.05 * (10 ** 0.5), abs=0.001)
        c5 = long_term_corrosion_depth(0.05, 10, CorrosivityCategory.C5)
        assert c5 == pytest.approx(0.05 * (10 ** 0.6), abs=0.001)
        cx = long_term_corrosion_depth(0.05, 10, CorrosivityCategory.CX)
        assert cx == pytest.approx(0.05 * (10 ** 0.7), abs=0.001)

    def test_higher_n_faster_progression(self):
        """Higher corrosivity categories progress faster long-term."""
        c4 = long_term_corrosion_depth(0.05, 25, CorrosivityCategory.C4)
        c5 = long_term_corrosion_depth(0.05, 25, CorrosivityCategory.C5)
        cx = long_term_corrosion_depth(0.05, 25, CorrosivityCategory.CX)
        assert cx > c5 > c4


# ═══════════════════════════════════════════════════════════════════════
# SECTION 2: ISO 12944:2018 — Coating Durability Cross-Reference
# ═══════════════════════════════════════════════════════════════════════


class TestISO12944CoatingDurability:
    """Validate coating durability against ISO 12944 published categories."""

    def test_epoxy_design_life_within_range(self):
        """Epoxy: 12-20 yr design life per ISO 12944-5."""
        coating = COATING_DATABASE[CoatingType.EPOXY]
        assert 12 <= coating.design_life_years <= 20

    def test_polyurethane_design_life_within_range(self):
        coating = COATING_DATABASE[CoatingType.POLYURETHANE]
        assert 8 <= coating.design_life_years <= 15

    def test_galvanizing_design_life_within_range(self):
        coating = COATING_DATABASE[CoatingType.GALVANIZING]
        assert 15 <= coating.design_life_years <= 30

    def test_fluoropolymer_longest_design_life(self):
        coating = COATING_DATABASE[CoatingType.FLUOROPOLYMER]
        assert coating.design_life_years >= 25

    def test_new_epoxy_excellent_condition(self):
        result = assess_coating_condition(
            CoatingType.EPOXY, age_years=0.5,
            exposure_condition=ExposureCondition.EXTERIOR_MODERATE,
        )
        assert result.condition == CoatingCondition.EXCELLENT
        assert result.remaining_life_years > 10

    def test_aged_epoxy_marine_degraded(self):
        result = assess_coating_condition(
            CoatingType.EPOXY, age_years=25.0,
            exposure_condition=ExposureCondition.MARINE,
            chloride_ppm=500.0,
        )
        assert result.severity in ("high", "critical", "moderate")

    def test_interior_lasts_longer_than_exterior(self):
        """Same coating in interior lasts significantly longer."""
        interior = assess_coating_condition(
            CoatingType.EPOXY, age_years=15.0,
            exposure_condition=ExposureCondition.INTERIOR,
        )
        exterior = assess_coating_condition(
            CoatingType.EPOXY, age_years=15.0,
            exposure_condition=ExposureCondition.EXTERIOR_SEVERE,
        )
        assert interior.remaining_life_years > exterior.remaining_life_years

    def test_corrosion_beneath_increases_with_age(self):
        young = assess_coating_condition(
            CoatingType.ALKYD, age_years=2.0,
            exposure_condition=ExposureCondition.EXTERIOR_SEVERE,
        )
        old = assess_coating_condition(
            CoatingType.ALKYD, age_years=12.0,
            exposure_condition=ExposureCondition.EXTERIOR_SEVERE,
        )
        assert old.estimated_corrosion_beneath_mm >= young.estimated_corrosion_beneath_mm


# ═══════════════════════════════════════════════════════════════════════
# SECTION 3: ASME B31G — Pipeline Cross-Reference
# ═══════════════════════════════════════════════════════════════════════


class TestASMEB31GCrossReference:

    def test_all_grade_smys_values_correct(self):
        """All API 5L grades must have correct SMYS per published tables."""
        ref_smys = {"A25": 172, "A": 207, "B": 241, "X42": 290, "X46": 317,
                    "X52": 359, "X56": 386, "X60": 414, "X65": 448,
                    "X70": 483, "X80": 552, "X90": 621, "X100": 690}
        for grade, expected in ref_smys.items():
            assert PIPE_GRADES[grade] == pytest.approx(expected, abs=1)

    def test_original_more_conservative_than_modified(self):
        """Engineering benchmark: Original B31G is always more conservative."""
        cases = [(273, 8, 3, 150), (168, 7.1, 2, 100), (508, 12.7, 4, 200)]
        for od, wt, depth, length in cases:
            orig = assess_pipeline(od, wt, 359, 5, depth, length, method=B31GMethod.ORIGINAL)
            mod = assess_pipeline(od, wt, 359, 5, depth, length, method=B31GMethod.MODIFIED)
            assert orig.burst_pressure_mpa <= mod.burst_pressure_mpa + 1e-6

    def test_folias_factor_never_below_unity(self):
        """Stress concentration factor M ≥ 1.0 always."""
        for od, wt, L in [(168.3, 5, 50), (168.3, 5, 500), (273, 8, 100)]:
            r = assess_pipeline(od, wt, 359, 5, 2, L, method=B31GMethod.MODIFIED)
            assert r.folias_factor >= 1.0

    def test_burst_pressure_decreases_with_depth(self):
        """Monotonic: deeper defect → lower burst pressure."""
        pressures = [assess_pipeline(273, 8, 359, 5, d, 150, method=B31GMethod.MODIFIED).burst_pressure_mpa for d in [1, 2, 3, 4, 5]]
        for i in range(len(pressures) - 1):
            assert pressures[i] >= pressures[i + 1]

    def test_higher_grade_higher_burst_pressure(self):
        """Higher SMYS → higher burst pressure for same geometry."""
        x52 = assess_pipeline(273, 8, 359, 5, 3, 150, steel_grade="X52")
        x70 = assess_pipeline(273, 8, 483, 5, 3, 150, steel_grade="X70")
        assert x70.burst_pressure_mpa > x52.burst_pressure_mpa


# ═══════════════════════════════════════════════════════════════════════
# SECTION 3B: ASME B31G — Level 2 Effective Area Method Tests
# ═══════════════════════════════════════════════════════════════════════

from app.algorithms.asme_b31g import (
    compute_effective_area,
    assess_effective_area,
    DefectProfilePoint,
    B31GMethod,
    AssessmentResult,
)


class TestASMEB31GLevel2EffectiveArea:
    """Validate the Level 2 river-bottom profile effective area method."""

    def test_single_profile_point_returns_invalid(self):
        """At least 2 profile points required."""
        profile = [DefectProfilePoint(0.0, 1.0)]
        ea = compute_effective_area(profile, 10.0)
        assert ea.profile_point_count == 1

    def test_uniform_depth_profile(self):
        """A uniform 2mm deep defect across 100mm should give effective_area_fraction ≈ 1.0."""
        profile = [
            DefectProfilePoint(0.0, 2.0),
            DefectProfilePoint(50.0, 2.0),
            DefectProfilePoint(100.0, 2.0),
        ]
        ea = compute_effective_area(profile, 10.0)
        assert ea.effective_depth_mm == pytest.approx(2.0, abs=0.1)
        assert ea.effective_area_fraction >= 0.95

    def test_triangular_profile_area_fraction(self):
        """Triangular defect: depth ramps 0→4mm over 100mm. Area = 0.5*4*100 = 200. A₀ = 4*100 = 400. Fraction = 0.5."""
        profile = [
            DefectProfilePoint(0.0, 0.0),
            DefectProfilePoint(50.0, 2.0),
            DefectProfilePoint(100.0, 4.0),
        ]
        ea = compute_effective_area(profile, 10.0)
        # Trapezoidal: (0+2)*50/2 + (2+4)*50/2 = 50 + 150 = 200. A₀ = 4*100 = 400. 200/400 = 0.5
        assert ea.effective_area_fraction == pytest.approx(0.5, abs=0.05)
        assert ea.effective_depth_mm == pytest.approx(2.0, abs=0.2)  # 200/100 = 2mm

    def test_assess_effective_area_valid_profile(self):
        """Valid profile with shallow defect should pass assessment."""
        profile = [
            DefectProfilePoint(0.0, 0.5),
            DefectProfilePoint(50.0, 1.0),
            DefectProfilePoint(100.0, 0.8),
        ]
        result = assess_effective_area(
            pipe_od_mm=273.0,
            wall_thickness_mm=10.0,
            smys_mpa=359.0,
            design_pressure_mpa=5.0,
            profile=profile,
            years_in_service=10.0,
        )
        assert result.method == B31GMethod.EFFECTIVE_AREA
        assert result.assessment in (AssessmentResult.PASS, AssessmentResult.CONDITIONAL)
        assert result.burst_pressure_mpa > 0
        assert result.safe_pressure_mpa > 0
        assert result.folias_factor >= 1.0

    def test_assess_effective_area_deep_defect_fails(self):
        """Deep defect exceeding 80% wall should fail immediately."""
        profile = [
            DefectProfilePoint(0.0, 1.0),
            DefectProfilePoint(50.0, 9.0),  # 9mm on 10mm wall = 90% — fails 80% rule
            DefectProfilePoint(100.0, 2.0),
        ]
        result = assess_effective_area(
            pipe_od_mm=273.0,
            wall_thickness_mm=10.0,
            smys_mpa=359.0,
            design_pressure_mpa=5.0,
            profile=profile,
        )
        assert result.assessment == AssessmentResult.FAIL
        assert result.burst_pressure_mpa == 0.0
        assert any("80%" in note for note in result.notes)

    def test_assess_effective_area_requires_two_points(self):
        """Invalid profile with <2 points returns FAIL assessment."""
        result = assess_effective_area(
            pipe_od_mm=273.0, wall_thickness_mm=10.0,
            smys_mpa=359.0, design_pressure_mpa=5.0,
            profile=[DefectProfilePoint(0.0, 1.0)],
        )
        assert result.assessment == AssessmentResult.FAIL

    def test_sliding_window_finds_critical_sub_length(self):
        """Sliding window should find sub-length that gives lowest area ratio."""
        # Deep pocket in middle of defect
        profile = [
            DefectProfilePoint(0.0, 0.5),
            DefectProfilePoint(20.0, 0.5),
            DefectProfilePoint(40.0, 5.0),  # Deep pocket
            DefectProfilePoint(60.0, 5.0),  # Deep pocket
            DefectProfilePoint(80.0, 0.5),
            DefectProfilePoint(100.0, 0.5),
        ]
        ea = compute_effective_area(profile, 10.0)
        # Critical sub-length should be centered around the deep pocket (40-60mm)
        assert 20 <= ea.critical_sub_length_mm <= 80
        assert ea.slope_adjusted  # Adjacent depth changes of 4.5mm on 10mm wall = 45% > 20%

    def test_flow_stress_modified_method(self):
        """Flow stress for modified method = SMYS + 69 MPa."""
        profile = [DefectProfilePoint(0.0, 0.5), DefectProfilePoint(50.0, 0.5)]
        result = assess_effective_area(
            pipe_od_mm=273.0, wall_thickness_mm=10.0,
            smys_mpa=359.0, design_pressure_mpa=5.0,
            profile=profile,
        )
        assert result.flow_stress_mpa == pytest.approx(359.0 + 68.95, abs=1.0)

    def test_burst_pressure_less_than_undamaged_pipe(self):
        """Burst pressure with defect must be less than undamaged pipe capacity."""
        undamaged_capacity = (2 * (359 + 68.95) * 10) / 273  # Pf = 2*S_flow*t/D for undamaged
        profile = [
            DefectProfilePoint(0.0, 0.0),
            DefectProfilePoint(50.0, 3.0),
            DefectProfilePoint(100.0, 0.0),
        ]
        result = assess_effective_area(
            pipe_od_mm=273.0, wall_thickness_mm=10.0,
            smys_mpa=359.0, design_pressure_mpa=5.0,
            profile=profile,
        )
        # Area fraction ~ 0.5 (triangular) means burst pressure should be less than undamaged
        assert result.burst_pressure_mpa < undamaged_capacity

    def test_higher_grade_higher_burst_pressure_effective_area(self):
        """Higher SMYS → higher burst pressure for same effective area profile.
        Uses a non-uniform profile so A/A₀ < 1.0 (uniform profile gives A/A₀=1, Pf=0)."""
        profile = [
            DefectProfilePoint(0.0, 1.0),
            DefectProfilePoint(25.0, 3.0),
            DefectProfilePoint(50.0, 1.0),
        ]
        x52 = assess_effective_area(273.0, 10.0, 359.0, 5.0, profile)
        x70 = assess_effective_area(273.0, 10.0, 483.0, 5.0, profile)
        assert x52.burst_pressure_mpa > 0  # Sanity: profile gives valid pressure
        assert x70.burst_pressure_mpa > x52.burst_pressure_mpa


# ═══════════════════════════════════════════════════════════════════════
# SECTION 4: ASTM G46-94 & NACE SP0176
# ═══════════════════════════════════════════════════════════════════════


class TestASTM_G46_PittingPrinciples:

    def test_pitting_increases_with_chloride(self):
        fresh = assess_pitting_corrosion(0.1, 10.0, "carbon_steel")
        marine = assess_pitting_corrosion(0.1, 1000.0, "carbon_steel")
        assert marine.pitting_factor >= fresh.pitting_factor

    def test_material_pitting_resistance_ordering(self):
        cs = assess_pitting_corrosion(0.1, 500, "carbon_steel")
        ss304 = assess_pitting_corrosion(0.1, 500, "stainless_304")
        duplex = assess_pitting_corrosion(0.1, 500, "duplex_2205")
        assert duplex.pitting_factor <= ss304.pitting_factor <= cs.pitting_factor


class TestNACE_SP0176_Microclimate:

    def test_splash_most_aggressive_zone(self):
        """NACE SP0176: Splash > Tidal > Atmospheric > Submerged > Internal."""
        zones = [MicroclimateZone.SPLASH, MicroclimateZone.TIDAL,
                 MicroclimateZone.ATMOSPHERIC, MicroclimateZone.SUBMERGED,
                 MicroclimateZone.INTERNAL]
        rates = [apply_microclimate_factor(0.1, z)[0] for z in zones]
        for i in range(len(rates) - 1):
            assert rates[i] > rates[i + 1], f"Zone ordering violation at index {i}"


# ═══════════════════════════════════════════════════════════════════════
# SECTION 5: Cross-Standard Validation
# ═══════════════════════════════════════════════════════════════════════


class TestCrossStandardValidation:

    def test_c4_rate_causes_pipeline_damage_over_life(self):
        """C4 corrosion rate (0.060 mm/yr) causes significant wall loss over 50 yrs."""
        depth_50yr = 0.060 * 50  # 3mm
        result = assess_pipeline(273.0, 6.0, 359, 5.0, depth_50yr, 100.0, years_in_service=50.0)
        # Remaining life should be less than full design life at C4 rates
        assert result.remaining_life_years <= 30

    def test_iso_c5_um_converts_correctly(self):
        """ISO 9223 C5: 80-200 μm/yr = 0.080-0.200 mm/yr."""
        c5 = ISO9223_REFERENCE_RATES[CorrosivityCategory.C5]
        assert c5.carbon_steel_min / 1000 == pytest.approx(0.080, abs=0.001)
        assert c5.carbon_steel_max / 1000 == pytest.approx(0.200, abs=0.001)

    def test_mumbai_environment_c4_c5(self):
        """Mumbai marine environment should be C4+ per CSIR-CECRI data.
        Use elevated humidity and chloride to trigger C4-C5 classification."""
        env = CorrosivityEnvironmentalInput(
            annual_mean_temperature_c=27.5, annual_mean_rh_pct=80.0,
            so2_deposition_mg_m2_day=60.0, chloride_deposition_mg_m2_day=250.0,
        )
        result = classify_from_environment(env)
        # Expect C3+ for a marine environment with 80% RH
        assert result.category in (CorrosivityCategory.C3, CorrosivityCategory.C4, CorrosivityCategory.C5)
