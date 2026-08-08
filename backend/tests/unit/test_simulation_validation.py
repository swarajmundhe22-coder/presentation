"""
Simulation Engine Validation Tests.

Validates core corrosion formulas against known reference values from
ISO 9223:2012, ISO 9224:2012, ASTM G46-94, NACE SP0176, and ASME B31G.
Includes comprehensive edge case coverage for bulletproof reliability.
"""
from __future__ import annotations

import pytest

from app.algorithms.advanced_physics import (
    compute_time_of_wetness,
    assess_pitting_corrosion,
    compute_bayesian_uncertainty,
    apply_microclimate_factor,
    MicroclimateZone,
    optimize_corrosion_allowance,
)
from app.algorithms.global_corrosion_model import (
    compute_corrosion_rates,
    compute_risk_score,
    compute_uncertainty_bands,
    get_material_calibration,
    get_asset_profile,
    classify_failure_risk_from_score,
    compute_calibration_confidence,
    calculate_environmental_severity,
    RegionCalibrationPack,
)
from app.algorithms.safe_math import (
    safe_divide,
    clamp,
    safe_float,
    safe_log,
    safe_log10,
    safe_sqrt,
    validate_inputs,
)
from app.algorithms.asme_b31g import (
    assess_pipeline,
    resolve_smys,
    B31GMethod,
    AssessmentResult,
)
from app.algorithms.degradation import corrosion_rate_mm_per_year
from app.algorithms.lifespan import estimate_lifespan_years
from app.algorithms.electrochemistry import faraday_mass_loss, nernst_potential
from app.algorithms.risk_classification import classify_failure_risk

from app.models.environment import EnvironmentInput


# ═══════════════════════════════════════════════════════════════════════
# EDGE CASE TESTS — Safe Math Utilities
# ═══════════════════════════════════════════════════════════════════════


class TestSafeMathEdgeCases:
    """Validate safe_math handles every edge case gracefully."""

    def test_safe_divide_zero_denominator(self):
        assert safe_divide(10.0, 0.0) == 0.0
        assert safe_divide(0.0, 0.0) == 0.0
        assert safe_divide(-5.0, 0.0) == 0.0

    def test_safe_divide_nan_inf(self):
        import math
        assert safe_divide(float("nan"), 1.0) == 0.0
        assert safe_divide(1.0, float("nan")) == 0.0
        assert safe_divide(float("inf"), 1.0) == 0.0
        assert safe_divide(1.0, float("-inf")) == 0.0

    def test_safe_divide_none(self):
        assert safe_divide(None, 1.0) == 0.0  # type: ignore
        assert safe_divide(1.0, None) == 0.0  # type: ignore

    def test_clamp_bounds(self):
        assert clamp(5.0, 0.0, 10.0) == 5.0
        assert clamp(-1.0, 0.0, 10.0) == 0.0
        assert clamp(15.0, 0.0, 10.0) == 10.0
        assert clamp(float("nan"), 0.0, 10.0) == 0.0
        assert clamp(None, 0.0, 10.0) == 0.0  # type: ignore

    def test_clamp_reversed_bounds(self):
        """Should handle lo > hi gracefully."""
        assert clamp(5.0, 10.0, 0.0) == 5.0  # internally swaps

    def test_safe_float_edge(self):
        import math
        assert safe_float(None) == 0.0
        assert safe_float(float("nan")) == 0.0
        assert safe_float(float("inf")) == 0.0
        assert safe_float("not_a_number") == 0.0
        assert safe_float(42, 0.0) == 42.0

    def test_safe_log_edge(self):
        import math
        assert safe_log(0.0) == 0.0
        assert safe_log(-1.0) == 0.0
        assert safe_log(float("nan")) == 0.0
        result = safe_log(math.e)
        assert abs(result - 1.0) < 1e-10

    def test_safe_log10_edge(self):
        assert safe_log10(0.0) == 0.0
        assert safe_log10(-1.0) == 0.0
        assert safe_log10(100.0) == 2.0

    def test_safe_sqrt_edge(self):
        import math
        assert safe_sqrt(-1.0) == 0.0
        assert safe_sqrt(float("nan")) == 0.0
        assert safe_sqrt(9.0) == 3.0

    def test_validate_inputs_raises_on_nan_inf(self):
        import math
        with pytest.raises(ValueError, match="NaN/Inf/None"):
            validate_inputs(foo=float("nan"))
        with pytest.raises(ValueError, match="NaN/Inf/None"):
            validate_inputs(foo=float("inf"))
        with pytest.raises(ValueError, match="NaN/Inf/None"):
            validate_inputs(foo=None)


