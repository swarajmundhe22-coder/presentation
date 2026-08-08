from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from pydantic import Field

from app.models.common import BaseDomainModel


class MethodologyInfo(BaseDomainModel):
    prediction_workflow: str = Field(
        default="Multi-step deterministic corrosion simulation: environmental severity assessment "
        "-> material calibration lookup -> environmental multiplier computation -> "
        "corrosion rate calculation (uniform + design) -> lifespan estimation -> "
        "composite risk scoring -> uncertainty quantification -> recommendation generation"
    )
    engineering_assumptions: list[str] = Field(default_factory=lambda: [
        "Uniform corrosion is assumed across the exposed surface area; localized pitting and crevice corrosion are estimated via the localized sensitivity factor.",
        "Environmental parameters (temperature, humidity, chloride, pH, DO) are assumed constant over the exposure period.",
        "Material properties are based on published reference data and manufacturer specifications; actual site-specific material variance may apply.",
        "ISO 9223:2012 dose-response functions are used for atmospheric corrosivity classification with region-specific calibration multipliers.",
        "Arrhenius Q10 temperature acceleration assumes a doubling of reaction rate per 10C rise relative to 20C baseline.",
        "Lifespan estimation uses linear consumption of the corrosion allowance between initial and minimum safe thickness.",
        "Confidence scoring incorporates regional data quality, material characterization depth, and severity-driven uncertainty.",
        "Uncertainty bands represent the 99th percentile confidence interval using region-specific sigma and calibration confidence.",
        "Seasonal adaptation is modelled through regional calibration packs that encode local climatological norms.",
        "Where calibration confidence falls below threshold, conservative upper-bound estimates are applied as fallback.",
    ])
    standards_referenced: list[str] = Field(default_factory=lambda: [
        "ISO 9223:2012 - Corrosivity of atmospheres - Classification, determination and estimation",
        "ISO 9224:2012 - Corrosivity of atmospheres - Guiding values for the corrosivity categories",
        "ISO 9225:2012 - Corrosivity of atmospheres - Measurement of environmental parameters",
        "ISO 9226:2012 - Corrosivity of atmospheres - Determination of corrosion rate of standard specimens",
        "ISO 12944:2018 - Corrosion protection of steel structures by protective paint systems",
        "ISO 8044:2020 - Corrosion of metals and alloys: Vocabulary",
        "ISO 15156:2020 / NACE MR0175 - Materials for use in H2S-containing environments (SCC/HIC)",
        "ISO 2394:2015 - Reliability of Structures (FORM reliability method)",
        "NACE SP0169-2013 - Control of External Corrosion on Underground or Submerged Metallic Piping Systems",
        "NACE SP0809 - Risk-Based Pipeline Integrity Assessment",
        "DNV-RP-B401:2017 - Cathodic Protection Design (sacrificial anode)",
        "Norsok M-506:2004 - CO2 Corrosion Rate Calculation Model",
        "de Waard & Milliams (1975, 1991) - CO2 corrosion of carbon steel",
        "fib Model Code 2010 - Service Life Design of Concrete Structures",
        "NT BUILD 492 - Chloride migration coefficient determination",
        "EPRI TR-106547 / MRP-111 - Flow-Accelerated Corrosion guide",
        "API 571 - Damage Mechanisms Affecting Fixed Equipment in the Refining Industry",
        "ASTM G36 - Evaluating resistance of metals to SCC",
        "ASTM G82 - Development of a galvanic series",
        "JCSS Probabilistic Model Code (2001) - Probabilistic assessment of structures",
    ])
    calibration_methodology: str = Field(
        default="Regional calibration packs encode location-specific environmental multipliers derived from "
        "IMD (India Meteorological Department) climatological data, CPCB (Central Pollution Control Board) air "
        "quality monitoring, and CSIR-CECRI corrosion research station measurements. Each pack adjusts the "
        "baseline temperature, humidity, chloride, UV, MIC, and soil factors using validated multipliers. "
        "Confidence floors reflect the density and recency of source data for each region."
    )
    material_modelling_approach: str = Field(
        default="Materials are modelled using a two-tier hierarchy: (1) material class calibrations (e.g., "
        "carbon steel, stainless 304, duplex 2205) with empirically derived base uniform corrosion rates and "
        "localized sensitivity factors; (2) construction-material-specific adjustments using the 93+ entry "
        "MATERIAL_CATALOG that accounts for compressive strength, density, and chemical composition. "
        "The effective rate is the product of the base rate, environmental multipliers, exposure factor, "
        "region rate multiplier, compliance factor, and criticality factor."
    )
    confidence_methodology: str = Field(
        default="Confidence is computed from four components: (1) regional data quality floor, (2) material "
        "characterization bonus (custom materials receive lower confidence), (3) severity penalty (extreme "
        "conditions increase prediction uncertainty), and (4) criticality penalty (mission-critical assets "
        "require higher confidence thresholds). The composite confidence score ranges from 0.62 to 0.96. "
        "When confidence falls below the configurable threshold (default 0.75), conservative upper-bound "
        "estimates are automatically applied as a fallback to ensure fail-safe operation."
    )
    seasonal_adaptation_strategy: str = Field(
        default="Seasonal and climatic variation is captured through region-specific calibration packs that "
        "encode annual mean environmental conditions. The temperature multiplier uses Arrhenius-style Q10 "
        "scaling with regional adjustment to model thermal acceleration. Humidity and chloride multipliers "
        "are regionally calibrated to reflect average time-of-wetness and deposition rates. The model does "
        "not currently simulate intra-annual seasonal cycling; instead, it applies an annualized steady-state "
        "approximation calibrated to each region's long-term climatological norms."
    )
    implemented_capabilities: list[str] = Field(default_factory=lambda: [
        "SCC/HIC screening per NACE MR0175/ISO 15156 for 16 material classes with logistic probability models.",
        "Galvanic coupling per ASTM G82 with potential difference and area ratio acceleration factors.",
        "Protective coating degradation per ISO 12944 with DFT, UV, temperature, and chloride-dependent failure modes.",
        "Corrosion-fatigue interaction via Paris law crack growth with environment-dependent da/dN modifiers.",
        "CO2/H2S corrosion via de Waard-Milliams (1975/1991) and Norsok M-506 for sweet/sour service.",
        "Soil corrosivity per NACE SP0169 with multi-factor scoring (resistivity, pH, moisture, redox, Cl-, SO4).",
        "Concrete chloride ingress via Fick's Second Law with fib Model Code 2010 age factors for OPC, PPC, PSC, GGBFS, and silica fume.",
        "Cathodic protection design per DNV-RP-B401 for sacrificial anode sizing and life calculation.",
        "Erosion-corrosion / FAC per EPRI TR-106547 with velocity, temperature, pH, and dissolved oxygen.",
        "Reliability-based assessment via First-Order Reliability Method (FORM) per ISO 2394.",
        "Real NOAA ISD and IMD station data for 2200+ US and 40+ Indian locations.",
        "Asset-specific risk classification with corrosion allowance and criticality scaling.",
    ])
    scientific_limitations: list[str] = Field(default_factory=lambda: [
        "Microclimate variations within a single asset are not fully resolved; annualized steady-state approximation is used.",
        "The model does not account for temporal changes in environmental conditions (e.g., climate change trends) beyond calibration pack averages.",
        "Microbially influenced corrosion (MIC) is modelled as a scalar multiplier; detailed biofilm kinetics are not represented.",
        "The uncertainty bands assume a Gaussian error distribution; actual error may be asymmetric or heavy-tailed in extreme environments.",
        "First-year corrosion rate is extrapolated to service life using ISO 9224 power-law coefficient; long-term validation recommended.",
        "Localized effects (splash zones, crevices, stagnant water) are estimated via sensitivity factors, not fully resolved.",
    ])
    patent_notice: str = Field(
        default="Predictive Corrosion Modeling Corrosion Prediction Engine\n"
        "Patent Pending - Proprietary Methodology\n"
        "Copyright (c) 2026 Predictive Corrosion Modeling. All rights reserved.\n"
        "This report contains confidential and proprietary information. Unauthorized reproduction, distribution, "
        "or disclosure is prohibited without prior written consent."
    )


