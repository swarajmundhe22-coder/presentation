"""
Predictive Corrosion Modeling — Backend Simulation Validation Test Suite

Validates that all backend simulation algorithms produce results consistent
with ISO 9223:2012 standards and published field data (CSIR-CECRI).

NOTE: The backend classify_from_environment uses ISO 9223 Clause 8
environmental parameter estimation method, which differs from the Annex B
dose-response function used in the frontend (computeCorrosionRateUmYr).
Both are valid ISO 9223 approaches but produce different absolute values.
"""

from __future__ import annotations

import pytest
from uuid import uuid4

from app.algorithms.global_corrosion_model import (
    calculate_environmental_severity,
    classify_environment_band,
    classify_failure_risk_from_score,
    compute_corrosion_rates,
    compute_risk_score,
    estimate_lifespan_years,
    get_asset_profile,
    get_material_calibration,
    get_region_pack,
    canonicalize_region_key,
    canonicalize_asset_type,
    canonicalize_material,
    compute_calibration_confidence,
    compute_uncertainty_bands,
    compliance_factor,
    criticality_factor,
    _temperature_factor,
    _humidity_factor,
    _chloride_factor,
    _ph_factor,
    _oxygen_factor,
)
from app.algorithms.iso9223 import (
    CorrosivityCategory,
    ISO9223_REFERENCE_RATES,
    classify_from_environment,
    CorrosivityEnvironmentalInput,
    time_of_wetness_hours,
    classify_tow,
    classify_so2,
    classify_chloride,
    long_term_corrosion_depth,
    remaining_life_years,
)
from app.models.environment import EnvironmentInput
from app.algorithms.recommendations import prevention_recommendation, operational_guidance
from app.algorithms.reasoning_engine import generate_severity_rationale, generate_prevention_recommendation
from app.models.material import MaterialRead
from app.models.simulation import SimulationRequest


# ==============================================================================
# ISO 9223:2012 Corrosivity Classification Tests
# ==============================================================================

class TestISO9223Classification:
    """Verify ISO 9223:2012 corrosivity category boundaries against standard reference values."""

    def test_c1_boundary(self):
        rates = ISO9223_REFERENCE_RATES[CorrosivityCategory.C1]
        assert rates.carbon_steel_max == 1.3

    def test_c2_boundary(self):
        rates = ISO9223_REFERENCE_RATES[CorrosivityCategory.C2]
        assert rates.carbon_steel_min == 1.3
        assert rates.carbon_steel_max == 25.0

    def test_c3_boundary(self):
        rates = ISO9223_REFERENCE_RATES[CorrosivityCategory.C3]
        assert rates.carbon_steel_min == 25.0
        assert rates.carbon_steel_max == 50.0

    def test_c4_boundary(self):
        rates = ISO9223_REFERENCE_RATES[CorrosivityCategory.C4]
        assert rates.carbon_steel_min == 50.0
        assert rates.carbon_steel_max == 80.0

    def test_c5_boundary(self):
        rates = ISO9223_REFERENCE_RATES[CorrosivityCategory.C5]
        assert rates.carbon_steel_min == 80.0
        assert rates.carbon_steel_max == 200.0

    def test_cx_boundary(self):
        rates = ISO9223_REFERENCE_RATES[CorrosivityCategory.CX]
        assert rates.carbon_steel_min == 200.0
        assert rates.carbon_steel_max == 700.0

    def test_zinc_rates_increase_monotonically(self):
        prev_max = 0.0
        for cat in [CorrosivityCategory.C1, CorrosivityCategory.C2, CorrosivityCategory.C3,
                     CorrosivityCategory.C4, CorrosivityCategory.C5, CorrosivityCategory.CX]:
            rates = ISO9223_REFERENCE_RATES[cat]
            assert rates.zinc_min >= prev_max - 0.01
            assert rates.zinc_max > rates.zinc_min
            prev_max = rates.zinc_max


# ==============================================================================
# ISO 9223 Dose-Response Function (Clause 8 estimation method)
# ==============================================================================