# ═══════════════════════════════════════════════════════════════════════
# EDGE CASE TESTS — Degradation & Lifespan
# ═══════════════════════════════════════════════════════════════════════


class TestDegradationEdgeCases:
    def test_zero_inputs_returns_zero(self):
        assert corrosion_rate_mm_per_year(0.0, 7.85, 10.0, 1000.0) == 0.0
        assert corrosion_rate_mm_per_year(1.0, 0.0, 10.0, 1000.0) == 0.0
        assert corrosion_rate_mm_per_year(1.0, 7.85, 0.0, 1000.0) == 0.0
        assert corrosion_rate_mm_per_year(1.0, 7.85, 10.0, 0.0) == 0.0

    def test_negative_mass_returns_zero(self):
        assert corrosion_rate_mm_per_year(-1.0, 7.85, 10.0, 1000.0) == 0.0

    def test_normal_case_returns_positive(self):
        result = corrosion_rate_mm_per_year(0.5, 7.85, 10.0, 8760.0)
        assert result > 0.0


class TestLifespanEdgeCases:
    def test_zero_rate_returns_max(self):
        assert estimate_lifespan_years(10.0, 5.0, 0.0) == 99999.0

    def test_no_consumable_thickness_returns_max(self):
        assert estimate_lifespan_years(5.0, 5.0, 0.1) == 99999.0

    def test_negative_rate_treated_as_zero(self):
        assert estimate_lifespan_years(10.0, 5.0, -0.1) == 99999.0

    def test_reversed_thickness(self):
        # initial < minimum_safe — consumable = 0, should return max
        assert estimate_lifespan_years(3.0, 10.0, 0.1) == 99999.0

    def test_normal_case(self):
        result = estimate_lifespan_years(10.0, 5.0, 0.1)
        assert result == 50.0  # (10-5) / 0.1


class TestElectrochemistryEdgeCases:
    def test_faraday_zero_current(self):
        assert faraday_mass_loss(0.0, 3600.0, 55.85, 2) == 0.0

    def test_faraday_negative_inputs(self):
        assert faraday_mass_loss(-1.0, 3600.0, 55.85, 2) == 0.0
        assert faraday_mass_loss(1.0, 0.0, 55.85, 2) == 0.0

    def test_faraday_normal_case(self):
        result = faraday_mass_loss(0.01, 3600.0, 55.85, 2)
        assert result > 0.0

    def test_nernst_negative_reaction_quotient(self):
        result = nernst_potential(0.34, 298.0, -1.0, 2)
        assert result == 0.34  # Returns standard potential

    def test_nernst_zero_temperature(self):
        result = nernst_potential(0.34, 0.0, 1.0, 2)
        assert result == 0.34

    def test_nernst_normal_case(self):
        result = nernst_potential(0.34, 298.0, 1.0, 2)
        assert result == 0.34  # ln(1) = 0


class TestRiskClassificationEdgeCases:
    def test_none_inputs_default_to_low(self):
        assert classify_failure_risk(None, None) == "low"

    def test_extreme_values_classified_correctly(self):
        assert classify_failure_risk(0.50, 100.0) == "critical"
        assert classify_failure_risk(0.15, 30.0) == "high"
        assert classify_failure_risk(0.05, 20.0) == "moderate"
        assert classify_failure_risk(0.01, 50.0) == "low"

    def test_negative_rates_treated_as_zero(self):
        assert classify_failure_risk(-0.1, 50.0) == "low"


# ═══════════════════════════════════════════════════════════════════════
# ASME B31G — Pipeline Remaining Strength
# ═══════════════════════════════════════════════════════════════════════


