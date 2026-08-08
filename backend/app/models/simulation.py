from datetime import datetime, timezone
from uuid import UUID, uuid4

from pydantic import Field

from app.models.common import AuditMetadata, BaseDomainModel
from app.models.environment import EnvironmentInput, EnvironmentRiskResult
from app.models.material import MaterialRead


class SimulationRecordBase(BaseDomainModel):
    material_id: UUID
    environment_id: UUID
    exposed_area_m2: float = Field(gt=0)
    exposure_time_hours: float = Field(gt=0)
    corrosion_rate_mm_per_year: float = Field(ge=0)
    estimated_lifespan_years: float = Field(ge=0)
    accuracy_score: float | None = Field(default=None, ge=0, le=1)
    risk_classification: str = Field(min_length=2, max_length=40)
    version: int = Field(default=1, gt=0)


class SimulationCreate(SimulationRecordBase):
    pass


class SimulationUpdate(BaseDomainModel):
    expected_version: int = Field(gt=0)
    exposed_area_m2: float | None = Field(default=None, gt=0)
    exposure_time_hours: float | None = Field(default=None, gt=0)
    corrosion_rate_mm_per_year: float | None = Field(default=None, ge=0)
    estimated_lifespan_years: float | None = Field(default=None, ge=0)
    accuracy_score: float | None = Field(default=None, ge=0, le=1)
    risk_classification: str | None = Field(default=None, min_length=2, max_length=40)


class SimulationRead(SimulationRecordBase, AuditMetadata):
    user_id: UUID


class SimulationRequest(BaseDomainModel):
    tenant_id: UUID | None = None
    material: MaterialRead
    environment: EnvironmentInput
    exposed_area_m2: float = Field(gt=0)
    exposure_time_hours: float = Field(gt=0)
    asset_type: str | None = Field(default=None, min_length=2, max_length=120)
    compliance_standard: str | None = Field(default=None, min_length=2, max_length=80)
    criticality: str | None = Field(default=None, min_length=2, max_length=40)
    region: str | None = Field(default=None, min_length=2, max_length=80)
    uv_index: float | None = Field(default=None, ge=0, le=20)
    mic_activity: str | None = Field(default=None, min_length=2, max_length=20)
    soil_resistivity_ohm_cm: float | None = Field(default=None, gt=0)
    # New fields for Phase 3.2, 3.3, 3.5
    loading_stress_mpa: float | None = Field(default=None, ge=0, description="Structural loading stress (MPa) for corrosion-fatigue interaction")
    fatigue_cycles_per_year: float | None = Field(default=None, ge=0, description="Number of loading cycles per year for fatigue assessment")
    coating_type: str | None = Field(default=None, max_length=80, description="Protective coating type (epoxy, polyurethane, galvanizing, etc.)")
    coating_age_years: float | None = Field(default=None, ge=0, description="Age of coating since application (years)")
    coating_dft_um: float | None = Field(default=None, ge=0, description="Dry film thickness of coating (micrometers)")
    enable_galvanic_assessment: bool = Field(default=False, description="Enable galvanic corrosion assessment for multi-material assets")
    microclimate_zone: str | None = Field(default=None, description="Microclimate zone (atmospheric, buried, submerged, tidal, splash)")
    # Phase 9 - Industry-Grade Assessment Inputs
    co2_partial_pressure_bar: float | None = Field(default=None, ge=0, description="CO2 partial pressure (bar) for sweet service corrosion")
    h2s_partial_pressure_bar: float | None = Field(default=None, ge=0, description="H2S partial pressure (bar) for sour service corrosion")
    flow_velocity_ms: float | None = Field(default=None, ge=0, description="Flow velocity (m/s) for erosion-corrosion assessment")
    pipe_id_mm: float | None = Field(default=None, ge=0, description="Pipe internal diameter (mm) for E/C model")
    dissolved_oxygen_ppb: float | None = Field(default=None, ge=0, description="Dissolved oxygen (ppb) for E/C model")
    initial_wall_thickness_mm: float | None = Field(default=None, ge=0, description="Initial wall thickness (mm) for concrete chloride ingress cover")


class MetricConfidenceInterval(BaseDomainModel):
    lower: float = Field(ge=0)
    upper: float = Field(ge=0)
    confidence_level: float = Field(default=0.9, gt=0, lt=1)


class SimulationUncertaintyBands(BaseDomainModel):
    corrosion_rate_mm_per_year: MetricConfidenceInterval
    design_corrosion_rate_mm_per_year: MetricConfidenceInterval
    estimated_lifespan_years: MetricConfidenceInterval
    composite_risk_score: MetricConfidenceInterval


