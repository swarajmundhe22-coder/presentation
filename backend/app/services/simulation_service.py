"""
Simulation orchestration service.

Coordinates the full corrosion simulation pipeline including:
  - Core corrosion modelling (ISO 9223, severity, rates, risk, lifespan)
  - Climate-adaptive ISO 9224 long-term degradation (Phase 3.2)
  - Galvanic corrosion assessment (Phase 3.3)
  - Protective coating modelling (Phase 3.5)
  - Advanced physics: ToW, pitting, Bayesian uncertainty (Phase 8.1)
  - Fallback and conservative bounds (Phase 2.2)
"""

from __future__ import annotations

import logging
import math
from datetime import datetime, timedelta, timezone

from app.algorithms.global_corrosion_model import (
    GLOBAL_CORROSION_MODEL_VERSION,
    RegionCalibrationPack,
    calculate_environmental_severity,
    classify_environment_band,
    classify_failure_risk_from_score,
    compute_calibration_confidence,
    compute_corrosion_rates,
    compute_risk_score,
    compute_uncertainty_bands,
    estimate_lifespan_years,
    get_asset_profile,
    get_material_calibration,
)
from app.algorithms.recommendations import operational_guidance, prevention_recommendation
from app.algorithms.advanced_physics import (
    compute_time_of_wetness,
    compute_bayesian_uncertainty,
    assess_pitting_corrosion,
    apply_microclimate_factor,
    optimize_corrosion_allowance,
    compute_crevice_susceptibility,
    MicroclimateZone,
)
from app.algorithms.galvanic import (
    assess_galvanic_coupling,
    get_galvanic_correction_factor,
    GalvanicAssessmentResult,
)
from app.algorithms.coating import (
    assess_coating_condition,
    compute_coating_protection_factor,
    CoatingAssessmentResult,
    CoatingProtectionFactor,
)
from app.algorithms.scc_hic_screening import screen_stress_corrosion
from app.algorithms.co2_h2s_corrosion import assess_sweet_sour_corrosion
from app.algorithms.soil_corrosivity import assess_soil_corrosivity, SoilCorrosivityInput
from app.algorithms.concrete_chloride import assess_chloride_ingress, ChlorideIngressInput, ExposureClass
from app.algorithms.cathodic_protection import design_sacrificial_anode_cp, CPDesignInput, StructureType
from app.algorithms.erosion_corrosion import assess_erosion_corrosion, ErosionCorrosionInput
from app.algorithms.reliability_assessment import assess_reliability, ReliabilityInput
from app.core.config import get_settings
from app.models.environment import EnvironmentRiskResult
from app.models.simulation import (
    ClimateAdaptiveDegradationModel,
    CoatingResultModel,
    ConcreteChlorideResultModel,
    CO2H2SCorrosionResultModel,
    CorrosionFatigueResultModel,
    CPDesignResultModel,
    ErosionCorrosionResultModel,
    GalvanicPairResultModel,
    GalvanicResultModel,
    MetricConfidenceInterval,
    ReliabilityResultModel,
    SCCScreeningReportModel,
    SCCScreeningResultModel,
    SimulationRequest,
    SimulationResult,
    SimulationUncertaintyBands,
    SoilCorrosivityResultModel,
)

logger = logging.getLogger("pcm.simulation.service")

HOURS_PER_YEAR = 24.0 * 365.0


def _estimate_iso9223_category(severity_score: float) -> str:
    """Map our severity score to ISO 9223 C1-CX categories."""
    if severity_score >= 85:
        return "CX"
    if severity_score >= 70:
        return "C5"
    if severity_score >= 50:
        return "C4"
    if severity_score >= 35:
        return "C3"
    if severity_score >= 20:
        return "C2"
    return "C1"


def _compute_climate_adaptive_degradation(
    severity_score: float,
    temperature_c: float,
    relative_humidity_pct: float,
    chloride_ppm: float,
    uv_index: float,
    region_pack: RegionCalibrationPack | None = None,
) -> ClimateAdaptiveDegradationModel | None:
    """Compute climate-adaptive long-term degradation parameters."""
    try:
        from app.algorithms.climate_adaptive_iso9224 import compute_climate_adaptive_degradation

        category = _estimate_iso9223_category(severity_score)
        adaptive = compute_climate_adaptive_degradation(
            category,
            temperature_c=temperature_c,
            relative_humidity_pct=relative_humidity_pct,
            chloride_ppm=chloride_ppm,
            uv_index=uv_index,
            time_of_wetness_hours=relative_humidity_pct * 36.0,
            region_pack=region_pack,
        )
        return ClimateAdaptiveDegradationModel(
            n_exponent=adaptive.n_exponent,
            time_to_stabilization_years=adaptive.time_to_stabilization_years,
            steady_state_rate_ratio=adaptive.steady_state_rate_ratio,
            confidence_factor=adaptive.confidence_factor,
            description=adaptive.description,
        )
    except Exception as exc:
        logger.warning("Climate-adaptive ISO 9224 computation failed: %s", exc)
        return None


def _build_galvanic_assessment(
    asset_key: str | None,
    enable: bool,
) -> tuple[GalvanicAssessmentResult | None, GalvanicResultModel | None]:
    if not enable:
        return None, None
    try:
        from app.algorithms.construction_materials import STRUCTURE_MATERIALS, MATERIAL_CATALOG
        materials = STRUCTURE_MATERIALS.get(asset_key or "", None)
        if not materials or len(materials) < 2:
            return None, None
        material_list: list[tuple[str, str, float]] = []
        total_materials = len(materials)
        for idx, mat_key in enumerate(materials):
            mat = MATERIAL_CATALOG.get(mat_key)
            if mat is None:
                continue
            area = 50.0 if idx == 0 else 50.0 / max(total_materials - 1, 1)
            material_list.append((mat_key, mat.description or mat_key, area))
        if len(material_list) < 2:
            return None, None
        assessment = assess_galvanic_coupling(material_list, environment="atmospheric")
        model = GalvanicResultModel(
            pairs=[GalvanicPairResultModel(
                anode_material=p.anode_material,
                cathode_material=p.cathode_material,
                potential_difference_v=p.potential_difference_v,
                area_ratio_anode_to_cathode=p.area_ratio_anode_to_cathode,
                acceleration_factor=p.acceleration_factor,
                severity=p.severity,
                description=p.description,
            ) for p in assessment.pairs],
            overall_severity=assessment.overall_severity,
            dominant_anode=assessment.dominant_anode,
            dominant_cathode=assessment.dominant_cathode,
            max_acceleration_factor=assessment.max_acceleration_factor,
            recommendations=assessment.recommendations,
        )
        return assessment, model
    except Exception as exc:
        logger.warning("Galvanic assessment failed: %s", exc)
        return None, None