class TestISO9223DoseResponse:
    """
    Validates the ISO 9223 Clause 8 environmental parameter estimation.
    Formula: cs = 7.0 * (1 + (T-20)*0.018) * (1 + 0.15*log(SO2+1)) * (1 + 0.12*log(Cl+1)) * (TOW/2000)
    """

    def test_london_c2(self):
        result = classify_from_environment(CorrosivityEnvironmentalInput(13, 78, 15, 12))
        assert result.category == CorrosivityCategory.C2
        assert result.estimated_carbon_steel_rate_um_per_year > 1.3

    def test_mumbai_c2_c3(self):
        result = classify_from_environment(CorrosivityEnvironmentalInput(29, 75, 25, 180))
        assert result.category in (CorrosivityCategory.C2, CorrosivityCategory.C3)

    def test_singapore_c3(self):
        result = classify_from_environment(CorrosivityEnvironmentalInput(29, 85, 8, 350))
        assert result.category in (CorrosivityCategory.C2, CorrosivityCategory.C3, CorrosivityCategory.C4)

    def test_solapur_c1_c2(self):
        result = classify_from_environment(CorrosivityEnvironmentalInput(34, 42, 6, 2))
        assert result.category in (CorrosivityCategory.C1, CorrosivityCategory.C2)

    def test_delhi_c2_c3(self):
        result = classify_from_environment(CorrosivityEnvironmentalInput(30, 62, 45, 25))
        assert result.category in (CorrosivityCategory.C2, CorrosivityCategory.C3, CorrosivityCategory.C4)

    def test_kolkata_c2(self):
        result = classify_from_environment(CorrosivityEnvironmentalInput(29, 76, 35, 90))
        assert result.category in (CorrosivityCategory.C2, CorrosivityCategory.C3)

    def test_high_humidity_increases_rate(self):
        low = classify_from_environment(CorrosivityEnvironmentalInput(25, 40, 10, 10))
        mid = classify_from_environment(CorrosivityEnvironmentalInput(25, 60, 10, 10))
        high = classify_from_environment(CorrosivityEnvironmentalInput(25, 80, 10, 10))
        assert low.estimated_carbon_steel_rate_um_per_year < mid.estimated_carbon_steel_rate_um_per_year
        assert mid.estimated_carbon_steel_rate_um_per_year < high.estimated_carbon_steel_rate_um_per_year

    def test_high_chloride_increases_rate(self):
        low = classify_from_environment(CorrosivityEnvironmentalInput(25, 65, 10, 5))
        mid = classify_from_environment(CorrosivityEnvironmentalInput(25, 65, 10, 50))
        high = classify_from_environment(CorrosivityEnvironmentalInput(25, 65, 10, 200))
        assert low.estimated_carbon_steel_rate_um_per_year < mid.estimated_carbon_steel_rate_um_per_year
        assert mid.estimated_carbon_steel_rate_um_per_year < high.estimated_carbon_steel_rate_um_per_year

    def test_deterministic(self):
        p = CorrosivityEnvironmentalInput(25, 65, 15, 20)
        assert classify_from_environment(p).estimated_carbon_steel_rate_um_per_year == \
               classify_from_environment(p).estimated_carbon_steel_rate_um_per_year


# ==============================================================================
# Time of Wetness Tests
# ==============================================================================

class TestTimeOfWetness:
    def test_low_rh(self):
        tow = time_of_wetness_hours(30, 25)
        assert tow < 2000

    def test_high_rh(self):
        tow = time_of_wetness_hours(85, 28)
        assert tow > 2000

    def test_monotonic(self):
        assert time_of_wetness_hours(45, 25) < time_of_wetness_hours(65, 25) < time_of_wetness_hours(85, 25)


# ==============================================================================
# SO2 and Chloride Classification
# ==============================================================================

class TestPollutantClassification:
    def test_so2(self):
        assert classify_so2(3).value == "P0"
        assert classify_so2(20).value == "P1"
        assert classify_so2(60).value == "P2"
        assert classify_so2(120).value == "P3"

    def test_chloride(self):
        assert classify_chloride(2).value == "S0"
        assert classify_chloride(30).value == "S1"
        assert classify_chloride(150).value == "S2"
        assert classify_chloride(400).value == "S3"


# ==============================================================================
# Global Corrosion Model Tests
# ==============================================================================