class GalvanicPairResultModel(BaseDomainModel):
    anode_material: str
    cathode_material: str
    potential_difference_v: float = Field(ge=0)
    area_ratio_anode_to_cathode: float = Field(ge=0)
    acceleration_factor: float = Field(ge=1.0)
    severity: str
    description: str


class GalvanicResultModel(BaseDomainModel):
    pairs: list[GalvanicPairResultModel] = Field(default_factory=list)
    overall_severity: str = "negligible"
    dominant_anode: str | None = None
    dominant_cathode: str | None = None
    max_acceleration_factor: float = Field(default=1.0, ge=1.0)
    recommendations: list[str] = Field(default_factory=list)


class CoatingResultModel(BaseDomainModel):
    coating_type: str
    coating_name: str
    applied_dft_um: float = Field(ge=0)
    age_years: float = Field(ge=0)
    condition: str
    remaining_life_years: float = Field(ge=0)
    degradation_pct: float = Field(ge=0, le=100)
    estimated_corrosion_beneath_mm: float = Field(ge=0)
    time_to_first_maintenance_years: float = Field(ge=0)
    failure_mode: str
    severity: str
    recommendations: list[str] = Field(default_factory=list)


class ClimateAdaptiveDegradationModel(BaseDomainModel):
    n_exponent: float = Field(ge=0.25, le=0.95)
    time_to_stabilization_years: float = Field(ge=0)
    steady_state_rate_ratio: float = Field(ge=0, le=1)
    confidence_factor: float = Field(ge=0, le=1)
    description: str = ""


class CorrosionFatigueResultModel(BaseDomainModel):
    """Corrosion-fatigue interaction assessment result (Phase 3.4)."""
    material: str = "carbon_steel"
    corrosion_rate_mm_per_year: float = Field(ge=0)
    applied_stress_range_mpa: float = Field(default=50.0, ge=0)
    cycles_per_year: float = Field(default=100000.0, ge=0)
    fatigue_life_no_corrosion_years: float = Field(ge=0)
    fatigue_life_with_corrosion_years: float = Field(ge=0)
    damage_ratio: float = Field(ge=1.0)
    governing_mode: str = "corrosion"
    recommended_inspection_days: int = Field(ge=0)
    remaining_crack_growth_life_cycles: int = Field(ge=0)


class SCCScreeningResultModel(BaseDomainModel):
    """Individual SCC/HIC screening result per NACE MR0175/ISO 15156."""
    material: str = ""
    mechanism: str = ""
    severity: str = "none"
    threshold_temperature_c: float | None = None
    threshold_h2s_partial_pressure_mpa: float | None = None
    threshold_chloride_ppm: float | None = None
    description: str = ""
    mitigations: list[str] = Field(default_factory=list)
    requires_detailed_assessment: bool = False
    reference: str = ""


class SCCScreeningReportModel(BaseDomainModel):
    """Complete SCC/HIC screening report for all applicable mechanisms."""
    results: list[SCCScreeningResultModel] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)
    has_critical_warnings: bool = False
    applicable_mechanisms: list[str] = Field(default_factory=list)


class SoilCorrosivityResultModel(BaseDomainModel):
    """Soil corrosivity assessment per NACE SP0169."""
    category: str = ""
    score: float = Field(ge=0)
    dominant_factor: str = ""
    estimated_corrosion_rate_mm_per_year: float = Field(ge=0)
    anode_recommendation: str = ""
    description: str = ""
    mitigation_measures: list[str] = Field(default_factory=list)


class ConcreteChlorideResultModel(BaseDomainModel):
    """Concrete chloride ingress assessment per Fick's 2nd law."""
    time_to_initiation_years: float = Field(ge=0)
    chloride_diffusivity_m2_per_s: float = Field(ge=0)
    surface_chloride_pct: float = Field(ge=0)
    chloride_at_rebar_pct: float = Field(ge=0)
    cover_depth_mm: float = Field(ge=0)
    design_life_years: float = Field(ge=0)
    passes_design_life: bool = True
    description: str = ""
    recommendations: list[str] = Field(default_factory=list)


class CPDesignResultModel(BaseDomainModel):
    """Cathodic protection design per DNV-RP-B401."""
    number_of_anodes: int = Field(ge=0)
    total_anode_mass_kg: float = Field(ge=0)
    anode_type: str = ""
    anode_life_years: float = Field(ge=0)
    current_output_per_anode_a: float = Field(ge=0)
    protection_current_a: float = Field(ge=0)
    structure_potential_v: float = Field(default=-0.85)
    description: str = ""
    recommendations: list[str] = Field(default_factory=list)


