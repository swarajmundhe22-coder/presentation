"""
Stress Corrosion Cracking (SCC) & Hydrogen-Induced Cracking (HIC) Screening.

Provides deterministic screening warnings for material-environment
combinations susceptible to SCC, HIC, or Hydrogen Embrittlement (HE)
based on NACE MR0175/ISO 15156 and ASTM G36.

This is a SCREENING tool — it flags combinations that require
detailed engineering assessment. It does NOT replace a full
NACE MR0175 Part 2 evaluation.

References:
  - NACE MR0175/ISO 15156:2020 — Petroleum and natural gas industries —
    Materials for use in H₂S-containing environments
  - ASTM G36 — Evaluating resistance of metallic materials to SCC
  - NACE SP0169 — Control of external corrosion on underground piping
  - EFC Publication 17 — Corrosion-resistant alloys for oil and gas
  - NACE MR0103 — Resistant alloys for sour service
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from enum import Enum


class SCCMechanism(str, Enum):
    CHLORIDE_SCC = "chloride_scc"
    HYDROGEN_EMBRITTLEMENT = "hydrogen_embrittlement"
    SULFIDE_STRESS_CRACKING = "sulfide_stress_cracking"
    CAUSTIC_CRACKING = "caustic_cracking"
    AMMONIA_STRESS_CORROSION = "ammonia_stress_corrosion"
    POLYTHIONIC_ACID_SCC = "polythionic_acid_scc"
    HIGH_TEMPERATURE_HYDROGEN_ATTACK = "high_temperature_hydrogen_attack"
    NO_SCC_RISK = "no_scc_risk"


class SCCSeverity(str, Enum):
    NONE = "none"
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    CRITICAL = "critical"


@dataclass(frozen=True)
class SCCScreeningResult:
    """Result of SCC/HIC screening for a material-environment pair."""
    material: str
    mechanism: SCCMechanism
    severity: SCCSeverity
    threshold_temperature_c: float | None
    threshold_h2s_partial_pressure_mpa: float | None
    threshold_chloride_ppm: float | None
    description: str
    mitigations: list[str] = field(default_factory=list)
    requires_detailed_assessment: bool = False
    reference: str = ""


@dataclass(frozen=True)
class SCCScreeningReport:
    """Complete SCC/HIC screening report for a simulation."""
    results: list[SCCScreeningResult]
    overall_severity: SCCSeverity
    has_critical_warnings: bool
    warnings: list[str] = field(default_factory=list)
    recommendations: list[str] = field(default_factory=list)


# ── Material susceptibility database ────────────────────────────────
# Based on NACE MR0175/ISO 15156 Tables A.1–A.26 and ASTM G36

@dataclass(frozen=True)
class SCCSusceptibilityProfile:
    material_key: str
    material_name: str
    chloride_scc_threshold_c: float          # Max service temp for Cl- SCC
    chloride_scc_threshold_cl_ppm: float     # Typical Cl threshold (ppm)
    h2s_ssc_threshold_h2s_mpa: float         # H₂S partial pressure threshold
    h2s_ssc_hardness_limit_hrc: float        # Max hardness for sour service
    he_susceptibility: float                 # 0-1 hydrogen embrittlement risk
    max_service_temp_h2_mpa: float           # Max H2 partial pressure (MPa)
    is_sour_service_compatible: bool         # Per NACE MR0175
    reference: str


SCC_SUSCEPTIBILITY_DB: dict[str, SCCSusceptibilityProfile] = {
    "carbon_steel": SCCSusceptibilityProfile(
        "carbon_steel", "Carbon Steel (ASTM A36/A516)",
        chloride_scc_threshold_c=200.0, chloride_scc_threshold_cl_ppm=50000.0,
        h2s_ssc_threshold_h2s_mpa=0.3, h2s_ssc_hardness_limit_hrc=22.0,
        he_susceptibility=0.6, max_service_temp_h2_mpa=1.4,
        is_sour_service_compatible=True,
        reference="NACE MR0175/ISO 15156-2 Table A.1",
    ),
    "stainless_304": SCCSusceptibilityProfile(
        "stainless_304", "Austenitic Stainless 304 (UNS S30400)",
        chloride_scc_threshold_c=60.0, chloride_scc_threshold_cl_ppm=200.0,
        h2s_ssc_threshold_h2s_mpa=0.01, h2s_ssc_hardness_limit_hrc=22.0,
        he_susceptibility=0.8, max_service_temp_h2_mpa=0.1,
        is_sour_service_compatible=False,
        reference="NACE MR0175/ISO 15156-3 Table A.15, ASTM G36",
    ),
    "stainless_316": SCCSusceptibilityProfile(
        "stainless_316", "Austenitic Stainless 316L (UNS S31603)",
        chloride_scc_threshold_c=80.0, chloride_scc_threshold_cl_ppm=500.0,
        h2s_ssc_threshold_h2s_mpa=0.05, h2s_ssc_hardness_limit_hrc=22.0,
        he_susceptibility=0.7, max_service_temp_h2_mpa=0.2,
        is_sour_service_compatible=False,
        reference="NACE MR0175/ISO 15156-3 Table A.16",
    ),
    "duplex_2205": SCCSusceptibilityProfile(
        "duplex_2205", "Duplex Stainless 2205 (UNS S31803/S32205)",
        chloride_scc_threshold_c=150.0, chloride_scc_threshold_cl_ppm=5000.0,
        h2s_ssc_threshold_h2s_mpa=0.7, h2s_ssc_hardness_limit_hrc=28.0,
        he_susceptibility=0.3, max_service_temp_h2_mpa=1.0,
        is_sour_service_compatible=True,
        reference="NACE MR0175/ISO 15156-3 Table A.19",
    ),
    "aluminum_6061": SCCSusceptibilityProfile(
        "aluminum_6061", "Aluminium 6061-T6",
        chloride_scc_threshold_c=100.0, chloride_scc_threshold_cl_ppm=1000.0,
        h2s_ssc_threshold_h2s_mpa=999.0, h2s_ssc_hardness_limit_hrc=999.0,
        he_susceptibility=0.2, max_service_temp_h2_mpa=999.0,
        is_sour_service_compatible=True,
        reference="ASTM G47, MIL-HDBK-5",
    ),
    "aluminum_5083": SCCSusceptibilityProfile(
        "aluminum_5083", "Aluminium 5083-H321",
        chloride_scc_threshold_c=80.0, chloride_scc_threshold_cl_ppm=1000.0,
        h2s_ssc_threshold_h2s_mpa=999.0, h2s_ssc_hardness_limit_hrc=999.0,
        he_susceptibility=0.2, max_service_temp_h2_mpa=999.0,
        is_sour_service_compatible=True,
        reference="ASTM G47, MIL-HDBK-5",
    ),
    "galvanized_steel": SCCSusceptibilityProfile(
        "galvanized_steel", "Galvanized Steel",
        chloride_scc_threshold_c=200.0, chloride_scc_threshold_cl_ppm=50000.0,
        h2s_ssc_threshold_h2s_mpa=0.3, h2s_ssc_hardness_limit_hrc=22.0,
        he_susceptibility=0.5, max_service_temp_h2_mpa=1.0,
        is_sour_service_compatible=True,
        reference="NACE MR0175/ISO 15156-2",
    ),
    "weathering_steel": SCCSusceptibilityProfile(
        "weathering_steel", "Weathering Steel (COR-TEN A/B)",
        chloride_scc_threshold_c=200.0, chloride_scc_threshold_cl_ppm=50000.0,
        h2s_ssc_threshold_h2s_mpa=0.3, h2s_ssc_hardness_limit_hrc=22.0,
        he_susceptibility=0.5, max_service_temp_h2_mpa=1.4,
        is_sour_service_compatible=True,
        reference="NACE MR0175/ISO 15156-2",
    ),
    "cast_iron": SCCSusceptibilityProfile(
        "cast_iron", "Cast Iron (Grey/Ductile)",
        chloride_scc_threshold_c=999.0, chloride_scc_threshold_cl_ppm=999999.0,
        h2s_ssc_threshold_h2s_mpa=0.01, h2s_ssc_hardness_limit_hrc=22.0,
        he_susceptibility=0.9, max_service_temp_h2_mpa=0.1,
        is_sour_service_compatible=False,
        reference="NACE MR0175/ISO 15156-2 (brittle fracture risk)",
    ),
    "nickel_inconel_625": SCCSusceptibilityProfile(
        "nickel_inconel_625", "Inconel 625 (UNS N06625)",
        chloride_scc_threshold_c=300.0, chloride_scc_threshold_cl_ppm=50000.0,
        h2s_ssc_threshold_h2s_mpa=7.0, h2s_ssc_hardness_limit_hrc=35.0,
        he_susceptibility=0.1, max_service_temp_h2_mpa=10.0,
        is_sour_service_compatible=True,
        reference="NACE MR0175/ISO 15156-3 Table A.22",
    ),
    "copper_nickel_9010": SCCSusceptibilityProfile(
        "copper_nickel_9010", "Copper-Nickel 90/10 (UNS C70600)",
        chloride_scc_threshold_c=250.0, chloride_scc_threshold_cl_ppm=999999.0,
        h2s_ssc_threshold_h2s_mpa=999.0, h2s_ssc_hardness_limit_hrc=999.0,
        he_susceptibility=0.05, max_service_temp_h2_mpa=999.0,
        is_sour_service_compatible=True,
        reference="NACE MR0175/ISO 15156-3",
    ),
    "titanium_grade_2": SCCSusceptibilityProfile(
        "titanium_grade_2", "Titanium Grade 2 (UNS R50400)",
        chloride_scc_threshold_c=999.0, chloride_scc_threshold_cl_ppm=999999.0,
        h2s_ssc_threshold_h2s_mpa=999.0, h2s_ssc_hardness_limit_hrc=999.0,
        he_susceptibility=0.15, max_service_temp_h2_mpa=3.5,
        is_sour_service_compatible=True,
        reference="NACE MR0175/ISO 15156-3, ASTM B265",
    ),
    "ferrous": SCCSusceptibilityProfile(
        "ferrous", "Ferrous Alloy (General)",
        chloride_scc_threshold_c=200.0, chloride_scc_threshold_cl_ppm=50000.0,
        h2s_ssc_threshold_h2s_mpa=0.3, h2s_ssc_hardness_limit_hrc=22.0,
        he_susceptibility=0.6, max_service_temp_h2_mpa=1.4,
        is_sour_service_compatible=True,
        reference="NACE MR0175/ISO 15156-2",
    ),
    "austenitic_stainless": SCCSusceptibilityProfile(
        "austenitic_stainless", "Austenitic Stainless (General)",
        chloride_scc_threshold_c=70.0, chloride_scc_threshold_cl_ppm=300.0,
        h2s_ssc_threshold_h2s_mpa=0.03, h2s_ssc_hardness_limit_hrc=22.0,
        he_susceptibility=0.75, max_service_temp_h2_mpa=0.15,
        is_sour_service_compatible=False,
        reference="NACE MR0175/ISO 15156-3",
    ),
    "duplex_stainless": SCCSusceptibilityProfile(
        "duplex_stainless", "Duplex Stainless (General)",
        chloride_scc_threshold_c=150.0, chloride_scc_threshold_cl_ppm=5000.0,
        h2s_ssc_threshold_h2s_mpa=0.7, h2s_ssc_hardness_limit_hrc=28.0,
        he_susceptibility=0.3, max_service_temp_h2_mpa=1.0,
        is_sour_service_compatible=True,
        reference="NACE MR0175/ISO 15156-3",
    ),
    "aluminum_alloy": SCCSusceptibilityProfile(
        "aluminum_alloy", "Aluminium Alloy (General)",
        chloride_scc_threshold_c=90.0, chloride_scc_threshold_cl_ppm=1000.0,
        h2s_ssc_threshold_h2s_mpa=999.0, h2s_ssc_hardness_limit_hrc=999.0,
        he_susceptibility=0.2, max_service_temp_h2_mpa=999.0,
        is_sour_service_compatible=True,
        reference="ASTM G47",
    ),
    "nickel_alloy": SCCSusceptibilityProfile(
        "nickel_alloy", "Nickel Alloy (General)",
        chloride_scc_threshold_c=300.0, chloride_scc_threshold_cl_ppm=50000.0,
        h2s_ssc_threshold_h2s_mpa=7.0, h2s_ssc_hardness_limit_hrc=35.0,
        he_susceptibility=0.1, max_service_temp_h2_mpa=10.0,
        is_sour_service_compatible=True,
        reference="NACE MR0175/ISO 15156-3",
    ),
    "titanium": SCCSusceptibilityProfile(
        "titanium", "Titanium (General)",
        chloride_scc_threshold_c=999.0, chloride_scc_threshold_cl_ppm=999999.0,
        h2s_ssc_threshold_h2s_mpa=999.0, h2s_ssc_hardness_limit_hrc=999.0,
        he_susceptibility=0.15, max_service_temp_h2_mpa=3.5,
        is_sour_service_compatible=True,
        reference="NACE MR0175/ISO 15156-3",
    ),
    "custom": SCCSusceptibilityProfile(
        "custom", "Unknown Material",
        chloride_scc_threshold_c=100.0, chloride_scc_threshold_cl_ppm=500.0,
        h2s_ssc_threshold_h2s_mpa=0.1, h2s_ssc_hardness_limit_hrc=22.0,
        he_susceptibility=0.5, max_service_temp_h2_mpa=0.5,
        is_sour_service_compatible=False,
        reference="Conservative default — detailed assessment required",
    ),
}


def _get_profile(material_key: str) -> SCCSusceptibilityProfile:
    return SCC_SUSCEPTIBILITY_DB.get(material_key, SCC_SUSCEPTIBILITY_DB["custom"])


def _severity_from_probability(prob: float) -> SCCSeverity:
    if prob <= 0.0:
        return SCCSeverity.NONE
    if prob < 0.2:
        return SCCSeverity.LOW
    if prob < 0.5:
        return SCCSeverity.MODERATE
    if prob < 0.8:
        return SCCSeverity.HIGH
    return SCCSeverity.CRITICAL


def _highest_severity(a: SCCSeverity, b: SCCSeverity) -> SCCSeverity:
    order = [SCCSeverity.NONE, SCCSeverity.LOW, SCCSeverity.MODERATE,
             SCCSeverity.HIGH, SCCSeverity.CRITICAL]
    return a if order.index(a) >= order.index(b) else b


def screen_chloride_scc(
    profile: SCCSusceptibilityProfile,
    temperature_c: float,
    chloride_ppm: float,
    exposure_years: float,
) -> SCCScreeningResult:
    """Screen for chloride SCC susceptibility."""
    t_max = profile.chloride_scc_threshold_c
    cl_threshold = profile.chloride_scc_threshold_cl_ppm

    # Probability model: logistic based on temperature and chloride exceedance
    temp_ratio = temperature_c / max(t_max, 1.0)
    cl_ratio = chloride_ppm / max(cl_threshold, 1.0)

    if temp_ratio < 0.5 and cl_ratio < 0.5:
        prob = 0.0
    elif temp_ratio < 1.0 and cl_ratio < 1.0:
        prob = 0.1 * temp_ratio * cl_ratio
    else:
        # Exceedance: temperature or chloride above threshold
        z = (temp_ratio - 1.0) + (cl_ratio - 1.0)
        prob = 1.0 / (1.0 + math.exp(-3.0 * z))
        # Time factor: SCC incubation period
        time_factor = min(1.0, exposure_years / 2.0)
        prob *= time_factor

    prob = max(0.0, min(1.0, prob))
    severity = _severity_from_probability(prob)

    if severity == SCCSeverity.NONE:
        return SCCScreeningResult(
            material=profile.material_name, mechanism=SCCMechanism.NO_SCC_RISK,
            severity=severity, threshold_temperature_c=t_max,
            threshold_h2s_partial_pressure_mpa=None,
            threshold_chloride_ppm=cl_threshold,
            description="No chloride SCC risk — conditions well within safe limits.",
            reference=profile.reference,
        )

    desc_parts = []
    if temperature_c >= t_max:
        desc_parts.append(
            f"Service temperature ({temperature_c:.0f}°C) exceeds the chloride SCC "
            f"threshold ({t_max:.0f}°C) for {profile.material_name}."
        )
    if chloride_ppm >= cl_threshold:
        desc_parts.append(
            f"Chloride concentration ({chloride_ppm:.0f} ppm) exceeds the typical "
            f"SCC threshold ({cl_threshold:.0f} ppm)."
        )
    if not desc_parts:
        desc_parts.append(
            f"Elevated SCC risk: {temperature_c:.0f}°C and {chloride_ppm:.0f} ppm Cl⁻ "
            f"approach the critical thresholds ({t_max:.0f}°C, {cl_threshold:.0f} ppm)."
        )

    mitigations = []
    if severity in (SCCSeverity.HIGH, SCCSeverity.CRITICAL):
        mitigations = [
            "Consider replacing with SCC-resistant alloy (duplex SS 2205, super duplex 2507, or nickel alloy).",
            "If existing material must be retained, reduce operating temperature below threshold.",
            "Implement SCC monitoring: periodic UT, AE monitoring, or DCBC testing.",
            "Apply compressive residual stress (shot peening) to delay crack initiation.",
        ]
    elif severity == SCCSeverity.MODERATE:
        mitigations = [
            "Increase inspection frequency for chloride SCC indicators.",
            "Consider corrosion inhibitor injection to reduce effective chloride activity.",
            "Monitor for crack initiation using NDE (MPI, UT shear-wave).",
        ]

    return SCCScreeningResult(
        material=profile.material_name, mechanism=SCCMechanism.CHLORIDE_SCC,
        severity=severity, threshold_temperature_c=t_max,
        threshold_h2s_partial_pressure_mpa=None,
        threshold_chloride_ppm=cl_threshold,
        description=" ".join(desc_parts),
        mitigations=mitigations,
        requires_detailed_assessment=severity in (SCCSeverity.HIGH, SCCSeverity.CRITICAL),
        reference=profile.reference,
    )


def screen_sour_service_ssc(
    profile: SCCSusceptibilityProfile,
    h2s_partial_pressure_mpa: float,
    temperature_c: float,
    material_hardness_hrc: float | None = None,
) -> SCCScreeningResult:
    """Screen for Sulfide Stress Cracking (SSC) in sour service per NACE MR0175."""
    if h2s_partial_pressure_mpa <= 0:
        return SCCScreeningResult(
            material=profile.material_name, mechanism=SCCMechanism.NO_SCC_RISK,
            severity=SCCSeverity.NONE, threshold_temperature_c=None,
            threshold_h2s_partial_pressure_mpa=profile.h2s_ssc_threshold_h2s_mpa,
            threshold_chloride_ppm=None,
            description="No H₂S present — SSC screening not applicable.",
            reference=profile.reference,
        )

    threshold = profile.h2s_ssc_threshold_h2s_mpa
    hardness_limit = profile.h2s_ssc_hardness_limit_hrc

    # NACE MR0175: sour service = H₂S partial pressure ≥ 0.3 kPa (0.0003 MPa)
    is_sour = h2s_partial_pressure_mpa >= 0.0003

    if not is_sour:
        severity = SCCSeverity.NONE
        prob = 0.0
    elif not profile.is_sour_service_compatible:
        prob = min(1.0, h2s_partial_pressure_mpa / max(threshold, 0.01))
        severity = _severity_from_probability(prob)
    else:
        prob = min(1.0, h2s_partial_pressure_mpa / max(threshold, 0.01))
        severity = _severity_from_probability(prob)

    # Hardness check: exceeding limit increases severity
    if material_hardness_hrc is not None and hardness_limit < 900:
        if material_hardness_hrc > hardness_limit:
            prob = min(1.0, prob * 1.5 + 0.2)
            severity = _highest_severity(severity, _severity_from_probability(prob))

    if severity == SCCSeverity.NONE:
        return SCCScreeningResult(
            material=profile.material_name, mechanism=SCCMechanism.NO_SCC_RISK,
            severity=severity, threshold_temperature_c=None,
            threshold_h2s_partial_pressure_mpa=threshold,
            threshold_chloride_ppm=None,
            description="No SSC risk — H₂S partial pressure within safe limits for this material.",
            reference=profile.reference,
        )

    desc = (
        f"{'Sour service conditions detected' if is_sour else 'H₂S present'}: "
        f"H₂S partial pressure = {h2s_partial_pressure_mpa:.3f} MPa "
        f"{'exceeds' if h2s_partial_pressure_mpa >= threshold else 'approaches'} "
        f"the SSC threshold ({threshold:.2f} MPa) for {profile.material_name}."
    )

    if not profile.is_sour_service_compatible:
        desc += (
            f" CRITICAL: {profile.material_name} is NOT listed as sour-service "
            f"compatible per NACE MR0175/ISO 15156."
        )

    mitigations = []
    if not profile.is_sour_service_compatible:
        mitigations = [
            "MATERIAL CHANGE REQUIRED: Replace with NACE MR0175-compliant sour-service material.",
            "Consult NACE MR0175/ISO 15156-3 for approved material selection.",
            "Consider duplex stainless (2205/2507), Inconel 625/718, or Monel 400/Alloy 400.",
        ]
    elif severity in (SCCSeverity.HIGH, SCCSeverity.CRITICAL):
        mitigations = [
            "Verify material hardness does not exceed NACE MR0175 limits.",
            "Consider reducing H₂S partial pressure via sweetening or gas treatment.",
            "Implement NACE-compliant heat treatment if hardness is marginal.",
            "Schedule NDE inspection per NACE MR0175 Part 1 Appendix A.",
        ]

    return SCCScreeningResult(
        material=profile.material_name, mechanism=SCCMechanism.SULFIDE_STRESS_CRACKING,
        severity=severity, threshold_temperature_c=None,
        threshold_h2s_partial_pressure_mpa=threshold,
        threshold_chloride_ppm=None,
        description=desc, mitigations=mitigations,
        requires_detailed_assessment=severity in (SCCSeverity.HIGH, SCCSeverity.CRITICAL),
        reference=profile.reference,
    )


def screen_hydrogen_embrittlement(
    profile: SCCSusceptibilityProfile,
    temperature_c: float,
    h2_partial_pressure_mpa: float = 0.0,
    cathodic_protection_applied: bool = False,
    high_strength: bool = False,
) -> SCCScreeningResult:
    """Screen for Hydrogen Embrittlement (HE) risk."""
    he_base = profile.he_susceptibility

    if he_base <= 0.05:
        return SCCScreeningResult(
            material=profile.material_name, mechanism=SCCMechanism.NO_SCC_RISK,
            severity=SCCSeverity.NONE, threshold_temperature_c=None,
            threshold_h2s_partial_pressure_mpa=None, threshold_chloride_ppm=None,
            description="Negligible HE susceptibility for this material.",
            reference=profile.reference,
        )

    prob = he_base

    # Temperature effect: HE peak at 20-80°C for most steels
    if 20 <= temperature_c <= 80:
        prob *= 1.3
    elif temperature_c > 80:
        prob *= 0.7  # Reduced at high temp

    # H₂ partial pressure
    if h2_partial_pressure_mpa > profile.max_service_temp_h2_mpa:
        prob = min(1.0, prob + 0.3)

    # Cathodic protection increases hydrogen charging
    if cathodic_protection_applied:
        prob = min(1.0, prob * 1.4)

    # High strength steels are more susceptible
    if high_strength:
        prob = min(1.0, prob * 1.5)

    severity = _severity_from_probability(prob)

    if severity == SCCSeverity.NONE:
        return SCCScreeningResult(
            material=profile.material_name, mechanism=SCCMechanism.NO_SCC_RISK,
            severity=severity, threshold_temperature_c=None,
            threshold_h2s_partial_pressure_mpa=None, threshold_chloride_ppm=None,
            description="Low HE risk under current conditions.",
            reference=profile.reference,
        )

    mitigations = []
    if cathodic_protection_applied and severity in (SCCSeverity.HIGH, SCCSeverity.CRITICAL):
        mitigations.append(
            "Cathodic protection can exacerbate HE. Verify polarization potential "
            "does not exceed -1050 mV (vs Cu/CuSO₄) per NACE SP0169."
        )
    if high_strength:
        mitigations.append(
            "High-strength steels (>800 MPa UTS) are particularly susceptible to HE. "
            "Consider reducing strength grade or applying baking treatment (150-200°C for 24h)."
        )

    return SCCScreeningResult(
        material=profile.material_name, mechanism=SCCMechanism.HYDROGEN_EMBRITTLEMENT,
        severity=severity, threshold_temperature_c=None,
        threshold_h2s_partial_pressure_mpa=None, threshold_chloride_ppm=None,
        description=(
            f"Hydrogen embrittlement risk detected for {profile.material_name}. "
            f"Base susceptibility: {he_base:.0%}. Conditions increase HE probability."
        ),
        mitigations=mitigations,
        requires_detailed_assessment=severity in (SCCSeverity.HIGH, SCCSeverity.CRITICAL),
        reference=profile.reference,
    )


def screen_stress_corrosion(
    material_key: str,
    temperature_c: float = 25.0,
    chloride_ppm: float = 0.0,
    h2s_partial_pressure_mpa: float = 0.0,
    h2_partial_pressure_mpa: float = 0.0,
    exposure_years: float = 1.0,
    material_hardness_hrc: float | None = None,
    cathodic_protection_applied: bool = False,
    high_strength: bool = False,
) -> SCCScreeningReport:
    """
    Comprehensive SCC/HIC screening for a material-environment combination.

    This is the main entry point. It screens for all applicable SCC mechanisms
    and returns a consolidated report with severity, warnings, and recommendations.

    Args:
        material_key: Material key from MATERIAL_CALIBRATIONS
        temperature_c: Service temperature
        chloride_ppm: Chloride concentration
        h2s_partial_pressure_mpa: H₂S partial pressure (sour service)
        h2_partial_pressure_mpa: H₂ partial pressure (hydrogen service)
        exposure_years: Expected service life
        material_hardness_hrc: Measured hardness (if available)
        cathodic_protection_applied: Whether CP is active
        high_strength: Whether material has high yield strength (>800 MPa)

    Returns:
        SCCScreeningReport with all applicable screening results
    """
    profile = _get_profile(material_key)
    results: list[SCCScreeningResult] = []
    overall = SCCSeverity.NONE

    # 1. Chloride SCC
    if chloride_ppm > 0 and temperature_c > 20:
        cl_result = screen_chloride_scc(profile, temperature_c, chloride_ppm, exposure_years)
        results.append(cl_result)
        overall = _highest_severity(overall, cl_result.severity)

    # 2. Sour service SSC
    if h2s_partial_pressure_mpa > 0:
        ssc_result = screen_sour_service_ssc(profile, h2s_partial_pressure_mpa, temperature_c, material_hardness_hrc)
        results.append(ssc_result)
        overall = _highest_severity(overall, ssc_result.severity)

    # 3. Hydrogen embrittlement
    if h2_partial_pressure_mpa > 0 or cathodic_protection_applied or high_strength:
        he_result = screen_hydrogen_embrittlement(profile, temperature_c, h2_partial_pressure_mpa, cathodic_protection_applied, high_strength)
        results.append(he_result)
        overall = _highest_severity(overall, he_result.severity)

    # Build warnings and recommendations
    warnings: list[str] = []
    recommendations: list[str] = []
    has_critical = False

    for r in results:
        if r.severity in (SCCSeverity.HIGH, SCCSeverity.CRITICAL):
            has_critical = True
            warnings.append(f"[{r.severity.value.upper()}] {r.mechanism.value}: {r.description}")
            recommendations.extend(r.mitigations)

    if has_critical:
        warnings.insert(0,
            "⚠️  CRITICAL SCC/HIC WARNING: Detailed engineering assessment per "
            "NACE MR0175/ISO 15156 is REQUIRED before proceeding with this material "
            "selection for the specified service conditions."
        )
        recommendations.insert(0,
            "Engage a NACE-certified materials engineer for detailed assessment."
        )

    if not warnings and overall != SCCSeverity.NONE:
        warnings.append(
            f"Moderate SCC/HIC risk detected — monitoring and periodic NDE recommended."
        )

    return SCCScreeningReport(
        results=results,
        overall_severity=overall,
        has_critical_warnings=has_critical,
        warnings=warnings,
        recommendations=list(dict.fromkeys(recommendations)),  # deduplicate, preserve order
    )