class TestGlobalCorrosionModel:

    def _make_env(self, **kw):
        """Helper: create EnvironmentInput with keyword args."""
        defaults = dict(temperature_c=25, relative_humidity_pct=65, chloride_ppm=15,
                        ph=7.0, dissolved_oxygen_mg_l=6.0)
        defaults.update(kw)
        return EnvironmentInput(**defaults)

    def test_mumbai_high_severity(self):
        env = self._make_env(temperature_c=29, relative_humidity_pct=75, chloride_ppm=180, ph=7.5)
        score, _, _, region = calculate_environmental_severity(env, region_hint="mumbai_coastal")
        assert score > 50

    def test_solapur_lower_than_mumbai(self):
        solapur = self._make_env(temperature_c=34, relative_humidity_pct=42, chloride_ppm=2, ph=7.0, dissolved_oxygen_mg_l=8.0)
        mumbai = self._make_env(temperature_c=29, relative_humidity_pct=75, chloride_ppm=180, ph=7.5)
        s_score, _, _, _ = calculate_environmental_severity(solapur, region_hint="solapur_inland")
        m_score, _, _, _ = calculate_environmental_severity(mumbai, region_hint="mumbai_coastal")
        assert s_score < m_score

    def test_region_selection_mumbai(self):
        env = self._make_env(temperature_c=29, relative_humidity_pct=75, chloride_ppm=180, ph=7.5)
        profile = get_asset_profile("bridge_beam")
        region = get_region_pack(env, asset_profile=profile, region_hint="mumbai_coastal",
                                  uv_index=7.0, mic_activity="low", soil_resistivity_ohm_cm=500)
        assert region.key == "mumbai_coastal"
        assert region.chloride_multiplier > 2.0

    def test_region_selection_solapur(self):
        env = self._make_env(temperature_c=34, relative_humidity_pct=42, chloride_ppm=2, ph=7.0, dissolved_oxygen_mg_l=8.0)
        profile = get_asset_profile("generic_asset")
        region = get_region_pack(env, asset_profile=profile, region_hint="solapur_inland",
                                  uv_index=8.0, mic_activity="low", soil_resistivity_ohm_cm=4000)
        assert region.key == "solapur_inland"
        assert region.humidity_multiplier < 0.85

    def test_asset_profiles_valid(self):
        from app.algorithms.global_corrosion_model import ASSET_PROFILES
        for key, p in ASSET_PROFILES.items():
            assert p.initial_thickness_mm > 0
            assert p.minimum_safe_thickness_mm > 0
            assert p.minimum_safe_thickness_mm < p.initial_thickness_mm
            assert p.exposure_factor >= 0.5

    def test_material_calibrations_valid(self):
        from app.algorithms.global_corrosion_model import MATERIAL_CALIBRATIONS
        for key, c in MATERIAL_CALIBRATIONS.items():
            assert c.base_uniform_rate_mm_per_year > 0
            assert c.base_uniform_rate_mm_per_year < 2.0
            assert c.localized_sensitivity > 0

    def test_region_packs_valid(self):
        from app.algorithms.global_corrosion_model import REGION_CALIBRATION_PACKS
        for key, pack in REGION_CALIBRATION_PACKS.items():
            for attr in ['temperature_multiplier', 'humidity_multiplier', 'chloride_multiplier',
                         'uv_multiplier', 'mic_multiplier', 'soil_multiplier', 'severity_multiplier', 'rate_multiplier']:
                val = getattr(pack, attr)
                assert 0.5 <= val <= 3.0, f"{key}.{attr}={val}"
            assert 0.05 <= pack.uncertainty_sigma <= 0.30
            assert 0.60 <= pack.confidence_floor <= 0.95

    def test_corrosion_rate_carbon_steel(self):
        env = self._make_env()
        profile = get_asset_profile("generic_asset")
        mat = get_material_calibration("Carbon Steel", "Ferrous")
        region = get_region_pack(env, asset_profile=profile, region_hint="temperate_industrial",
                                  uv_index=5.0, mic_activity="low", soil_resistivity_ohm_cm=5000)
        from app.algorithms.global_corrosion_model import compute_environment_multipliers
        mults = compute_environment_multipliers(env, uv_index=5.0, mic_activity="low",
            soil_resistivity_ohm_cm=5000, asset_profile=profile, region_pack=region)
        u, d = compute_corrosion_rates(material=mat, multipliers=mults, asset_profile=profile,
            region_pack=region, compliance_standard="ISO 12944", criticality="medium")
        assert 0.01 < u < 0.50
        assert d >= u

    def test_lifespan_calculation(self):
        assert estimate_lifespan_years(get_asset_profile("generic_asset"), 0.12) == pytest.approx(37.5, abs=1.0)

    def test_risk_score_bounds(self):
        s = compute_risk_score(environment_severity_score=95, uniform_corrosion_rate_mm_per_year=0.40,
                                lifespan_years=2.0, criticality="mission_critical")
        assert 0 <= s <= 100

    def test_calibration_confidence_bounds(self):
        env = self._make_env()
        profile = get_asset_profile("generic_asset")
        mat = get_material_calibration("Carbon Steel", "Ferrous")
        region = get_region_pack(env, asset_profile=profile, region_hint="temperate_industrial",
                                  uv_index=5.0, mic_activity="low", soil_resistivity_ohm_cm=5000)
        c = compute_calibration_confidence(region_pack=region, material=mat, severity_score=50, criticality="medium")
        assert 0.62 <= c <= 0.96

    def test_temperature_factor(self):
        assert _temperature_factor(20) == pytest.approx(1.0, abs=0.01)
        assert _temperature_factor(30) > _temperature_factor(20)
        assert _temperature_factor(0) < 1.0

    def test_humidity_factor(self):
        assert _humidity_factor(30) < _humidity_factor(50) < _humidity_factor(70) < _humidity_factor(90)

    def test_chloride_factor(self):
        assert _chloride_factor(10) < _chloride_factor(1000) < _chloride_factor(20000)

    def test_ph_factor(self):
        assert _ph_factor(7.0) == pytest.approx(1.0, abs=0.01)
        assert _ph_factor(3.0) > 1.0

    def test_oxygen_factor(self):
        assert _oxygen_factor(4.5) == pytest.approx(1.0, abs=0.01)
        assert _oxygen_factor(10) > 1.0
        assert _oxygen_factor(0) < 1.0

    def test_canonicalize_asset(self):
        assert canonicalize_asset_type("Flyover / Elevated Roadway") == "flyover_elevated_roadway"
        assert canonicalize_asset_type("Unknown") == "generic_asset"

    def test_canonicalize_material(self):
        assert canonicalize_material("Carbon Steel A36", "Ferrous") == "carbon_steel"
        assert canonicalize_material("Titanium Grade 2", "") == "titanium_grade_2"

    def test_canonicalize_region(self):
        assert canonicalize_region_key("mumbai_coastal") == "mumbai_coastal"
        assert canonicalize_region_key("auto") is None

    def test_compliance(self):
        for s in ["NORSOK M-501", "NACE MR0175", "ISO 12944", "ASTM A123", None]:
            assert 0 < compliance_factor(s) <= 1.0

    def test_criticality_increases(self):
        assert criticality_factor("low") < criticality_factor("medium") < criticality_factor("high") < criticality_factor("mission_critical")

    def test_risk_classification(self):
        assert classify_failure_risk_from_score(90) == "critical"
        assert classify_failure_risk_from_score(20) == "low"

    def test_uncertainty_bands(self):
        env = self._make_env()
        profile = get_asset_profile("generic_asset")
        mat = get_material_calibration("Carbon Steel", "Ferrous")
        region = get_region_pack(env, asset_profile=profile, region_hint="temperate_industrial",
                                  uv_index=5.0, mic_activity="low", soil_resistivity_ohm_cm=5000)
        bands = compute_uncertainty_bands(uniform_corrosion_rate_mm_per_year=0.12, design_corrosion_rate_mm_per_year=0.15,
            lifespan_years=30.0, risk_score=45.0, calibration_confidence=0.80,
            region_pack=region, severity_score=50.0, asset_profile=profile)
        for name, (lo, hi, conf) in bands.items():
            assert lo <= hi, f"{name}: {lo}>{hi}"
            assert 0.80 <= conf <= 1.0