class ReportGenerateRequest(BaseDomainModel):
    simulation_id: UUID


class ReportGenerateResponse(BaseDomainModel):
    generated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    simulation_id: UUID
    material: dict[str, str | float]
    environment: dict[str, str | float]
    metrics: dict[str, str | float | None]
    recommendation_summary: str
    visual_summary: dict[str, list[dict[str, float | str]]]
    methodology: MethodologyInfo = Field(default_factory=MethodologyInfo)
    uncertainty_bands: dict[str, dict[str, float]] = Field(default_factory=dict)
    asset_info: dict[str, str | float | None] = Field(default_factory=dict)
    confidence_info: dict[str, float | str | None] = Field(default_factory=dict)
    operator_guidance: list[str] = Field(default_factory=list)
    region_info: dict[str, str | None] = Field(default_factory=dict)
    model_version: str | None = None
    # Phase 3.3 — Galvanic Corrosion Assessment
    galvanic_assessment: dict[str, object] | None = None
    # Phase 3.4 — Corrosion-Fatigue Interaction
    corrosion_fatigue_assessment: dict[str, object] | None = None
    # Phase 3.5 — Protective Coating Assessment
    coating_assessment: dict[str, object] | None = None
    # Phase 9 — Industry-Grade Assessment Results
    scc_hic_screening: dict[str, object] | None = None
    soil_corrosivity: dict[str, object] | None = None
    concrete_chloride: dict[str, object] | None = None
    cathodic_protection: dict[str, object] | None = None
    erosion_corrosion: dict[str, object] | None = None
    reliability_assessment: dict[str, object] | None = None
    co2_h2s_corrosion: dict[str, object] | None = None
    # Phase 8.1 — Advanced Physics
    pitting_assessment: dict[str, object] | None = None
    crevice_susceptibility: dict[str, object] | None = None
    climate_adaptive_degradation: dict[str, object] | None = None
    # Phase 7 — Engineering Verification / Standards Compliance
    compliance_report: str | None = None