class ErosionCorrosionResultModel(BaseDomainModel):
    """Erosion-corrosion / Flow-Accelerated Corrosion assessment per EPRI/TR-106547."""
    mechanical_rate_mm_per_year: float = Field(ge=0)
    electrochemical_rate_mm_per_year: float = Field(ge=0)
    combined_rate_mm_per_year: float = Field(ge=0)
    flow_regime: str = ""
    is_within_safe_velocity: bool = True
    critical_velocity_ms: float = Field(ge=0)
    description: str = ""
    recommendations: list[str] = Field(default_factory=list)


class ReliabilityResultModel(BaseDomainModel):
    """Reliability-based assessment (FORM Probability of Failure)."""
    reliability_index_beta: float = Field(default=0.0)  # Can be negative (structure already failed)
    probability_of_failure: float = Field(ge=0, le=1)
    target_reliability_index: float = Field(ge=0)
    target_reliability_class: str = ""
    meets_target: bool = True
    remaining_life_years: float = Field(ge=0)
    margin_to_target: float = Field(default=0.0)
    description: str = ""
    recommendations: list[str] = Field(default_factory=list)


class CO2H2SCorrosionResultModel(BaseDomainModel):
    """CO2/H2S sweet and sour service corrosion assessment."""
    co2_corrosion_rate_mm_per_year: float = Field(ge=0)
    h2s_corrosion_rate_mm_per_year: float = Field(ge=0)
    combined_rate_mm_per_year: float = Field(ge=0)
    regime: str = ""  # sweet, sour, mixed
    requires_sour_service_alloy: bool = False
    description: str = ""
    recommendations: list[str] = Field(default_factory=list)


class SimulationResult(BaseDomainModel):
    simulation_id: UUID = Field(default_factory=uuid4)
    generated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    environment_risk: EnvironmentRiskResult
    corrosion_rate_mm_per_year: float = Field(ge=0)
    design_corrosion_rate_mm_per_year: float | None = Field(default=None, ge=0)
    composite_risk_score: float | None = Field(default=None, ge=0, le=100)
    estimated_lifespan_years: float = Field(ge=0)
    risk_classification: str
    recommendation_summary: str
    model_version: str | None = None
    asset_profile: str | None = None
    region_key: str | None = None
    region_name: str | None = None
    initial_thickness_mm: float | None = Field(default=None, gt=0)
    minimum_safe_thickness_mm: float | None = Field(default=None, gt=0)
    service_age_years: float | None = Field(default=None, ge=0)
    service_utilization: float | None = Field(default=None, ge=0)
    calibration_confidence: float | None = Field(default=None, ge=0, le=1)
    uncertainty_bands: SimulationUncertaintyBands | None = None
    operator_guidance: list[str] = Field(default_factory=list)
    fallback_applied: bool = False
    fallback_reason: str | None = None
    recalibration_due_by: datetime | None = None
    # Phase 3.2 - Climate-Adaptive ISO 9224
    climate_adaptive_degradation: ClimateAdaptiveDegradationModel | None = None
    # Phase 3.3 - Galvanic Corrosion
    galvanic_assessment: GalvanicResultModel | None = None
    # Phase 3.4 - Corrosion-Fatigue Interaction
    corrosion_fatigue_assessment: CorrosionFatigueResultModel | None = None
    # Phase 3.5 - Protective Coating
    coating_assessment: CoatingResultModel | None = None
    # Phase 8.1 - Advanced Physics: Pitting Assessment
    pitting_assessment: dict | None = None
    # Phase 8.1 - Advanced Physics: Bayesian Uncertainty
    bayesian_uncertainty_rate: dict | None = None
    bayesian_uncertainty_lifespan: dict | None = None
    # Phase 8.1 - Microclimate zone applied
    microclimate_zone: str | None = None
    # Phase 8.1 - Corrosion allowance optimizer
    optimal_allowance_mm: float | None = None
    lifecycle_cost_usd: float | None = None
    # Phase 8.1 - Crevice corrosion susceptibility
    crevice_susceptibility: dict | None = None
    # Phase 9 - Industry-Grade Assessments
    scc_hic_screening: SCCScreeningReportModel | None = None
    soil_corrosivity: SoilCorrosivityResultModel | None = None
    concrete_chloride: ConcreteChlorideResultModel | None = None
    cathodic_protection: CPDesignResultModel | None = None
    erosion_corrosion: ErosionCorrosionResultModel | None = None
    reliability_assessment: ReliabilityResultModel | None = None
    co2_h2s_corrosion: CO2H2SCorrosionResultModel | None = None
    # Phase 2.2 - Recovery
    retry_attempts_made: int = Field(default=0, ge=0)
    fallback_triggered: bool = False