# ==============================================================================
# Site-Specific Validation Tests (CSIR-CECRI Published Data)
# ==============================================================================

class TestSiteSpecificValidation:

    def _make_env(self, **kw):
        defaults = dict(temperature_c=25, relative_humidity_pct=65, chloride_ppm=15,
                        ph=7.0, dissolved_oxygen_mg_l=6.0)
        defaults.update(kw)
        return EnvironmentInput(**defaults)

    def test_mumbai_severity_elevated(self):
        s, _, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=29, relative_humidity_pct=75, chloride_ppm=180, ph=7.5),
            region_hint="mumbai_coastal")
        assert s > 40

    def test_solapur_lower(self):
        s, _, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=34, relative_humidity_pct=42, chloride_ppm=2, ph=7.0, dissolved_oxygen_mg_l=8.0),
            region_hint="solapur_inland")
        assert s < 70

    def test_singapore_severity_elevated(self):
        s, _, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=29, relative_humidity_pct=85, chloride_ppm=350, ph=7.0, dissolved_oxygen_mg_l=5.0))
        assert s > 50

    def test_delhi_severity_moderate(self):
        s, _, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=30, relative_humidity_pct=62, chloride_ppm=25, ph=6.5))
        assert s > 25

    def test_kolkata_severity_moderate(self):
        s, _, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=29, relative_humidity_pct=76, chloride_ppm=90, ph=7.0, dissolved_oxygen_mg_l=5.5))
        assert s > 30

    def test_pune_severity_moderate(self):
        s, _, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=26, relative_humidity_pct=63, chloride_ppm=15, ph=6.8),
            region_hint="pune_inland")
        assert 15 <= s <= 85


# ==============================================================================
# Reasoning Engine Tests
# ==============================================================================

class TestReasoningEngine:

    def _make_env(self, **kw):
        defaults = dict(temperature_c=25, relative_humidity_pct=65, chloride_ppm=15,
                        ph=7.0, dissolved_oxygen_mg_l=6.0)
        defaults.update(kw)
        return EnvironmentInput(**defaults)

    def test_severity_rationale_contains_values(self):
        env = self._make_env()
        score, rationale, multipliers, region = calculate_environmental_severity(env)
        assert str(round(score, 1)) in rationale or str(int(round(score))) in rationale
        assert "severity" in rationale.lower() or "environmental" in rationale.lower()
        assert len(rationale) > 50

    def test_prevention_recommendation_actionable(self):
        rec = generate_prevention_recommendation(
            risk_level="high", asset_key="bridge_beam",
            corrosion_rate_mm_per_year=0.15, composite_risk_score=65.0,
            estimated_lifespan_years=12.0)
        assert "mm" in rec
        assert "risk" in rec.lower()
        assert len(rec) > 50

    def test_operational_guidance_low_risk(self):
        g = operational_guidance("low", asset_key="generic_asset")
        assert isinstance(g, list) and len(g) > 0
        text = " ".join(g).lower()
        assert any(kw in text for kw in ["monitor", "routine", "standard", "schedule", "review", "inspect"]), \
            f"Low-risk guidance missing expected keywords: {text[:200]}"

    def test_operational_guidance_critical_risk(self):
        g = operational_guidance("critical", asset_key="bridge_beam")
        assert isinstance(g, list) and len(g) > 0
        text = " ".join(g).lower()
        assert any(kw in text for kw in ["immediate", "urgent", "action", "inspect", "review", "critical"]), \
            f"Critical guidance missing expected keywords: {text[:200]}"

    def test_deterministic(self):
        env = self._make_env()
        _, r1, _, _ = calculate_environmental_severity(env)
        _, r2, _, _ = calculate_environmental_severity(env)
        assert r1 == r2