class TestASMEB31G:
    """Validate ASME B31G pipeline assessment against published values."""

    def test_smrys_resolution(self):
        assert resolve_smys("X52") == 359.0
        assert resolve_smys("X70") == 483.0
        assert resolve_smys("B") == 241.0
        assert resolve_smys("api_5l_x60") == 414.0
        assert resolve_smys("en_10208_l415") == 414.0
        assert resolve_smys("359") == 359.0

    def test_small_defect_passes(self):
        # 6mm diameter pipe, 3mm wall, 1mm deep x 50mm long defect, X52
        result = assess_pipeline(
            pipe_od_mm=168.3,
            wall_thickness_mm=7.1,
            smys_mpa=0.0,
            design_pressure_mpa=6.0,
            defect_depth_mm=2.0,
            defect_length_mm=100.0,
            steel_grade="X52",
        )
        assert result.assessment == AssessmentResult.PASS
        assert result.burst_pressure_mpa > 6.0
        assert result.folias_factor >= 1.0

    def test_80_percent_rule_triggers_fail(self):
        # d/t > 0.80 should immediately fail
        result = assess_pipeline(
            pipe_od_mm=168.3,
            wall_thickness_mm=5.0,
            smys_mpa=359.0,
            design_pressure_mpa=6.0,
            defect_depth_mm=4.5,
            defect_length_mm=100.0,
        )
        assert result.assessment == AssessmentResult.FAIL
        assert result.burst_pressure_mpa == 0.0

    def test_original_method_more_conservative(self):
        orig = assess_pipeline(
            pipe_od_mm=273.0, wall_thickness_mm=8.0, smys_mpa=359.0,
            design_pressure_mpa=5.0, defect_depth_mm=3.0, defect_length_mm=150.0,
            method=B31GMethod.ORIGINAL,
        )
        mod = assess_pipeline(
            pipe_od_mm=273.0, wall_thickness_mm=8.0, smys_mpa=359.0,
            design_pressure_mpa=5.0, defect_depth_mm=3.0, defect_length_mm=150.0,
            method=B31GMethod.MODIFIED,
        )
        assert orig.burst_pressure_mpa <= mod.burst_pressure_mpa

    def test_large_defect_fails(self):
        # Deep defect (65% of wall) with long length on thin-walled pipe — should fail
        result = assess_pipeline(
            pipe_od_mm=508.0, wall_thickness_mm=8.0, smys_mpa=359.0,
            design_pressure_mpa=6.0, defect_depth_mm=6.0, defect_length_mm=400.0,
            method=B31GMethod.ORIGINAL,
        )
        assert result.assessment in (AssessmentResult.FAIL, AssessmentResult.CONDITIONAL)

    def test_invalid_inputs_graceful_fail(self):
        result = assess_pipeline(
            pipe_od_mm=0.0, wall_thickness_mm=0.0, smys_mpa=359.0,
            design_pressure_mpa=0.0, defect_depth_mm=0.0, defect_length_mm=0.0,
        )
        assert result.assessment == AssessmentResult.FAIL

    def test_modified_folias_factor_regime(self):
        """Validate Folias factor transitions at z=50 boundary."""
        # z > 50: long defect regime
        result_long = assess_pipeline(
            pipe_od_mm=168.3, wall_thickness_mm=5.0, smys_mpa=359.0,
            design_pressure_mpa=5.0, defect_depth_mm=2.0, defect_length_mm=500.0,
            method=B31GMethod.MODIFIED,
        )
        assert result_long.folias_factor > 3.0
        # Short defect
        result_short = assess_pipeline(
            pipe_od_mm=168.3, wall_thickness_mm=5.0, smys_mpa=359.0,
            design_pressure_mpa=5.0, defect_depth_mm=2.0, defect_length_mm=50.0,
            method=B31GMethod.MODIFIED,
        )
        assert 1.0 <= result_short.folias_factor <= 3.0

    def test_remaining_life_decreasing_with_depth(self):
        shallow = assess_pipeline(
            pipe_od_mm=168.3, wall_thickness_mm=10.0, smys_mpa=359.0,
            design_pressure_mpa=5.0, defect_depth_mm=2.0, defect_length_mm=100.0,
            years_in_service=10.0,
        )
        deep = assess_pipeline(
            pipe_od_mm=168.3, wall_thickness_mm=10.0, smys_mpa=359.0,
            design_pressure_mpa=5.0, defect_depth_mm=5.0, defect_length_mm=100.0,
            years_in_service=20.0,
        )
        assert deep.remaining_life_years <= shallow.remaining_life_years