def _assess_corrosion_fatigue(
    material_key: str,
    corrosion_rate_mm_per_year: float,
    loading_stress_mpa: float | None,
    cycles_per_year: float | None,
    initial_thickness_mm: float | None,
) -> CorrosionFatigueResultModel | None:
    if not loading_stress_mpa or loading_stress_mpa <= 0:
        return None
    try:
        from app.algorithms.fatigue_engine import assess_corrosion_fatigue
        wall_m = (initial_thickness_mm or 12.0) / 1000.0
        cyc = cycles_per_year or 100000.0
        mat = material_key if material_key in ("carbon_steel", "stainless_steel", "aluminum") else "carbon_steel"
        result = assess_corrosion_fatigue(mat, corrosion_rate_mm_per_year, loading_stress_mpa, cyc, wall_m)
        return CorrosionFatigueResultModel(
            material=result.material,
            corrosion_rate_mm_per_year=result.corrosion_rate_mm_per_year,
            applied_stress_range_mpa=loading_stress_mpa, cycles_per_year=cyc,
            fatigue_life_no_corrosion_years=result.fatigue_life_no_corrosion_years,
            fatigue_life_with_corrosion_years=result.fatigue_life_with_corrosion_years,
            damage_ratio=result.damage_ratio, governing_mode=result.governing_mode,
            recommended_inspection_days=result.recommended_inspection_days,
            remaining_crack_growth_life_cycles=result.remaining_crack_growth_life_cycles,
        )
    except Exception as exc:
        logger.warning("Corrosion-fatigue assessment failed: %s", exc)
        return None


def _compute_coating_assessment(
    coating_type: str | None, coating_age_years: float | None, coating_dft_um: float | None,
    temperature_c: float, relative_humidity_pct: float, chloride_ppm: float, uv_index: float,
    substrate_corrosion_rate: float,
) -> tuple[CoatingAssessmentResult | None, CoatingResultModel | None]:
    if not coating_type:
        return None, None
    try:
        assessment = assess_coating_condition(coating_type, age_years=coating_age_years or 0.0,
            applied_dft_um=coating_dft_um, exposure_condition="exterior_severe",
            uv_index=uv_index or 5.0, temperature_c=temperature_c,
            relative_humidity_pct=relative_humidity_pct, chloride_ppm=chloride_ppm,
            substrate_corrosion_rate_mm_per_year=substrate_corrosion_rate)
        model = CoatingResultModel(
            coating_type=assessment.coating_type.value if hasattr(assessment.coating_type, 'value') else str(assessment.coating_type),
            coating_name=assessment.coating_name, applied_dft_um=assessment.applied_dft_um,
            age_years=assessment.age_years,
            condition=assessment.condition.value if hasattr(assessment.condition, 'value') else str(assessment.condition),
            remaining_life_years=assessment.remaining_life_years, degradation_pct=assessment.degradation_pct,
            estimated_corrosion_beneath_mm=assessment.estimated_corrosion_beneath_mm,
            time_to_first_maintenance_years=assessment.time_to_first_maintenance_years,
            failure_mode=assessment.failure_mode, severity=assessment.severity,
            recommendations=assessment.recommendations)
        return assessment, model
    except Exception as exc:
        logger.warning("Coating assessment failed: %s", exc)
        return None, None


# ── Main service ─────────────────────────────────────────────────────