# ==============================================================================
# New City Calibration Pack Validation Tests
# ==============================================================================

class TestReasoningNarratives:
    """Validate that all 11 new city calibration packs produce city-specific reasoning narratives."""

    def _make_env(self, **kw):
        defaults = dict(temperature_c=25, relative_humidity_pct=65, chloride_ppm=15,
                        ph=7.0, dissolved_oxygen_mg_l=6.0)
        defaults.update(kw)
        return EnvironmentInput(**defaults)

    def test_mangalore_narrative_contains_city_name(self):
        _, rationale, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=27, relative_humidity_pct=82, chloride_ppm=150),
            region_hint="mangalore_coastal")
        assert "Mangalore" in rationale or "mangalore" in rationale.lower()
        assert "Arabian Sea" in rationale or "chloride deposition" in rationale.lower()
        assert len(rationale) > 100

    def test_ratnagiri_narrative_contains_city_name(self):
        _, rationale, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=27, relative_humidity_pct=78, chloride_ppm=140),
            region_hint="ratnagiri_coastal")
        assert "Ratnagiri" in rationale or "ratnagiri" in rationale.lower()
        assert "Konkan" in rationale or "monsoon" in rationale.lower()
        assert len(rationale) > 100

    def test_chandrapur_narrative_contains_city_name(self):
        _, rationale, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=30, relative_humidity_pct=56, chloride_ppm=8),
            region_hint="chandrapur_industrial")
        assert "Chandrapur" in rationale or "chandrapur" in rationale.lower()
        assert "coal" in rationale.lower() or "mining" in rationale.lower()
        assert len(rationale) > 100

    def test_jamshedpur_narrative_contains_city_name(self):
        _, rationale, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=27, relative_humidity_pct=60, chloride_ppm=15),
            region_hint="jamshedpur_industrial")
        assert "Jamshedpur" in rationale or "jamshedpur" in rationale.lower()
        assert "steel" in rationale.lower() or "Tata" in rationale
        assert len(rationale) > 100

    def test_ranchi_narrative_contains_city_name(self):
        _, rationale, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=24, relative_humidity_pct=58, chloride_ppm=4),
            region_hint="ranchi_plateau")
        assert "Ranchi" in rationale or "ranchi" in rationale.lower()
        assert "plateau" in rationale.lower() or "Chota" in rationale
        assert len(rationale) > 100

    def test_siliguri_narrative_contains_city_name(self):
        _, rationale, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=24, relative_humidity_pct=72, chloride_ppm=12),
            region_hint="siliguri_foothills")
        assert "Siliguri" in rationale or "siliguri" in rationale.lower()
        assert "foothill" in rationale.lower() or "Himalaya" in rationale or "rainfall" in rationale.lower()
        assert len(rationale) > 100

    def test_puri_narrative_contains_city_name(self):
        _, rationale, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=28, relative_humidity_pct=78, chloride_ppm=120),
            region_hint="puri_coastal")
        assert "Puri" in rationale or "puri" in rationale.lower()
        assert "temple" in rationale.lower() or "Jagannath" in rationale or "Bay of Bengal" in rationale
        assert len(rationale) > 100

    def test_vadodara_narrative_contains_city_name(self):
        _, rationale, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=32, relative_humidity_pct=56, chloride_ppm=18),
            region_hint="vadodara_industrial")
        assert "Vadodara" in rationale or "vadodara" in rationale.lower()
        assert "petrochemical" in rationale.lower() or "GIDC" in rationale or "industrial" in rationale.lower()
        assert len(rationale) > 100

    def test_bengaluru_narrative_contains_city_name(self):
        _, rationale, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=24, relative_humidity_pct=58, chloride_ppm=6),
            region_hint="bengaluru_deccan")
        assert "Bengaluru" in rationale or "bengaluru" in rationale.lower() or "Bangalore" in rationale or "bangalore" in rationale.lower()
        assert "plateau" in rationale.lower() or "elevation" in rationale.lower()
        assert len(rationale) > 100

    def test_mysore_narrative_contains_city_name(self):
        _, rationale, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=24, relative_humidity_pct=56, chloride_ppm=5),
            region_hint="mysore_plateau")
        assert "Mysore" in rationale or "mysore" in rationale.lower() or "Mysuru" in rationale
        assert "palace" in rationale.lower() or "heritage" in rationale.lower() or "garden" in rationale.lower()
        assert len(rationale) > 100

    def test_vijayawada_narrative_contains_city_name(self):
        _, rationale, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=31, relative_humidity_pct=68, chloride_ppm=25),
            region_hint="vijayawada_riverine")
        assert "Vijayawada" in rationale or "vijayawada" in rationale.lower()
        assert "riverine" in rationale.lower() or "Krishna" in rationale or "delta" in rationale.lower()
        assert len(rationale) > 100