# ═══════════════════════════════════════════════════════════════════════
# TIME-OF-WETNESS (existing)
# ═══════════════════════════════════════════════════════════════════════


class TestTimeOfWetness:
    """Validate ToW classification against ISO 9223:2012 Table 2 bounds."""

    def test_temperate_outdoor_tow_class(self):
        result = compute_time_of_wetness(temperature_c=15.0, relative_humidity_pct=55.0)
        assert result.severity == "Moderate"
        assert 1500 <= result.tow_hours_per_year <= 4000
        assert result.corrosion_acceleration_factor == 1.0

    def test_tropical_wet_tow_class(self):
        result = compute_time_of_wetness(temperature_c=28.0, relative_humidity_pct=85.0, annual_rainfall_mm=3000.0)
        assert result.tow_hours_per_year > 3000
        assert result.corrosion_acceleration_factor >= 1.6

    def test_tow_monotonic_with_rh(self):
        low = compute_time_of_wetness(20.0, 40.0)
        mid = compute_time_of_wetness(20.0, 60.0)
        high = compute_time_of_wetness(20.0, 80.0)
        assert low.tow_hours_per_year <= mid.tow_hours_per_year <= high.tow_hours_per_year

    def test_tow_rainfall_contribution(self):
        dry = compute_time_of_wetness(25.0, 65.0, annual_rainfall_mm=200.0)
        wet = compute_time_of_wetness(25.0, 65.0, annual_rainfall_mm=4000.0)
        assert wet.tow_hours_per_year > dry.tow_hours_per_year


# ═══════════════════════════════════════════════════════════════════════
# PITTING ASSESSMENT (existing)
# ═══════════════════════════════════════════════════════════════════════


class TestPittingAssessment:
    """Validate pitting corrosion model against ASTM G46-94 principles."""

    def test_low_chloride_low_pitting(self):
        low_cl = assess_pitting_corrosion(0.20, chloride_ppm=10.0, material_type="carbon_steel")
        high_cl = assess_pitting_corrosion(0.20, chloride_ppm=20000.0, material_type="carbon_steel")
        assert low_cl.pitting_factor < high_cl.pitting_factor
        assert low_cl.max_pit_depth_mm < high_cl.max_pit_depth_mm
        assert 0 < low_cl.max_pit_depth_mm < 20

    def test_high_chloride_severe_pitting(self):
        result = assess_pitting_corrosion(uniform_rate_mm_per_year=0.20, chloride_ppm=20000.0, material_type="carbon_steel", exposure_years=5.0, surface_area_m2=100.0)
        assert result.pitting_factor > 3.0
        assert result.probability_exceedance_1mm > 0.5
        assert result.max_pit_depth_mm > result.uniform_rate_mm_per_year

    def test_duplex_stainless_pitting_resistance(self):
        cs = assess_pitting_corrosion(0.1, 1000.0, material_type="carbon_steel")
        duplex = assess_pitting_corrosion(0.1, 1000.0, material_type="duplex_2205")
        assert duplex.pitting_factor < cs.pitting_factor

    def test_area_effect_on_max_pit_depth(self):
        small = assess_pitting_corrosion(0.1, 500.0, surface_area_m2=1.0)
        large = assess_pitting_corrosion(0.1, 500.0, surface_area_m2=1000.0)
        assert large.max_pit_depth_mm >= small.max_pit_depth_mm


# ═══════════════════════════════════════════════════════════════════════
# BAYESIAN UNCERTAINTY (existing)
# ═══════════════════════════════════════════════════════════════════════


class TestBayesianUncertainty:
    """Validate Bayesian credible intervals."""

    def test_posterior_between_prior_and_data(self):
        result = compute_bayesian_uncertainty("test", 0.15, 0.10, 0.03, 0.02, effective_n=10)
        assert result.prior_mean < result.posterior_mean < 0.15

    def test_more_data_tightens_interval(self):
        low_n = compute_bayesian_uncertainty("t", 0.15, 0.10, 0.03, 0.02, effective_n=2)
        high_n = compute_bayesian_uncertainty("t", 0.15, 0.10, 0.03, 0.02, effective_n=100)
        lw = low_n.credible_interval_90pct[1] - low_n.credible_interval_90pct[0]
        hw = high_n.credible_interval_90pct[1] - high_n.credible_interval_90pct[0]
        assert hw < lw

    def test_non_negative_posterior(self):
        result = compute_bayesian_uncertainty("r", 0.01, 0.02, 0.005, 0.003, effective_n=5)
        assert result.posterior_mean >= 0
        assert result.credible_interval_99pct[0] >= 0


