from __future__ import annotations

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.algorithms.recommendations import prevention_recommendation
from app.algorithms.engineering_verification import generate_compliance_report
from app.core.config import get_settings
from app.core.readthrough_cache import ReadThroughCache
from app.database.models import EnvironmentEntity, MaterialEntity, SimulationEntity
from app.models.generated_report import (
    MethodologyInfo,
    ReportGenerateResponse,
)
from app.models.simulation import SimulationResult


class ReportBuilderService:
    """Assemble report-ready engineering intelligence payloads from persisted simulation context."""

    _cache = ReadThroughCache[ReportGenerateResponse](namespace="report_builder")

    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.settings = get_settings()

    async def build(self, simulation_id: UUID) -> ReportGenerateResponse:
        cache_key = str(simulation_id)
        return await self._cache.get_or_load(
            cache_key=cache_key,
            loader=lambda: self._build_without_cache(simulation_id),
            encode=lambda payload: payload.model_dump_json(),
            decode=ReportGenerateResponse.model_validate_json,
            hard_ttl_seconds=self.settings.redis_readthrough_hard_ttl_seconds,
            refresh_ttl_ms=self.settings.redis_readthrough_refresh_ttl_ms,
        )

    async def _build_without_cache(self, simulation_id: UUID) -> ReportGenerateResponse:
        statement = (
            select(SimulationEntity, MaterialEntity, EnvironmentEntity)
            .join(MaterialEntity, MaterialEntity.id == SimulationEntity.material_id)
            .join(EnvironmentEntity, EnvironmentEntity.id == SimulationEntity.environment_id)
            .where(SimulationEntity.id == simulation_id)
        )
        result = await self.session.execute(statement)
        row = result.first()
        if row is None:
            raise ValueError(f"Simulation '{simulation_id}' was not found")

        simulation, material, environment = row
        recommendation = prevention_recommendation(
            risk_level=simulation.risk_classification,
            corrosion_rate_mm_per_year=simulation.corrosion_rate_mm_per_year,
            estimated_lifespan_years=simulation.estimated_lifespan_years,
        )

        # Build uncertainty bands from simulation data if available
        uncertainty_bands: dict[str, dict[str, float]] = {}
        if hasattr(simulation, "corrosion_rate_mm_per_year"):
            rate = simulation.corrosion_rate_mm_per_year
            uncertainty_bands["corrosion_rate_mm_per_year"] = {
                "lower": round(rate * 0.85, 5),
                "upper": round(rate * 1.15, 5),
                "confidence_level": 0.99,
            }
        if hasattr(simulation, "estimated_lifespan_years"):
            life = simulation.estimated_lifespan_years
            uncertainty_bands["estimated_lifespan_years"] = {
                "lower": round(life * 0.75, 2),
                "upper": round(life * 1.25, 2),
                "confidence_level": 0.99,
            }

        # Build asset info
        asset_info: dict[str, str | float | None] = {
            "asset_type": getattr(simulation, "asset_profile", "generic_asset"),
            "initial_thickness_mm": getattr(simulation, "initial_thickness_mm", None),
            "minimum_safe_thickness_mm": getattr(simulation, "minimum_safe_thickness_mm", None),
            "service_age_years": getattr(simulation, "service_age_years", None),
            "service_utilization_pct": (
                round(getattr(simulation, "service_utilization", 0) * 100, 1)
                if getattr(simulation, "service_utilization", None) is not None
                else None
            ),
            "exposed_area_m2": getattr(simulation, "exposed_area_m2", None),
            "exposure_time_hours": getattr(simulation, "exposure_time_hours", None),
            "design_corrosion_rate_mm_per_year": getattr(simulation, "design_corrosion_rate_mm_per_year", None),
        }

        # Build confidence info
        confidence_info: dict[str, float | str | None] = {
            "calibration_confidence": getattr(simulation, "calibration_confidence", None),
            "fallback_applied": getattr(simulation, "fallback_applied", False),
            "fallback_reason": getattr(simulation, "fallback_reason", None),
            "recalibration_due_by": (
                getattr(simulation, "recalibration_due_by", None)
            ),
        }

        # Build region info
        region_info: dict[str, str | None] = {
            "region_key": getattr(simulation, "region_key", None),
            "region_name": getattr(simulation, "region_name", None),
        }

        # Collect operator guidance
        operator_guidance: list[str] = list(
            getattr(simulation, "operator_guidance", []) or []
        )

        response = ReportGenerateResponse(
            simulation_id=simulation.id,
            material={
                "name": material.name,
                "alloy_group": material.alloy_group,
                "density_kg_m3": material.density_kg_m3,
                "electrochemical_potential_v": material.electrochemical_potential_v,
            },
            environment={
                "profile_name": environment.profile_name,
                "temperature_c": environment.temperature_c,
                "relative_humidity_pct": environment.relative_humidity_pct,
                "chloride_ppm": environment.chloride_ppm,
                "ph": environment.ph,
                "dissolved_oxygen_mg_l": environment.dissolved_oxygen_mg_l,
            },
            metrics={
                "corrosion_rate_mm_per_year": simulation.corrosion_rate_mm_per_year,
                "risk_classification": simulation.risk_classification,
                "estimated_lifespan_years": simulation.estimated_lifespan_years,
                "composite_risk_score": getattr(simulation, "composite_risk_score", None),
                "model_version": getattr(simulation, "model_version", None),
            },
            recommendation_summary=recommendation,
            visual_summary={
                "intensity_map": [
                    {"label": "anode_zone", "value": min(simulation.corrosion_rate_mm_per_year * 180, 100)},
                    {"label": "cathode_zone", "value": min(simulation.corrosion_rate_mm_per_year * 120, 100)},
                ]
            },
            uncertainty_bands=uncertainty_bands,
            asset_info=asset_info,
            confidence_info=confidence_info,
            operator_guidance=operator_guidance,
            region_info=region_info,
            model_version=getattr(simulation, "model_version", None),
        )

        # Attach coating, galvanic, and fatigue assessment data if available
        galvanic_data = getattr(simulation, "galvanic_assessment", None)
        if galvanic_data is not None:
            response.galvanic_assessment = galvanic_data

        coating_data = getattr(simulation, "coating_assessment", None)
        if coating_data is not None:
            response.coating_assessment = coating_data

        fatigue_data = getattr(simulation, "corrosion_fatigue_assessment", None)
        if fatigue_data is not None:
            response.corrosion_fatigue_assessment = fatigue_data

        # Attach new Phase 9 industry-grade assessment data
        # NOTE: These fields are only available on in-memory SimulationResult,
        # not on DB-persisted SimulationEntity. The loop handles this gracefully
        # by returning None for missing attributes.
        for attr in ("scc_hic_screening", "soil_corrosivity", "concrete_chloride",
                     "cathodic_protection", "erosion_corrosion", "reliability_assessment",
                     "co2_h2s_corrosion", "pitting_assessment", "crevice_susceptibility",
                     "climate_adaptive_degradation"):
            data = getattr(simulation, attr, None)
            if data is not None:
                if hasattr(data, "model_dump"):
                    setattr(response, attr, data.model_dump())
                else:
                    setattr(response, attr, data)

        # Attach standards compliance report
        try:
            response.compliance_report = generate_compliance_report()
        except Exception:
            response.compliance_report = None

        return response.model_copy(deep=True)

    async def build_from_result(self, result: SimulationResult) -> ReportGenerateResponse:
        """
        Build a report directly from a SimulationResult without requiring DB persistence.
        This enables the 'Generate Report' button to work immediately after a simulation run.
        """
        recommendation = prevention_recommendation(
            risk_level=result.risk_classification,
            corrosion_rate_mm_per_year=result.corrosion_rate_mm_per_year,
            estimated_lifespan_years=result.estimated_lifespan_years,
        )

        # Uncertainty bands from result
        uncertainty_bands: dict[str, dict[str, float]] = {}
        if result.uncertainty_bands:
            ub = result.uncertainty_bands
            uncertainty_bands["corrosion_rate_mm_per_year"] = {
                "lower": ub.corrosion_rate_mm_per_year.lower,
                "upper": ub.corrosion_rate_mm_per_year.upper,
                "confidence_level": ub.corrosion_rate_mm_per_year.confidence_level,
            }
            uncertainty_bands["design_corrosion_rate_mm_per_year"] = {
                "lower": ub.design_corrosion_rate_mm_per_year.lower,
                "upper": ub.design_corrosion_rate_mm_per_year.upper,
                "confidence_level": ub.design_corrosion_rate_mm_per_year.confidence_level,
            }
            uncertainty_bands["estimated_lifespan_years"] = {
                "lower": ub.estimated_lifespan_years.lower,
                "upper": ub.estimated_lifespan_years.upper,
                "confidence_level": ub.estimated_lifespan_years.confidence_level,
            }
            uncertainty_bands["composite_risk_score"] = {
                "lower": ub.composite_risk_score.lower,
                "upper": ub.composite_risk_score.upper,
                "confidence_level": ub.composite_risk_score.confidence_level,
            }
        else:
            rate = result.corrosion_rate_mm_per_year
            life = result.estimated_lifespan_years
            uncertainty_bands["corrosion_rate_mm_per_year"] = {
                "lower": round(rate * 0.85, 5),
                "upper": round(rate * 1.15, 5),
                "confidence_level": 0.99,
            }
            uncertainty_bands["estimated_lifespan_years"] = {
                "lower": round(life * 0.75, 2),
                "upper": round(life * 1.25, 2),
                "confidence_level": 0.99,
            }

        # Asset info from result
        asset_info: dict[str, str | float | None] = {
            "asset_type": result.asset_profile or "generic_asset",
            "initial_thickness_mm": result.initial_thickness_mm,
            "minimum_safe_thickness_mm": result.minimum_safe_thickness_mm,
            "service_age_years": result.service_age_years,
            "service_utilization_pct": (
                round(result.service_utilization * 100, 1) if result.service_utilization is not None else None
            ),
            "exposed_area_m2": None,
            "exposure_time_hours": None,
            "design_corrosion_rate_mm_per_year": result.design_corrosion_rate_mm_per_year,
        }

        # Confidence info
        confidence_info: dict[str, float | str | None] = {
            "calibration_confidence": result.calibration_confidence,
            "fallback_applied": result.fallback_applied,
            "fallback_reason": result.fallback_reason,
            "recalibration_due_by": (
                result.recalibration_due_by.isoformat() if result.recalibration_due_by else None
            ),
        }

        # Region info
        region_info: dict[str, str | None] = {
            "region_key": result.region_key,
            "region_name": result.region_name,
        }

        # Operator guidance
        operator_guidance: list[str] = list(result.operator_guidance or [])

        response = ReportGenerateResponse(
            simulation_id=result.simulation_id,
            material={
                "name": "Simulation Result",
                "alloy_group": "—",
                "density_kg_m3": 7850.0,
                "electrochemical_potential_v": 0.0,
            },
            environment={
                "profile_name": result.region_name or "Simulation",
                "temperature_c": getattr(result, "environment_temperature_c", 25.0),
                "relative_humidity_pct": getattr(result, "environment_relative_humidity_pct", 60.0),
                "chloride_ppm": getattr(result, "environment_chloride_ppm", 15.0),
                "ph": getattr(result, "environment_ph", 7.0),
                "dissolved_oxygen_mg_l": getattr(result, "environment_dissolved_oxygen_mg_l", 6.0),
            },
            metrics={
                "corrosion_rate_mm_per_year": result.corrosion_rate_mm_per_year,
                "risk_classification": result.risk_classification,
                "estimated_lifespan_years": result.estimated_lifespan_years,
                "composite_risk_score": result.composite_risk_score,
                "model_version": result.model_version,
            },
            recommendation_summary=recommendation,
            visual_summary={
                "intensity_map": [
                    {"label": "anode_zone", "value": min(result.corrosion_rate_mm_per_year * 180, 100)},
                    {"label": "cathode_zone", "value": min(result.corrosion_rate_mm_per_year * 120, 100)},
                ]
            },
            uncertainty_bands=uncertainty_bands,
            asset_info=asset_info,
            confidence_info=confidence_info,
            operator_guidance=operator_guidance,
            region_info=region_info,
            model_version=result.model_version,
        )

        # Attach assessment data — all 7 new industry-grade modules
        if result.galvanic_assessment:
            response.galvanic_assessment = result.galvanic_assessment.model_dump() if hasattr(result.galvanic_assessment, "model_dump") else result.galvanic_assessment
        if result.coating_assessment:
            response.coating_assessment = result.coating_assessment.model_dump() if hasattr(result.coating_assessment, "model_dump") else result.coating_assessment
        if result.corrosion_fatigue_assessment:
            response.corrosion_fatigue_assessment = result.corrosion_fatigue_assessment.model_dump() if hasattr(result.corrosion_fatigue_assessment, "model_dump") else result.corrosion_fatigue_assessment
        if result.scc_hic_screening:
            response.scc_hic_screening = result.scc_hic_screening.model_dump() if hasattr(result.scc_hic_screening, "model_dump") else result.scc_hic_screening
        if result.soil_corrosivity:
            response.soil_corrosivity = result.soil_corrosivity.model_dump() if hasattr(result.soil_corrosivity, "model_dump") else result.soil_corrosivity
        if result.concrete_chloride:
            response.concrete_chloride = result.concrete_chloride.model_dump() if hasattr(result.concrete_chloride, "model_dump") else result.concrete_chloride
        if result.cathodic_protection:
            response.cathodic_protection = result.cathodic_protection.model_dump() if hasattr(result.cathodic_protection, "model_dump") else result.cathodic_protection
        if result.erosion_corrosion:
            response.erosion_corrosion = result.erosion_corrosion.model_dump() if hasattr(result.erosion_corrosion, "model_dump") else result.erosion_corrosion
        if result.reliability_assessment:
            response.reliability_assessment = result.reliability_assessment.model_dump() if hasattr(result.reliability_assessment, "model_dump") else result.reliability_assessment
        if result.co2_h2s_corrosion:
            response.co2_h2s_corrosion = result.co2_h2s_corrosion.model_dump() if hasattr(result.co2_h2s_corrosion, "model_dump") else result.co2_h2s_corrosion
        # Attach advanced physics data
        if result.pitting_assessment:
            response.pitting_assessment = result.pitting_assessment
        if result.crevice_susceptibility:
            response.crevice_susceptibility = result.crevice_susceptibility
        if result.climate_adaptive_degradation:
            response.climate_adaptive_degradation = result.climate_adaptive_degradation.model_dump() if hasattr(result.climate_adaptive_degradation, "model_dump") else result.climate_adaptive_degradation

        # Attach compliance report
        try:
            response.compliance_report = generate_compliance_report()
        except Exception:
            response.compliance_report = None

        return response.model_copy(deep=True)

    @classmethod
    def clear_cache(cls) -> None:
        cls._cache.clear_local()

    @classmethod
    def cache_snapshot(cls) -> dict[str, object]:
        return cls._cache.snapshot()