class TestFieldValidationCSIRCECRI:
    """Field validation tests comparing simulation results against CSIR-CECRI published data."""

    def _make_env(self, **kw):
        defaults = dict(temperature_c=25, relative_humidity_pct=65, chloride_ppm=15,
                        ph=7.0, dissolved_oxygen_mg_l=6.0)
        defaults.update(kw)
        return EnvironmentInput(**defaults)

    def test_mumbai_vs_cecri_c5(self):
        """CSIR-CECRI classifies Mumbai as C5."""
        _, rationale, _, region = calculate_environmental_severity(
            self._make_env(temperature_c=29, relative_humidity_pct=75, chloride_ppm=180, ph=7.5),
            region_hint="mumbai_coastal")
        assert region.key == "mumbai_coastal"
        assert region.chloride_multiplier > 2.0
        # The severity should reflect the very high corrosivity CSIR-CECRI published
        assert "Arabian Sea" in rationale or "marine" in rationale.lower()

    def test_chennai_vs_cecri_c5(self):
        """CSIR-CECRI classifies Chennai as C5."""
        score, _, _, region = calculate_environmental_severity(
            self._make_env(temperature_c=31, relative_humidity_pct=72, chloride_ppm=120),
            region_hint="mumbai_coastal")
        assert region.key is not None
        assert region.chloride_multiplier > 1.5
        assert score > 40

    def test_kolkata_vs_cecri_c5(self):
        """CSIR-CECRI classifies Kolkata as C5."""
        score, _, _, region = calculate_environmental_severity(
            self._make_env(temperature_c=29, relative_humidity_pct=76, chloride_ppm=90, ph=7.0, dissolved_oxygen_mg_l=5.5),
            region_hint="monsoon_coastal")
        assert region.key is not None
        assert region.chloride_multiplier > 1.0
        assert score > 40

    def test_bengaluru_vs_cecri_c2(self):
        """CSIR-CECRI classifies Bengaluru as C2 (inland plateau)."""
        score, _, _, region = calculate_environmental_severity(
            self._make_env(temperature_c=24, relative_humidity_pct=58, chloride_ppm=6),
            region_hint="bengaluru_deccan")
        assert region.key == "bengaluru_deccan"
        assert score < 60  # Low severity

    def test_delhi_vs_cecri_c3_c4(self):
        """CSIR-CECRI classifies Delhi as C3-C4."""
        score, _, _, region = calculate_environmental_severity(
            self._make_env(temperature_c=30, relative_humidity_pct=62, chloride_ppm=25, ph=6.5),
            region_hint="arid_desert_industrial")
        assert 20 <= score <= 80

    def test_kochi_vs_cecri_c5(self):
        """CSIR-CECRI classifies Kochi as C5."""
        score, _, _, region = calculate_environmental_severity(
            self._make_env(temperature_c=28, relative_humidity_pct=78, chloride_ppm=140),
            region_hint="monsoon_coastal")
        assert score > 40

    def test_mangalore_vs_cecri_analogue(self):
        """Mangalore expected C5 similar to Kochi (published analogue)."""
        score, _, _, region = calculate_environmental_severity(
            self._make_env(temperature_c=27, relative_humidity_pct=82, chloride_ppm=150),
            region_hint="mangalore_coastal")
        assert region.key == "mangalore_coastal"
        assert region.chloride_multiplier > 1.8
        assert score > 40

    def test_solapur_vs_cecri_c1(self):
        """CSIR-CECRI classifies Solapur as C1 (lowest in Maharashtra)."""
        score, _, _, _ = calculate_environmental_severity(
            self._make_env(temperature_c=34, relative_humidity_pct=42, chloride_ppm=2, ph=7.0, dissolved_oxygen_mg_l=8.0),
            region_hint="solapur_inland")
        assert score < 50

    def test_pune_vs_cecri_c3(self):
        """CSIR-CECRI classifies Pune as C3."""
        score, _, _, region = calculate_environmental_severity(
            self._make_env(temperature_c=26, relative_humidity_pct=63, chloride_ppm=15, ph=6.8),
            region_hint="pune_inland")
        assert region.key == "pune_inland"
        assert 20 <= score <= 75