# ═══════════════════════════════════════════════════════════════════════
# MICROCLIMATE ZONING (existing)
# ═══════════════════════════════════════════════════════════════════════


class TestMicroclimateZoning:
    """Validate microclimate zone multipliers against NACE SP0176."""

    def test_splash_zone_most_aggressive(self):
        rate, _ = apply_microclimate_factor(0.10, MicroclimateZone.SPLASH)
        assert rate > 0.20

    def test_internal_zone_lowest(self):
        rate, _ = apply_microclimate_factor(0.10, MicroclimateZone.INTERNAL)
        assert rate < 0.05

    def test_cathodic_protection_reduces_rate(self):
        no_cp, _ = apply_microclimate_factor(0.10, MicroclimateZone.SUBMERGED, has_cathodic_protection=False)
        with_cp, _ = apply_microclimate_factor(0.10, MicroclimateZone.SUBMERGED, has_cathodic_protection=True)
        assert with_cp < no_cp * 0.2


# ═══════════════════════════════════════════════════════════════════════
# GLOBAL CORROSION MODEL (existing)
# ═══════════════════════════════════════════════════════════════════════


class TestGlobalCorrosionModel:
    """Validate the integrated corrosion model formulas."""

    def test_material_calibration_lookup(self):
        cs = get_material_calibration("Carbon Steel", "ferrous")
        assert cs.key == "carbon_steel"
        assert cs.base_uniform_rate_mm_per_year == 0.120
        ss304 = get_material_calibration("Stainless 304", "austenitic")
        assert ss304.key == "stainless_304"
        assert ss304.base_uniform_rate_mm_per_year == 0.018

    def test_asset_profile_lookup(self):
        bridge = get_asset_profile("bridge_suspension")
        assert bridge.initial_thickness_mm == 25.0
        generic = get_asset_profile("unknown")
        assert generic.key == "generic_asset"

    def test_risk_classification_thresholds(self):
        assert classify_failure_risk_from_score(90) == "critical"
        assert classify_failure_risk_from_score(75) == "high"
        assert classify_failure_risk_from_score(50) == "moderate"
        assert classify_failure_risk_from_score(20) == "low"
        assert classify_failure_risk_from_score(84.9) == "high"

    def test_compute_risk_score_monotonic(self):
        low = compute_risk_score(environment_severity_score=20.0, uniform_corrosion_rate_mm_per_year=0.01, lifespan_years=80.0, criticality="low")
        high = compute_risk_score(environment_severity_score=80.0, uniform_corrosion_rate_mm_per_year=0.5, lifespan_years=5.0, criticality="mission_critical")
        assert high > low

    def test_corrosion_rate_calculation(self):
        material = get_material_calibration("Carbon Steel", "ferrous")
        asset = get_asset_profile("bridge_beam")
        pack = RegionCalibrationPack(key="test", label="Test", temperature_multiplier=1.0, humidity_multiplier=1.0, chloride_multiplier=1.0, uv_multiplier=1.0, mic_multiplier=1.0, soil_multiplier=1.0, severity_multiplier=1.0, rate_multiplier=1.0, uncertainty_sigma=0.15, confidence_floor=0.75)
        multipliers = {"temperature": 1.0, "humidity": 1.0, "chloride": 1.0, "ph": 1.0, "oxygen": 1.0, "uv": 1.0, "mic": 1.0, "soil": 1.0}
        uniform, design = compute_corrosion_rates(material=material, multipliers=multipliers, asset_profile=asset, region_pack=pack, compliance_standard="ISO 12944", criticality="high")
        assert 0.0005 <= uniform <= 1.5
        assert uniform <= design <= 2.2

    def test_calibration_confidence_bounds(self):
        material = get_material_calibration("Carbon Steel", "ferrous")
        pack = RegionCalibrationPack(key="t", label="T", temperature_multiplier=1.0, humidity_multiplier=1.0, chloride_multiplier=1.0, uv_multiplier=1.0, mic_multiplier=1.0, soil_multiplier=1.0, severity_multiplier=1.0, rate_multiplier=1.0, uncertainty_sigma=0.15, confidence_floor=0.75)
        confidence = compute_calibration_confidence(region_pack=pack, material=material, severity_score=50.0, criticality="high")
        assert 0.62 <= confidence <= 0.96

    def test_uncertainty_bands_ordered(self):
        asset = get_asset_profile("bridge_beam")
        pack = RegionCalibrationPack(key="t", label="T", temperature_multiplier=1.0, humidity_multiplier=1.0, chloride_multiplier=1.0, uv_multiplier=1.0, mic_multiplier=1.0, soil_multiplier=1.0, severity_multiplier=1.0, rate_multiplier=1.0, uncertainty_sigma=0.15, confidence_floor=0.75)
        bands = compute_uncertainty_bands(uniform_corrosion_rate_mm_per_year=0.12, design_corrosion_rate_mm_per_year=0.18, lifespan_years=50.0, risk_score=45.0, calibration_confidence=0.80, region_pack=pack, severity_score=45.0, asset_profile=asset)
        for key, (lower, upper, level) in bands.items():
            assert lower <= upper, f"{key}: lower={lower} > upper={upper}"
            assert level == 0.99