class SimulationService:
    """Coordinates scientific algorithms for corrosion simulation pipelines."""

    def __init__(self) -> None:
        self.settings = get_settings()
        # LRU dict cache for environmental severity (bounded to prevent memory leak)
        self._severity_cache: dict[int, tuple[float, str, dict, "RegionCalibrationPack"]] = {}

    def _compute_severity_cached(
        self, env_input, uv_index, mic_activity, soil_resistivity, asset_type, region_hint
    ):
        key = hash((env_input.model_dump_json(), uv_index, mic_activity, soil_resistivity, asset_type, region_hint))
        if key in self._severity_cache:
            return self._severity_cache[key]
        # Evict oldest entries when cache exceeds limit
        if len(self._severity_cache) >= 256:
            self._severity_cache.clear()
        result = calculate_environmental_severity(env_input, uv_index=uv_index, mic_activity=mic_activity,
            soil_resistivity_ohm_cm=soil_resistivity, asset_type=asset_type, region_hint=region_hint)
        self._severity_cache[key] = result
        return result

    def run_simulation(
        self,
        payload: SimulationRequest,
        construction_material_key: str | None = None,
        retry_attempts: int = 0,
    ) -> SimulationResult:
        """Execute the full simulation pipeline with all integrated modules."""
        asset_profile = get_asset_profile(payload.asset_type)
        material_profile = get_material_calibration(payload.material.name, payload.material.alloy_group)

        # ── Environmental severity ──────────────────────────────────────
        severity_score, severity_rationale, multipliers, region_pack = self._compute_severity_cached(
            payload.environment, payload.uv_index, payload.mic_activity,
            payload.soil_resistivity_ohm_cm, payload.asset_type, payload.region,
        )
        environment_risk = EnvironmentRiskResult(
            risk_score=severity_score, risk_band=classify_environment_band(severity_score),
            rationale=severity_rationale,
        )

        # ── Corrosion rates ─────────────────────────────────────────────
        corrosion_rate, design_corrosion_rate = compute_corrosion_rates(
            material=material_profile, multipliers=multipliers, asset_profile=asset_profile,
            region_pack=region_pack, compliance_standard=payload.compliance_standard,
            criticality=payload.criticality, construction_material_key=construction_material_key,
            input_data=payload.environment,
        )

        # ── Phase 8.1: Advanced Physics — ToW modulation ────────────────
        tow = compute_time_of_wetness(
            temperature_c=payload.environment.temperature_c,
            relative_humidity_pct=payload.environment.relative_humidity_pct,
            annual_rainfall_mm=1200.0,
        )
        logger.info("ToW: %.0f h/yr (class %s) ×%.2f — %s",
                     tow.tow_hours_per_year, tow.tow_class, tow.corrosion_acceleration_factor, tow.description)
        corrosion_rate *= tow.corrosion_acceleration_factor
        design_corrosion_rate *= tow.corrosion_acceleration_factor
        severity_rationale += f" | ToW={tow.tow_hours_per_year:.0f}h/yr ({tow.tow_class})"

        # ── Phase 8.1: Advanced Physics — Microclimate zone ────────────
        microclimate_zone = getattr(payload, 'microclimate_zone', None) or "atmospheric"
        adjusted_rate, zone_rationale = apply_microclimate_factor(
            corrosion_rate, zone=microclimate_zone, has_cathodic_protection=False,
        )
        logger.info("Microclimate: %s → %.4f mm/yr", microclimate_zone, adjusted_rate)
        corrosion_rate = adjusted_rate
        severity_rationale += f" | Zone={microclimate_zone}"

        # ── Phase 8.1: Advanced Physics — Pitting assessment ────────────
        pitting = assess_pitting_corrosion(
            uniform_rate_mm_per_year=corrosion_rate, chloride_ppm=payload.environment.chloride_ppm,
            material_type=construction_material_key or "carbon_steel",
            exposure_years=max(1, payload.exposure_time_hours / HOURS_PER_YEAR),
            surface_area_m2=payload.exposed_area_m2,
        )
        logger.info("Pitting: factor=%.2f, max_depth=%.4fmm, severity=%s",
                     pitting.pitting_factor, pitting.max_pit_depth_mm, pitting.pitting_severity)

        # ── Phase 8.1: Advanced Physics — Bayesian uncertainty ──────────
        bayesian_rate = compute_bayesian_uncertainty(
            metric_name="corrosion_rate", observed_value=corrosion_rate,
            prior_mean=corrosion_rate * 0.9, prior_std=corrosion_rate * 0.3,
            observation_noise_std=corrosion_rate * 0.1, effective_n=10,
        )
        bayesian_life = compute_bayesian_uncertainty(
            metric_name="estimated_lifespan", observed_value=12.0 / max(corrosion_rate, 1e-10),
            prior_mean=50.0, prior_std=15.0, observation_noise_std=5.0, effective_n=8,
        )

        # Phase 3.4: Corrosion-fatigue interaction
        fatigue_result = _assess_corrosion_fatigue(
            material_key=payload.material.name, corrosion_rate_mm_per_year=corrosion_rate,
            loading_stress_mpa=payload.loading_stress_mpa,
            cycles_per_year=payload.fatigue_cycles_per_year,
            initial_thickness_mm=asset_profile.initial_thickness_mm,
        )

        # Phase 3.3: Galvanic corrosion assessment
        galvanic_domain, galvanic_result = _build_galvanic_assessment(
            asset_key=asset_profile.key, enable=payload.enable_galvanic_assessment,
        )
        if galvanic_domain and galvanic_domain.max_acceleration_factor > 1.5:
            corrected = get_galvanic_correction_factor(galvanic_domain, corrosion_rate, is_anodic_material=True)
            if corrected > corrosion_rate:
                corrosion_rate = corrected
                design_corrosion_rate = max(design_corrosion_rate, corrosion_rate * 1.1)

        # Phase 3.5: Protective coating assessment
        coating_domain, coating_result = _compute_coating_assessment(
            coating_type=payload.coating_type, coating_age_years=payload.coating_age_years,
            coating_dft_um=payload.coating_dft_um,
            temperature_c=payload.environment.temperature_c,
            relative_humidity_pct=payload.environment.relative_humidity_pct,
            chloride_ppm=payload.environment.chloride_ppm,
            uv_index=payload.uv_index or 5.0, substrate_corrosion_rate=corrosion_rate,
        )
        if coating_domain:
            protection = compute_coating_protection_factor(coating_domain)
            corrosion_rate *= protection.effective_rate_multiplier
            design_corrosion_rate *= protection.effective_rate_multiplier

        # ── Lifespan ────────────────────────────────────────────────────
        estimated_lifespan = estimate_lifespan_years(asset_profile, design_corrosion_rate)

        if fatigue_result and fatigue_result.governing_mode in ("corrosion_fatigue", "fatigue"):
            adjusted_life = fatigue_result.fatigue_life_with_corrosion_years
            if adjusted_life < estimated_lifespan:
                estimated_lifespan = adjusted_life

        service_age_years = payload.exposure_time_hours / HOURS_PER_YEAR
        consumable_thickness_mm = max(asset_profile.initial_thickness_mm - asset_profile.minimum_safe_thickness_mm, 0.1)
        service_utilization = min(service_age_years / max(estimated_lifespan, 0.5), 2.0)
        damage_fraction = min((design_corrosion_rate * service_age_years) / consumable_thickness_mm, 2.0)

        # ── Risk score ──────────────────────────────────────────────────
        # FIXED: Removed double-counting. compute_risk_score already incorporates
        # corrosion rate and lifespan. Adding service_utilization and damage_fraction
        # (which are derived from the same rate and lifespan) caused triple-counting.
        risk_score = compute_risk_score(
            environment_severity_score=severity_score, uniform_corrosion_rate_mm_per_year=corrosion_rate,
            lifespan_years=estimated_lifespan, criticality=payload.criticality,
        )
        # Apply modest age-based adjustment (service age as % of design life)
        if estimated_lifespan > 0 and estimated_lifespan < 9999:
            age_fraction = service_age_years / estimated_lifespan
            risk_score = min(risk_score + age_fraction * 15.0, 100.0)
        risk_level = classify_failure_risk_from_score(risk_score)

        # ── Calibration confidence ──────────────────────────────────────
        calibration_confidence = compute_calibration_confidence(
            region_pack=region_pack, material=material_profile,
            severity_score=severity_score, criticality=payload.criticality,
        )

        # ── Uncertainty bands ───────────────────────────────────────────
        uncertainty = compute_uncertainty_bands(
            uniform_corrosion_rate_mm_per_year=corrosion_rate,
            design_corrosion_rate_mm_per_year=design_corrosion_rate,
            lifespan_years=estimated_lifespan, risk_score=risk_score,
            calibration_confidence=calibration_confidence, region_pack=region_pack,
            severity_score=severity_score, asset_profile=asset_profile,
        )

        def build_interval(metric_name: str) -> MetricConfidenceInterval:
            lower, upper, confidence_level = uncertainty[metric_name]
            return MetricConfidenceInterval(lower=lower, upper=upper, confidence_level=confidence_level)

        uncertainty_bands = SimulationUncertaintyBands(
            corrosion_rate_mm_per_year=build_interval("corrosion_rate_mm_per_year"),
            design_corrosion_rate_mm_per_year=build_interval("design_corrosion_rate_mm_per_year"),
            estimated_lifespan_years=build_interval("estimated_lifespan_years"),
            composite_risk_score=build_interval("composite_risk_score"),
        )

        # ── Fallback handling (Phase 2.2) ──────────────────────────────
        # When calibration confidence is low, we apply conservative (worst-case) bounds.
        # This is intentional safety engineering: the risk score is boosted to the
        # uncertainty band upper bound or the risk floor, whichever is higher, but
        # capped at 100.0. This ensures the composite score never underestimates risk
        # when the model lacks calibration data. Enterprise clients expect this
        # conservative default for safety-critical infrastructure assessments.
        fallback_applied = False
        fallback_reason: str | None = None
        if calibration_confidence < self.settings.model_confidence_fallback_threshold:
            fallback_applied = True
            fallback_reason = (
                f"Calibration confidence dropped below threshold for asset={asset_profile.key} "
                f"region={region_pack.key}; conservative bounds applied. "
                f"confidence={calibration_confidence:.3f} "
                f"threshold={self.settings.model_confidence_fallback_threshold:.3f}"
            )
            design_corrosion_rate = max(design_corrosion_rate, uncertainty_bands.design_corrosion_rate_mm_per_year.upper)
            estimated_lifespan = estimate_lifespan_years(asset_profile, design_corrosion_rate)
            risk_score = min(max(risk_score, uncertainty_bands.composite_risk_score.upper, self.settings.model_risk_floor_score), 100.0)
            risk_level = classify_failure_risk_from_score(risk_score)
            uncertainty = compute_uncertainty_bands(
                uniform_corrosion_rate_mm_per_year=corrosion_rate,
                design_corrosion_rate_mm_per_year=design_corrosion_rate,
                lifespan_years=estimated_lifespan, risk_score=risk_score,
                calibration_confidence=calibration_confidence, region_pack=region_pack,
                severity_score=severity_score, asset_profile=asset_profile,
            )
            uncertainty_bands = SimulationUncertaintyBands(
                corrosion_rate_mm_per_year=build_interval("corrosion_rate_mm_per_year"),
                design_corrosion_rate_mm_per_year=build_interval("design_corrosion_rate_mm_per_year"),
                estimated_lifespan_years=build_interval("estimated_lifespan_years"),
                composite_risk_score=build_interval("composite_risk_score"),
            )

        # ── Phase 3.2: Climate-adaptive ISO 9224 ───────────────────────
        climate_adaptive = _compute_climate_adaptive_degradation(
            severity_score=severity_score, temperature_c=payload.environment.temperature_c,
            relative_humidity_pct=payload.environment.relative_humidity_pct,
            chloride_ppm=payload.environment.chloride_ppm,
            uv_index=payload.uv_index or 5.0, region_pack=region_pack,
        )

        # ── Phase 8.1: Advanced Physics — Crevice susceptibility ────────
        crevice = compute_crevice_susceptibility(
            material_a=construction_material_key or "carbon_steel",
            material_b="stainless_304",
            gap_width_mm=0.1,
            chloride_ppm=payload.environment.chloride_ppm,
        )
        logger.info("Crevice: score=%.1f severity=%s",
                     crevice["susceptibility_score"], crevice["severity"])

        # ── Phase 8.1: Advanced Physics — Corrosion allowance optimizer ─
        if corrosion_rate > 0:
            allowance = optimize_corrosion_allowance(
                corrosion_rate_mm_per_year=corrosion_rate,
                design_life_years=estimated_lifespan,
            )
        else:
            allowance = None
        if allowance:
            logger.info("Optimal allowance: %.2f mm, NPV: $%.0f",
                         allowance.optimal_allowance_mm, allowance.net_present_value_usd)

        # ── PHASE 9: New Industry-Grade Assessments ─────────────────────

        # SCC/HIC Screening (NACE MR0175/ISO 15156)
        scc_report = None
        try:
            scc_report = screen_stress_corrosion(
                material_key=construction_material_key or "carbon_steel",
                temperature_c=payload.environment.temperature_c,
                chloride_ppm=payload.environment.chloride_ppm,
                exposure_years=service_age_years,
            )
            if scc_report.has_critical_warnings:
                logger.warning("SCC/HIC CRITICAL: %s", '; '.join(scc_report.warnings[:3]))
                # Escalate risk if SCC is critical
                if risk_level not in ("critical",):
                    risk_score = min(risk_score + 15.0, 100.0)
                    risk_level = classify_failure_risk_from_score(risk_score)
        except Exception as exc:
            logger.warning("SCC/HIC screening failed: %s", exc)

        # Soil Corrosivity (NACE SP0169) — for buried assets
        soil_result = None
        try:
            soil_input = SoilCorrosivityInput(
                resistivity_ohm_cm=payload.soil_resistivity_ohm_cm or 5000.0,
                ph=payload.environment.ph,
                moisture_pct=40.0 if payload.environment.relative_humidity_pct > 70 else 25.0,
                chloride_ppm=payload.environment.chloride_ppm,
                temperature_c=payload.environment.temperature_c,
            )
            if asset_profile.buried or payload.microclimate_zone in ("buried",):
                soil_result = assess_soil_corrosivity(soil_input)
                logger.info("Soil: category=%s, rate=%.4f mm/yr", soil_result.category.value,
                            soil_result.estimated_corrosion_rate_mm_per_year)
        except Exception as exc:
            logger.warning("Soil corrosivity assessment failed: %s", exc)

        # Concrete Chloride Ingress — for RC structures
        concrete_result = None
        try:
            is_concrete = any(k in (construction_material_key or "").lower()
                             for k in ("concrete", "cement", "m20", "m30", "m40", "marine"))
            if is_concrete:
                # Derive concrete grade from material key (e.g. 'm30_concrete' -> 'M30')
                _mat_key_lower = (construction_material_key or "m30_concrete").lower()
                _concrete_grade = "M30"  # default
                for _grade in ("M60", "M50", "M40", "M35", "M30", "M25", "M20", "M15"):
                    if _grade.lower() in _mat_key_lower or _grade.lower().replace("m", "") in _mat_key_lower:
                        _concrete_grade = _grade
                        break
                if "marine" in _mat_key_lower:
                    _concrete_grade = "M35"
                # Derive cement type from material key
                _cement_type = "opc"  # default
                if "ppc" in _mat_key_lower or "fly_ash" in _mat_key_lower:
                    _cement_type = "ppc"
                elif "psc" in _mat_key_lower or ("slag" in _mat_key_lower and "ggbfs" not in _mat_key_lower):
                    _cement_type = "psc"
                elif "ggbfs" in _mat_key_lower:
                    _cement_type = "ggbfs"  # Ground granulated blast furnace slag
                elif "silica_fume" in _mat_key_lower or "sf" in _mat_key_lower:
                    _cement_type = "silica_fume"
                elif "marine" in _mat_key_lower:
                    _cement_type = "psc"  # Marine concrete typically uses PSC
                conc_input = ChlorideIngressInput(
                    concrete_grade=_concrete_grade,
                    w_c_ratio=_derive_wc_ratio(construction_material_key or "m30_concrete"),
                    cement_type=_cement_type,
                    cover_depth_mm=payload.initial_wall_thickness_mm or 40.0,
                    exposure_class=ExposureClass.XS3 if payload.environment.chloride_ppm > 100 else ExposureClass.XS1,
                    surface_chloride_pct=_surface_chloride_concentration(
                    exposure_class=ExposureClass.XS2 if payload.environment.chloride_ppm > 50 else ExposureClass.XD1,
                    concrete_grade="M30",  # default; overridden per-material in the chloride model
                ),  # ISO 9223 S-class adjusted for humidity
                    temperature_c=payload.environment.temperature_c,
                    relative_humidity_pct=payload.environment.relative_humidity_pct,
                    structure_age_years=service_age_years,
                    design_life_years=estimated_lifespan if estimated_lifespan < 9999 else 50.0,
                )
                concrete_result = assess_chloride_ingress(conc_input)
                logger.info("Concrete Cl-: t_init=%.0f yrs, passes=%s",
                            concrete_result.time_to_initiation_years, concrete_result.passes_design_life)
        except Exception as exc:
            logger.warning("Concrete chloride ingress assessment failed: %s", exc)

        # Cathodic Protection Design — for buried/submerged assets
        cp_design = None
        try:
            if asset_profile.buried or payload.microclimate_zone in ("submerged", "tidal", "splash"):
                stype = StructureType.PIPELINE if "pipeline" in (asset_profile.key or "") else StructureType.GENERIC
                cp_input = CPDesignInput(
                    structure_type=stype,
                    steel_surface_area_m2=payload.exposed_area_m2,
                    design_current_density_ma_m2=10.0,
                    design_life_years=min(estimated_lifespan, 50.0),
                    soil_resistivity_ohm_cm=payload.soil_resistivity_ohm_cm or 5000.0,
                    is_marine=payload.environment.chloride_ppm > 200,
                )
                cp_design = design_sacrificial_anode_cp(cp_input)
                logger.info("CP design: %d anodes, %.0f kg, life %.1f yrs",
                            cp_design.number_of_anodes, cp_design.total_anode_mass_kg, cp_design.anode_life_years)
        except Exception as exc:
            logger.warning("CP design failed: %s", exc)

        # Erosion-Corrosion / FAC — only for assets with fluid flow
        ec_result = None
        _has_flow = any(k in (asset_profile.key or "").lower() for k in (
            "pipeline", "vessel", "hull", "ship", "tank", "offshore",
            "cooling", "water_treatment", "port",
        )) or (payload.flow_velocity_ms or 0) > 0
        if _has_flow:
            try:
                ec_input = ErosionCorrosionInput(
                    velocity_ms=payload.flow_velocity_ms or 5.0,
                    pipe_id_mm=payload.pipe_id_mm or 100.0,
                    temperature_c=payload.environment.temperature_c,
                    ph=payload.environment.ph,
                    dissolved_oxygen_ppb=payload.dissolved_oxygen_ppb or 100.0,
                    co2_partial_pressure_bar=payload.co2_partial_pressure_bar or 0.0,
                    pipe_material=construction_material_key or "carbon_steel",
                )
                ec_result = assess_erosion_corrosion(ec_input)
                if ec_result.combined_rate_mm_per_year > corrosion_rate * 0.5:
                    logger.info("E/C: combined=%.4f mm/yr exceeds base corrosion", ec_result.combined_rate_mm_per_year)
                    corrosion_rate = max(corrosion_rate, ec_result.combined_rate_mm_per_year)
                    design_corrosion_rate = max(design_corrosion_rate, corrosion_rate * 1.1)
            except Exception as exc:
                logger.warning("Erosion-corrosion assessment failed: %s", exc)

        # Reliability-Based Assessment (Probability of Failure)
        reliability = None
        try:
            # Map material calibration to approximate yield strength (MPa)
            mat_yield_map = {
                'carbon_steel': 250.0, 'stainless_304': 205.0, 'stainless_316': 210.0,
                'duplex_2205': 450.0, 'aluminum_6061': 276.0, 'aluminum_5083': 228.0,
                'copper_nickel_9010': 125.0, 'nickel_inconel_625': 414.0,
                'titanium_grade_2': 275.0, 'galvanized_steel': 250.0,
                'weathering_steel': 345.0, 'cast_iron': 200.0, 'ferrous': 250.0,
            }
            mat_key = construction_material_key or material_profile.key or 'carbon_steel'
            nominal_strength = mat_yield_map.get(mat_key, 250.0)
            rel_input = ReliabilityInput(
                nominal_resistance_mpa=nominal_strength,
                corrosion_rate_mm_per_year=corrosion_rate,
                initial_wall_thickness_mm=asset_profile.initial_thickness_mm,
                minimum_wall_thickness_mm=asset_profile.minimum_safe_thickness_mm,
                current_age_years=service_age_years,
                design_life_years=min(estimated_lifespan, 100.0) if estimated_lifespan < 9999 else 50.0,
                target_reliability_class="RC3" if payload.criticality == "mission_critical" else "RC2",
            )
            reliability = assess_reliability(rel_input)
            logger.info("Reliability: β=%.2f, PoF=%.2e, meets=%s",
                        reliability.reliability_index_beta, reliability.probability_of_failure, reliability.meets_target)
        except Exception as exc:
            logger.warning("Reliability assessment failed: %s", exc)

        # ── Recommendations ─────────────────────────────────────────────
        recommendation = prevention_recommendation(
            risk_level=risk_level, asset_key=asset_profile.key,
            corrosion_rate_mm_per_year=corrosion_rate, composite_risk_score=risk_score,
            estimated_lifespan_years=estimated_lifespan,
        )
        operator_guidance_list = operational_guidance(risk_level, asset_key=asset_profile.key, fallback_applied=fallback_applied)

        if galvanic_result and galvanic_result.overall_severity in ("high", "severe"):
            operator_guidance_list.append(
                f"Galvanic: {galvanic_result.overall_severity.upper()} coupling detected. "
                f"Anode: {galvanic_result.dominant_anode}, Cathode: {galvanic_result.dominant_cathode}. Consider electrical isolation."
            )
        if coating_result and coating_result.severity in ("critical", "high"):
            operator_guidance_list.append(
                f"Coating: {coating_result.condition.upper()} condition. "
                f"{coating_result.remaining_life_years:.1f} years remaining. "
                f"Plan recoating within {coating_result.time_to_first_maintenance_years:.0f} years."
            )

        if fallback_applied:
            recommendation = (
                f"{recommendation} Conservative confidence bounds were applied for "
                f"{asset_profile.key} in {region_pack.label}; verify the next inspection "
                f"cycle against the uncertainty band before acting."
            )

        # Add SCC/HIC warnings to guidance
        if scc_report and scc_report.has_critical_warnings:
            for w in scc_report.warnings[:3]:
                operator_guidance_list.append(w)
            for r in scc_report.recommendations[:2]:
                operator_guidance_list.append(r)

        # Add soil corrosivity guidance
        if soil_result and soil_result.category.value in ("D", "E"):
            operator_guidance_list.append(
                f"Soil: Category {soil_result.category.value} ({soil_result.dominant_factor}). "
                f"Estimated rate: {soil_result.estimated_corrosion_rate_mm_per_year:.4f} mm/yr."
            )

        # Add concrete chloride guidance
        if concrete_result and not concrete_result.passes_design_life:
            operator_guidance_list.append(
                f"Concrete: Chloride ingress FAILS design life. "
                f"Time to initiation: {concrete_result.time_to_initiation_years:.0f} years "
                f"(target: {concrete_result.cover_depth_mm:.0f} mm cover)."
            )

        # Add CP guidance
        if cp_design and cp_design.anode_life_years < estimated_lifespan * 0.8:
            operator_guidance_list.append(
                f"CP: Anode life ({cp_design.anode_life_years:.1f} yr) shorter than structure life. "
                f"Redesign with {cp_design.number_of_anodes * 2} anodes or larger units."
            )

        # Add E/C guidance
        if ec_result and not ec_result.is_within_safe_velocity:
            operator_guidance_list.append(
                f"E/C: Flow velocity ({ec_result.description}) — reduce velocity or upgrade alloy."
            )

        # Add reliability guidance
        if reliability and not reliability.meets_target:
            operator_guidance_list.append(
                f"Reliability: β={reliability.reliability_index_beta:.2f} below target. "
                f"PoF={reliability.probability_of_failure:.2e}. Upgrade CP or reduce corrosion rate."
            )

        recalibration_due_by = datetime.now(timezone.utc) + timedelta(days=self.settings.recalibration_cadence_days)

        return SimulationResult(
            environment_risk=environment_risk,
            corrosion_rate_mm_per_year=corrosion_rate,
            design_corrosion_rate_mm_per_year=design_corrosion_rate,
            composite_risk_score=risk_score,
            estimated_lifespan_years=estimated_lifespan,
            risk_classification=risk_level,
            recommendation_summary=recommendation,
            model_version=GLOBAL_CORROSION_MODEL_VERSION,
            asset_profile=asset_profile.key, region_key=region_pack.key, region_name=region_pack.label,
            initial_thickness_mm=asset_profile.initial_thickness_mm,
            minimum_safe_thickness_mm=asset_profile.minimum_safe_thickness_mm,
            service_age_years=service_age_years, service_utilization=service_utilization,
            calibration_confidence=calibration_confidence, uncertainty_bands=uncertainty_bands,
            operator_guidance=operator_guidance_list,
            fallback_applied=fallback_applied, fallback_reason=fallback_reason,
            recalibration_due_by=recalibration_due_by,
            climate_adaptive_degradation=climate_adaptive,
            galvanic_assessment=galvanic_result,
            corrosion_fatigue_assessment=fatigue_result,
            coating_assessment=coating_result,
            # Phase 8.1 - Advanced Physics
            pitting_assessment={
                "pitting_factor": pitting.pitting_factor,
                "max_pit_depth_mm": pitting.max_pit_depth_mm,
                "pit_density_per_m2": pitting.pit_density_per_m2,
                "probability_exceedance_1mm": pitting.probability_exceedance_1mm,
                "probability_exceedance_3mm": pitting.probability_exceedance_3mm,
                "pitting_severity": pitting.pitting_severity,
                "description": pitting.description,
            } if pitting else None,
            bayesian_uncertainty_rate={
                "posterior_mean": bayesian_rate.posterior_mean,
                "posterior_std": bayesian_rate.posterior_std,
                "credible_interval_90pct": list(bayesian_rate.credible_interval_90pct),
                "credible_interval_99pct": list(bayesian_rate.credible_interval_99pct),
            } if bayesian_rate else None,
            bayesian_uncertainty_lifespan={
                "posterior_mean": bayesian_life.posterior_mean,
                "posterior_std": bayesian_life.posterior_std,
                "credible_interval_90pct": list(bayesian_life.credible_interval_90pct),
                "credible_interval_99pct": list(bayesian_life.credible_interval_99pct),
            } if bayesian_life else None,
            microclimate_zone=microclimate_zone,
            optimal_allowance_mm=allowance.optimal_allowance_mm if allowance else None,
            lifecycle_cost_usd=allowance.net_present_value_usd if allowance else None,
            crevice_susceptibility=crevice,
            # Phase 9 - Industry-Grade Assessment Results
            scc_hic_screening=self._build_scc_model(scc_report) if scc_report else None,
            soil_corrosivity=self._build_soil_model(soil_result) if soil_result else None,
            concrete_chloride=self._build_concrete_model(concrete_result) if concrete_result else None,
            cathodic_protection=self._build_cp_model(cp_design) if cp_design else None,
            erosion_corrosion=self._build_ec_model(ec_result) if ec_result else None,
            reliability_assessment=self._build_reliability_model(reliability) if reliability else None,
            co2_h2s_corrosion=self._build_co2h2s_model(
                construction_material_key or "carbon_steel",
                payload.environment.temperature_c,
                payload.environment.chloride_ppm,
                co2_partial_pressure_bar=getattr(payload, 'co2_partial_pressure_bar', 0.0) or 0.0,
                h2s_partial_pressure_bar=getattr(payload, 'h2s_partial_pressure_bar', 0.0) or 0.0,
            ),
            retry_attempts_made=retry_attempts, fallback_triggered=fallback_applied,
        )

    @staticmethod
    def _build_scc_model(scc_report) -> SCCScreeningReportModel:
        """Convert domain SCC report to Pydantic model."""
        try:
            results = []
            for r in scc_report.results:
                results.append(SCCScreeningResultModel(
                    material=r.material,
                    mechanism=r.mechanism.value if hasattr(r.mechanism, 'value') else str(r.mechanism),
                    severity=r.severity.value if hasattr(r.severity, 'value') else str(r.severity),
                    threshold_temperature_c=r.threshold_temperature_c,
                    threshold_h2s_partial_pressure_mpa=r.threshold_h2s_partial_pressure_mpa,
                    threshold_chloride_ppm=r.threshold_chloride_ppm,
                    description=r.description, mitigations=r.mitigations,
                    requires_detailed_assessment=r.requires_detailed_assessment, reference=r.reference,
                ))
            mechanisms = []
            for r in results:
                mech = r.mechanism if isinstance(r.mechanism, str) else r.mechanism.value
                if mech != "no_scc_risk" and mech not in mechanisms:
                    mechanisms.append(mech)
            return SCCScreeningReportModel(
                results=results, warnings=scc_report.warnings,
                recommendations=scc_report.recommendations, has_critical_warnings=scc_report.has_critical_warnings,
                applicable_mechanisms=mechanisms,
            )
        except Exception as exc:
            logger.warning("SCC model conversion failed: %s", exc, exc_info=True)
            return SCCScreeningReportModel()

    @staticmethod
    def _build_soil_model(soil_result) -> SoilCorrosivityResultModel:
        """Convert domain soil result to Pydantic model."""
        try:
            return SoilCorrosivityResultModel(
                category=soil_result.category.value if hasattr(soil_result.category, 'value') else str(soil_result.category),
                score=soil_result.score, dominant_factor=soil_result.dominant_factor,
                estimated_corrosion_rate_mm_per_year=soil_result.estimated_corrosion_rate_mm_per_year,
                anode_recommendation=soil_result.anode_recommendation, description=soil_result.description,
                mitigation_measures=soil_result.mitigation_measures,
            )
        except Exception as exc:
            logger.warning("Soil model conversion failed: %s", exc, exc_info=True)
            return SoilCorrosivityResultModel()

    @staticmethod
    def _build_concrete_model(conc_result) -> ConcreteChlorideResultModel:
        """Convert domain concrete result to Pydantic model."""
        try:
            return ConcreteChlorideResultModel(
                time_to_initiation_years=conc_result.time_to_initiation_years,
                chloride_diffusivity_m2_per_s=conc_result.effective_diffusion_coeff_m2_per_s,
                surface_chloride_pct=conc_result.surface_chloride_pct,
                chloride_at_rebar_pct=conc_result.chloride_at_rebar_pct,
                cover_depth_mm=conc_result.cover_depth_mm, design_life_years=conc_result.time_to_initiation_years,
                passes_design_life=conc_result.passes_design_life, description=conc_result.description,
                recommendations=[],
            )
        except Exception as exc:
            logger.warning("Concrete model conversion failed: %s", exc, exc_info=True)
            return ConcreteChlorideResultModel()

    @staticmethod
    def _build_cp_model(cp_design) -> CPDesignResultModel:
        """Convert domain CP result to Pydantic model."""
        try:
            return CPDesignResultModel(
                number_of_anodes=cp_design.number_of_anodes, total_anode_mass_kg=cp_design.total_anode_mass_kg,
                anode_type=cp_design.anode_type.value if hasattr(cp_design.anode_type, 'value') else str(cp_design.anode_type),
                anode_life_years=cp_design.anode_life_years,
                current_output_per_anode_a=cp_design.current_output_per_anode_a,
                protection_current_a=cp_design.protection_current_a,
                structure_potential_v=cp_design.structure_potential_v, description=cp_design.description,
                recommendations=cp_design.recommendations,
            )
        except Exception as exc:
            logger.warning("CP model conversion failed: %s", exc, exc_info=True)
            return CPDesignResultModel()

    @staticmethod
    def _build_ec_model(ec_result) -> ErosionCorrosionResultModel:
        """Convert domain E/C result to Pydantic model."""
        try:
            return ErosionCorrosionResultModel(
                mechanical_rate_mm_per_year=ec_result.erosion_rate_mm_per_year,
                electrochemical_rate_mm_per_year=ec_result.corrosion_rate_mm_per_year,
                combined_rate_mm_per_year=ec_result.combined_rate_mm_per_year,
                flow_regime=ec_result.flow_regime, is_within_safe_velocity=ec_result.is_within_safe_velocity,
                critical_velocity_ms=ec_result.critical_velocity_ms, description=ec_result.description,
                recommendations=ec_result.recommendations,
            )
        except Exception as exc:
            logger.warning("E/C model conversion failed: %s", exc, exc_info=True)
            return ErosionCorrosionResultModel()

    @staticmethod
    def _build_reliability_model(rel_result) -> ReliabilityResultModel:
        """Convert domain reliability result to Pydantic model."""
        # Map reliability class enum to target beta
        target_beta_map = {"RC1": 3.1, "RC2": 3.8, "RC3": 4.3, "RC4": 4.7}
        rc_value = rel_result.reliability_class.value if hasattr(rel_result.reliability_class, 'value') else str(rel_result.reliability_class)
        target_beta = max(target_beta_map.get(rc_value, 3.8), 0.01)  # Guard against division-by-zero
        # Use remaining_wall_thickness_mm and corrosion_loss_mm for better estimate
        remaining_wall = getattr(rel_result, 'remaining_wall_thickness_mm', 12.0)
        corrosion_loss = getattr(rel_result, 'corrosion_loss_mm', 0.0)
        if corrosion_loss > 0 and remaining_wall > 0:
            # Estimate remaining life from FORM beta.
            # Negative beta = already failed → remaining life = 0.
            remaining_life = max(0.0, 50.0 * (rel_result.reliability_index_beta / target_beta))
        else:
            remaining_life = max(0.0, 50.0) if rel_result.reliability_index_beta >= 0 else 0.0

        # Ensure beta/Pf consistency using normal CDF approximation.
        # Pf = Φ(-β) = 0.5 * erfc(-β / √2). Recalculate if upstream is inconsistent.
        beta = rel_result.reliability_index_beta
        pf_from_beta = 0.5 * math.erfc(-beta / math.sqrt(2.0))
        pf = max(0.0, min(1.0, pf_from_beta))  # Always derive from beta for consistency

        # Clamp remaining_life_years to valid [0, 100] range
        remaining_life = max(0.0, min(remaining_life, 100.0))

        return ReliabilityResultModel(
            reliability_index_beta=rel_result.reliability_index_beta,
            probability_of_failure=pf,
            target_reliability_index=target_beta,
            target_reliability_class=rc_value,
            meets_target=rel_result.meets_target,
            remaining_life_years=remaining_life,
            margin_to_target=rel_result.reliability_index_beta - target_beta,
            description=rel_result.description,
            recommendations=rel_result.recommendations,
        )

    @staticmethod
    def _build_co2h2s_model(material_key: str, temperature_c: float, chloride_ppm: float,
                           co2_partial_pressure_bar: float = 0.0, h2s_partial_pressure_bar: float = 0.0) -> CO2H2SCorrosionResultModel:  # noqa: E501
        """Run CO2/H2S corrosion assessment and convert to Pydantic model.
        
        Only runs the full assessment if CO2 or H2S partial pressures are provided.
        Returns a zero-rate model if no data is available.
        """
        # Skip full assessment if no CO2/H2S data provided
        if co2_partial_pressure_bar <= 0 and h2s_partial_pressure_bar <= 0:
            return CO2H2SCorrosionResultModel(
                co2_corrosion_rate_mm_per_year=0.0,
                h2s_corrosion_rate_mm_per_year=0.0,
                combined_rate_mm_per_year=0.0,
                regime="none",
                requires_sour_service_alloy=False,
                description="No CO2/H2S data provided — sweet/sour assessment not applicable.",
                recommendations=[],
            )
        try:
            result = assess_sweet_sour_corrosion(
                temperature_c=temperature_c,
                co2_partial_pressure_bar=co2_partial_pressure_bar,
                h2s_partial_pressure_bar=h2s_partial_pressure_bar,
            )
            # Extract rates from nested results
            co2_rate = result.co2_result.corrosion_rate_mm_per_year if result.co2_result else 0.0
            h2s_rate = result.h2s_result.corrosion_rate_mm_per_year if result.h2s_result else 0.0
            return CO2H2SCorrosionResultModel(
                co2_corrosion_rate_mm_per_year=co2_rate,
                h2s_corrosion_rate_mm_per_year=h2s_rate,
                combined_rate_mm_per_year=result.combined_rate_mm_per_year,
                regime=result.dominant_mechanism,
                requires_sour_service_alloy=h2s_partial_pressure_bar >= 0.003,
                description=f"Sweet/sour assessment: CO2={co2_rate:.4f}, H2S={h2s_rate:.4f}, combined={result.combined_rate_mm_per_year:.4f} mm/yr",
                recommendations=result.recommendations,
            )
        except Exception as exc:
            logger.warning("CO2/H2S assessment failed: %s", exc, exc_info=True)
            return CO2H2SCorrosionResultModel(
                co2_corrosion_rate_mm_per_year=0.0,
                h2s_corrosion_rate_mm_per_year=0.0,
                combined_rate_mm_per_year=0.0,
                regime="error",
                requires_sour_service_alloy=False,
                description=f"CO2/H2S assessment failed: {exc}",
                recommendations=["Manual CO2/H2S corrosion assessment recommended."],
            )


# Water-cement ratio mapping by concrete grade (per IS 456:2000 & ACI 211)
GRADE_TO_WC_RATIO: dict[str, float] = {
    "m15": 0.60, "m20": 0.55, "m25": 0.50, "m30": 0.45,
    "m35": 0.42, "m40": 0.40, "m50": 0.35, "m60": 0.32,
    "marine": 0.38, "prestressed": 0.38,
    "ggbfs": 0.38,  # GGBFS concrete typically uses lower w/c
    "silica_fume": 0.35,  # Silica fume concrete uses very low w/c
}


def _derive_wc_ratio(concrete_material_key: str) -> float:
    """Derive w/c ratio from concrete material key.

    Uses the material key (e.g. 'm30_concrete') to look up the standard
    water-cement ratio per IS 456:2000 Table 5 and ACI 211.
    Falls back to 0.45 (M30 equivalent) for unknown grades.
    """
    key_lower = concrete_material_key.lower().strip()
    for grade, wc in GRADE_TO_WC_RATIO.items():
        if grade in key_lower:
            return wc
    return 0.45  # Default: M30 equivalent


# Module-level singleton for backward compatibility
simulation_service = SimulationService()