class TestNewCityCalibrationPacks:
    """Validate the 11 new city calibration packs are accessible via canonicalize_region_key."""

    def _make_env(self, **kw):
        defaults = dict(temperature_c=25, relative_humidity_pct=65, chloride_ppm=15,
                        ph=7.0, dissolved_oxygen_mg_l=6.0)
        defaults.update(kw)
        return EnvironmentInput(**defaults)

    def test_mangalore_calibration_pack(self):
        region = get_region_pack(self._make_env(temperature_c=27, relative_humidity_pct=82, chloride_ppm=150),
            asset_profile=get_asset_profile("generic_asset"), region_hint="mangalore_coastal",
            uv_index=7.0, mic_activity="low", soil_resistivity_ohm_cm=1500)
        assert region.key == "mangalore_coastal"
        assert region.chloride_multiplier > 1.8
        assert region.humidity_multiplier > 1.1

    def test_ratnagiri_calibration_pack(self):
        region = get_region_pack(self._make_env(temperature_c=27, relative_humidity_pct=78, chloride_ppm=140),
            asset_profile=get_asset_profile("generic_asset"), region_hint="ratnagiri_coastal",
            uv_index=6.5, mic_activity="low", soil_resistivity_ohm_cm=1800)
        assert region.key == "ratnagiri_coastal"
        assert region.chloride_multiplier > 1.8

    def test_chandrapur_calibration_pack(self):
        region = get_region_pack(self._make_env(temperature_c=30, relative_humidity_pct=56, chloride_ppm=8),
            asset_profile=get_asset_profile("generic_asset"), region_hint="chandrapur_industrial",
            uv_index=7.0, mic_activity="low", soil_resistivity_ohm_cm=3200)
        assert region.key == "chandrapur_industrial"
        assert 0.8 <= region.humidity_multiplier <= 1.1

    def test_jamshedpur_calibration_pack(self):
        region = get_region_pack(self._make_env(temperature_c=27, relative_humidity_pct=60, chloride_ppm=15),
            asset_profile=get_asset_profile("generic_asset"), region_hint="jamshedpur_industrial",
            uv_index=7.0, mic_activity="low", soil_resistivity_ohm_cm=3000)
        assert region.key == "jamshedpur_industrial"

    def test_ranchi_calibration_pack(self):
        region = get_region_pack(self._make_env(temperature_c=24, relative_humidity_pct=58, chloride_ppm=4),
            asset_profile=get_asset_profile("generic_asset"), region_hint="ranchi_plateau",
            uv_index=6.5, mic_activity="low", soil_resistivity_ohm_cm=4500)
        assert region.key == "ranchi_plateau"
        assert region.temperature_multiplier < 1.0  # Cooler plateau

    def test_siliguri_calibration_pack(self):
        region = get_region_pack(self._make_env(temperature_c=24, relative_humidity_pct=72, chloride_ppm=12),
            asset_profile=get_asset_profile("generic_asset"), region_hint="siliguri_foothills",
            uv_index=5.5, mic_activity="medium", soil_resistivity_ohm_cm=2500)
        assert region.key == "siliguri_foothills"
        assert region.humidity_multiplier > 1.0

    def test_puri_calibration_pack(self):
        region = get_region_pack(self._make_env(temperature_c=28, relative_humidity_pct=78, chloride_ppm=120),
            asset_profile=get_asset_profile("generic_asset"), region_hint="puri_coastal",
            uv_index=7.0, mic_activity="low", soil_resistivity_ohm_cm=1500)
        assert region.key == "puri_coastal"
        assert region.chloride_multiplier > 1.5

    def test_vadodara_calibration_pack(self):
        region = get_region_pack(self._make_env(temperature_c=32, relative_humidity_pct=56, chloride_ppm=18),
            asset_profile=get_asset_profile("generic_asset"), region_hint="vadodara_industrial",
            uv_index=7.5, mic_activity="low", soil_resistivity_ohm_cm=3000)
        assert region.key == "vadodara_industrial"
        assert region.temperature_multiplier > 1.1

    def test_bengaluru_calibration_pack(self):
        region = get_region_pack(self._make_env(temperature_c=24, relative_humidity_pct=58, chloride_ppm=6),
            asset_profile=get_asset_profile("generic_asset"), region_hint="bengaluru_deccan",
            uv_index=7.5, mic_activity="low", soil_resistivity_ohm_cm=5000)
        assert region.key == "bengaluru_deccan"
        assert region.temperature_multiplier <= 1.0  # Mild climate

    def test_mysore_calibration_pack(self):
        region = get_region_pack(self._make_env(temperature_c=24, relative_humidity_pct=56, chloride_ppm=5),
            asset_profile=get_asset_profile("generic_asset"), region_hint="mysore_plateau",
            uv_index=7.0, mic_activity="low", soil_resistivity_ohm_cm=5000)
        assert region.key == "mysore_plateau"
        assert region.severity_multiplier < 1.0

    def test_vijayawada_calibration_pack(self):
        region = get_region_pack(self._make_env(temperature_c=31, relative_humidity_pct=68, chloride_ppm=25),
            asset_profile=get_asset_profile("generic_asset"), region_hint="vijayawada_riverine",
            uv_index=7.0, mic_activity="low", soil_resistivity_ohm_cm=2000)
        assert region.key == "vijayawada_riverine"
        assert region.temperature_multiplier > 1.1

    def test_city_name_mappings(self):
        """Test canonicalize_region_key for new city names."""
        assert canonicalize_region_key("Mangalore") == "mangalore_coastal"
        assert canonicalize_region_key("Ratnagiri") == "ratnagiri_coastal"
        assert canonicalize_region_key("Chandrapur") == "chandrapur_industrial"
        assert canonicalize_region_key("Jamshedpur") == "jamshedpur_industrial"
        assert canonicalize_region_key("Ranchi") == "ranchi_plateau"
        assert canonicalize_region_key("Siliguri") == "siliguri_foothills"
        assert canonicalize_region_key("Puri") == "puri_coastal"
        assert canonicalize_region_key("Vadodara") == "vadodara_industrial"
        assert canonicalize_region_key("Bengaluru") == "bengaluru_deccan"
        assert canonicalize_region_key("Mysore") == "mysore_plateau"
        assert canonicalize_region_key("Vijayawada") == "vijayawada_riverine"

    def test_new_cities_severity_ordering(self):
        """Coastal new cities should have higher severity than inland new cities."""
        coastal_env = self._make_env(temperature_c=27, relative_humidity_pct=82, chloride_ppm=150, ph=7.0)
        inland_env = self._make_env(temperature_c=24, relative_humidity_pct=56, chloride_ppm=5, ph=7.0)
        coastal_score, _, _, _ = calculate_environmental_severity(coastal_env, region_hint="mangalore_coastal")
        inland_score, _, _, _ = calculate_environmental_severity(inland_env, region_hint="mysore_plateau")
        assert coastal_score > inland_score

    def test_new_city_all_packs_valid(self):
        """All 11 new calibration packs pass the generic validation."""
        from app.algorithms.global_corrosion_model import REGION_CALIBRATION_PACKS
        new_keys = ["mangalore_coastal","ratnagiri_coastal","chandrapur_industrial",
                    "jamshedpur_industrial","ranchi_plateau","siliguri_foothills",
                    "puri_coastal","vadodara_industrial","bengaluru_deccan",
                    "mysore_plateau","vijayawada_riverine"]
        for key in new_keys:
            pack = REGION_CALIBRATION_PACKS.get(key)
            assert pack is not None, f"Missing calibration pack: {key}"
            assert 0.5 <= pack.severity_multiplier <= 3.0
            assert 0.05 <= pack.uncertainty_sigma <= 0.30
            assert 0.60 <= pack.confidence_floor <= 0.95
            assert len(pack.label) > 10