# ═══════════════════════════════════════════════════════════════════════
# ENVIRONMENTAL SEVERITY (existing)
# ═══════════════════════════════════════════════════════════════════════


class TestEnvironmentalSeverity:
    """Validate environmental severity against ISO 9223 corrosivity categories."""

    def test_mild_environment_low_severity(self):
        env = EnvironmentInput(temperature_c=20.0, relative_humidity_pct=40.0, chloride_ppm=5.0, ph=7.0, dissolved_oxygen_mg_l=6.0)
        severity, _, _, _ = calculate_environmental_severity(env, asset_type="bridge_beam", region_hint="auto")
        assert severity < 50

    def test_marine_environment_high_severity(self):
        env = EnvironmentInput(temperature_c=28.0, relative_humidity_pct=80.0, chloride_ppm=10000.0, ph=8.0, dissolved_oxygen_mg_l=7.0)
        severity, _, _, pack = calculate_environmental_severity(env, asset_type="bridge_suspension", region_hint="mumbai_coastal")
        assert severity > 60
        assert pack.key == "mumbai_coastal"

    def test_severity_never_exceeds_100(self):
        env = EnvironmentInput(temperature_c=50.0, relative_humidity_pct=100.0, chloride_ppm=100000.0, ph=0.0, dissolved_oxygen_mg_l=20.0)
        severity, _, _, _ = calculate_environmental_severity(env, asset_type="offshore_platform_fixed")
        assert 0 <= severity <= 100

    def test_region_auto_detection(self):
        env = EnvironmentInput(temperature_c=28.0, relative_humidity_pct=78.0, chloride_ppm=200.0, ph=7.5, dissolved_oxygen_mg_l=6.5)
        _, _, _, pack = calculate_environmental_severity(env, asset_type="bridge_suspension")
        assert pack.key == "mumbai_coastal"


# ═══════════════════════════════════════════════════════════════════════
# CORROSION ALLOWANCE OPTIMIZER (existing)
# ═══════════════════════════════════════════════════════════════════════


class TestCorrosionAllowanceOptimizer:
    """Validate the economic optimization model."""

    def test_higher_rate_needs_more_allowance(self):
        low_rate = optimize_corrosion_allowance(0.05)
        high_rate = optimize_corrosion_allowance(0.50)
        assert high_rate.optimal_allowance_mm >= low_rate.optimal_allowance_mm

    def test_allowance_positive(self):
        result = optimize_corrosion_allowance(0.01)
        assert result.optimal_allowance_mm > 0
        assert result.net_present_value_usd > 0

    def test_sensitivity_analysis_present(self):
        result = optimize_corrosion_allowance(0.10)
        assert "rate_-20%" in result.sensitivity_analysis
        assert "rate_+20%" in result.sensitivity_analysis