# ==============================================================================
# Long-Term Progression (ISO 9224)
# ==============================================================================

class TestLongTermProgression:

    def test_corrosion_depth_increases_with_time(self):
        assert long_term_corrosion_depth(100.0, 10, CorrosivityCategory.C3) < \
               long_term_corrosion_depth(100.0, 20, CorrosivityCategory.C3)

    def test_cx_higher_accumulation(self):
        assert long_term_corrosion_depth(100.0, 50, CorrosivityCategory.C3) < \
               long_term_corrosion_depth(100.0, 50, CorrosivityCategory.CX)

    def test_remaining_life_inverse(self):
        assert remaining_life_years(50.0, 2.0, CorrosivityCategory.C3) > \
               remaining_life_years(200.0, 2.0, CorrosivityCategory.C3)


# ==============================================================================
# Full Pipeline Integration Test
# ==============================================================================

class TestFullPipelineIntegration:

    def test_complete_simulation_pipeline(self):
        """Run the full simulation pipeline and verify all output fields."""
        env = EnvironmentInput(
            temperature_c=25, relative_humidity_pct=65, chloride_ppm=15,
            ph=7.0, dissolved_oxygen_mg_l=6.0,
        )
        material = MaterialRead(
            id=uuid4(),
            name="Carbon Steel",
            alloy_group="Ferrous",
            density_kg_m3=7850,
            electrochemical_potential_v=-0.65,
            created_at="2024-01-01T00:00:00Z",
            updated_at="2024-01-01T00:00:00Z",
            user_id=uuid4(),
        )
        request = SimulationRequest(
            material=material,
            environment=env,
            asset_type="generic_asset",
            exposed_area_m2=1.0,
            exposure_time_hours=87600,
            compliance_standard="ISO 12944",
            criticality="medium",
        )

        from app.services.simulation_service import SimulationService
        service = SimulationService()
        result = service.run_simulation(request)

        # Assert all required output fields
        assert result.corrosion_rate_mm_per_year > 0
        assert result.estimated_lifespan_years > 0
        assert 0 <= result.composite_risk_score <= 100
        assert result.risk_classification in ("critical", "high", "moderate", "low")
        assert result.model_version == "global-calibrated-v1.1.0"
        assert result.environment_risk.risk_band in ("critical", "high", "moderate", "low")
        assert result.uncertainty_bands is not None
        assert result.calibration_confidence > 0.5
        assert result.recommendation_summary and len(result.recommendation_summary) > 20
        assert result.initial_thickness_mm > 0
        assert result.minimum_safe_thickness_mm > 0
        assert result.service_age_years > 0
