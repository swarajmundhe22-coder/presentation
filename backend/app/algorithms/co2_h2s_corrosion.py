"""
CO₂ / H₂S Corrosion Model — de Waard-Milliams & Norsok M-506.

Industry-standard corrosion models for oil & gas pipeline and process
equipment assessment in sweet (CO₂) and sour (H₂S) service.

Models implemented:
  1. de Waard-Milliams (1975, 1991) — CO₂ corrosion
  2. Norsok M-506 (2004) — CO₂ corrosion (refined)
  3. de Waard-Milliams H₂S model — sour corrosion rate
  4. Sweet/sour interaction — combined CO₂ + H₂S

References:
  - de Waard, C. & Milliams, D.E. (1975) — NACE Annual Conference
  - de Waard, C., Lotz, U. & Milliams, D.E. (1991) — Corrosion
  - Norsok M-506 (2004) — CO₂ Corrosion Rate Calculation Model
  - NACE MR0175/ISO 15156 — Sour Service Requirements
  - API 571 — Damage Mechanisms
"""
from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass(frozen=True)
class CO2CorrosionResult:
    """Result of CO₂ corrosion rate calculation."""
    method: str
    corrosion_rate_mm_per_year: float
    temperature_c: float
    co2_partial_pressure_bar: float
    ph: float
    flow_regime: str
    description: str
    notes: list[str]


@dataclass(frozen=True)
class SourCorrosionResult:
    """Result of H₂S-related corrosion rate calculation."""
    method: str
    corrosion_rate_mm_per_year: float
    h2s_partial_pressure_bar: float
    mechanism: str
    description: str
    notes: list[str]


@dataclass(frozen=True)
class SweetSourResult:
    """Combined CO₂ + H₂S corrosion assessment."""
    co2_result: CO2CorrosionResult | None
    h2s_result: SourCorrosionResult | None
    combined_rate_mm_per_year: float
    dominant_mechanism: str
    warnings: list[str]
    recommendations: list[str]


# ── de Waard-Milliams (1975, updated 1991) ──────────────────────────

def dewaard_milliams_1975(
    temperature_c: float,
    co2_partial_pressure_bar: float,
    ph: float = 4.0,
    velocity_ms: float = 1.0,
) -> CO2CorrosionResult:
    """
    Original de Waard-Milliams CO₂ corrosion model.

    log₁₀(CR) = 5.8 - 1710/T + 0.67×log₁₀(pCO₂)

    Where:
      CR = corrosion rate (mm/yr)
      T  = temperature (K)
      pCO₂ = CO₂ partial pressure (bar)

    Ref: de Waard & Milliams, NACE 1975; updated with pH correction
    """
    t_k = temperature_c + 273.15
    pco2 = max(co2_partial_pressure_bar, 0.001)

    # Base rate (de Waard 1975)
    log_cr = 5.8 - 1710.0 / t_k + 0.67 * math.log10(pco2)
    cr_base = 10.0 ** log_cr

    # pH correction (de Waard 1991 update)
    # Higher pH reduces corrosion rate
    ph_correction = 10.0 ** (0.31 * (4.0 - ph))
    cr_ph = cr_base * ph_correction

    # Temperature limit: above 80°C, the rate plateaus (protective scale forms)
    if temperature_c > 80:
        temp_limit_factor = 1.0 + (80.0 - temperature_c) * 0.005
        temp_limit_factor = max(0.5, temp_limit_factor)
        cr_ph *= temp_limit_factor

    # Flow velocity effect (simplified)
    flow_factor = 1.0
    if velocity_ms > 10:
        flow_factor = 1.0 + (velocity_ms - 10.0) * 0.02  # Flow-enhanced corrosion
    elif velocity_ms < 0.5:
        flow_factor = 0.8  # Low flow may promote scale stability

    cr_final = cr_ph * flow_factor
    cr_final = max(0.0, min(cr_final, 50.0))  # Physical bound

    notes = []
    if temperature_c > 80:
        notes.append("Above 80°C — protective FeCO₃ scale formation assumed, rate limited.")
    if ph > 5.0:
        notes.append(f"pH {ph:.1f} — alkaline conditions reduce CO₂ corrosion rate.")
    if velocity_ms > 10:
        notes.append(f"High flow velocity ({velocity_ms:.1f} m/s) — flow-enhanced corrosion applied.")

    return CO2CorrosionResult(
        method="de Waard-Milliams (1975, updated 1991)",
        corrosion_rate_mm_per_year=round(cr_final, 4),
        temperature_c=temperature_c,
        co2_partial_pressure_bar=co2_partial_pressure_bar,
        ph=ph,
        flow_regime="laminar" if velocity_ms < 1.0 else "turbulent",
        description=(
            f"CO₂ corrosion rate: {cr_final:.4f} mm/yr at {temperature_c}°C, "
            f"pCO₂={co2_partial_pressure_bar:.2f} bar, pH={ph:.1f}"
        ),
        notes=notes,
    )


# ── Norsok M-506 (2004) ─────────────────────────────────────────────

def norsok_m506(
    temperature_c: float,
    co2_partial_pressure_bar: float,
    ph: float = 4.0,
    velocity_ms: float = 1.0,
    pipe_diameter_mm: float = 100.0,
) -> CO2CorrosionResult:
    """
    Norsok M-506 CO₂ corrosion model — industry standard for North Sea
    and Gulf of Mexico pipeline design.

    Uses iterative shear-stress-based flow model with scale factor.

    Simplified implementation using the published correlations:
      CR = f(T, pCO₂) × f_shear × f_scale
    """
    t_k = temperature_c + 273.15
    pco2 = max(co2_partial_pressure_bar, 0.001)

    # Norsok base rate
    log_cr = 5.079 - 1119.0 / t_k + 0.13 * ph + 0.54 * math.log10(pco2)
    cr_base = 10.0 ** log_cr

    # Shear stress model (simplified from Norsok)
    rho = 1000.0  # water density (kg/m³)
    mu = 0.001    # dynamic viscosity (Pa·s)
    d_m = pipe_diameter_mm / 1000.0

    reynolds = rho * velocity_ms * d_m / mu
    if reynolds < 2300:
        shear_stress = 0.5 * rho * velocity_ms * velocity_ms * 0.02  # laminar
    elif reynolds < 4000:
        f = 0.316 / (reynolds ** 0.25)  # Blasius
        shear_stress = f * rho * velocity_ms * velocity_ms / 8.0
    else:
        f = 0.25 / (math.log10(0.00001 / (3.7 * d_m) + 5.74 / (reynolds ** 0.9))) ** 2  # Colebrook
        shear_stress = f * rho * velocity_ms * velocity_ms / 8.0

    # Flow enhancement factor
    tau = shear_stress
    if tau < 2.0:
        flow_factor = 1.0
    elif tau < 40.0:
        flow_factor = 1.0 + (tau - 2.0) * 0.03
    else:
        flow_factor = 2.14  # Norsok limit

    # Scale factor: FeCO₃ scale provides protection above certain thresholds
    if temperature_c > 60 and co2_partial_pressure_bar > 0.5:
        scale_factor = max(0.3, 1.0 - (temperature_c - 60) * 0.008)
    else:
        scale_factor = 1.0

    cr_final = cr_base * flow_factor * scale_factor
    cr_final = max(0.0, min(cr_final, 50.0))

    notes = [
        f"Reynolds number: {reynolds:.0f} ({'laminar' if reynolds < 2300 else 'turbulent'})",
        f"Wall shear stress: {tau:.2f} Pa, flow factor: {flow_factor:.2f}",
    ]
    if scale_factor < 1.0:
        notes.append(f"FeCO₃ scale protection factor: {scale_factor:.2f}")

    return CO2CorrosionResult(
        method="Norsok M-506 (2004)",
        corrosion_rate_mm_per_year=round(cr_final, 4),
        temperature_c=temperature_c,
        co2_partial_pressure_bar=co2_partial_pressure_bar,
        ph=ph,
        flow_regime="laminar" if reynolds < 2300 else "turbulent",
        description=(
            f"Norsok CO₂ corrosion rate: {cr_final:.4f} mm/yr at {temperature_c}°C, "
            f"pCO₂={co2_partial_pressure_bar:.2f} bar, pH={ph:.1f}"
        ),
        notes=notes,
    )


# ── H₂S Corrosion Model ─────────────────────────────────────────────

def h2s_corrosion_rate(
    temperature_c: float,
    h2s_partial_pressure_bar: float,
    co2_partial_pressure_bar: float = 0.0,
    ph: float = 4.0,
) -> SourCorrosionResult:
    """
    H₂S-related corrosion rate estimate.

    H₂S creates complex corrosion behavior:
    1. At low concentrations: accelerated general corrosion (FeS film)
    2. At moderate concentrations: protective FeS scale (parabolic kinetics)
    3. At high concentrations: sour service SSC/HIC risk (NACE MR0175)

    This model estimates the GENERAL CORROSION component only.
    SSC/HIC screening should be done separately via scc_hic_screening.py.

    Reference: NACE MR0175/ISO 15156, API 571 §5.1.2.3
    """
    ph2s = max(h2s_partial_pressure_bar, 0.0)

    if ph2s < 0.0003:  # Below sour service threshold (0.3 kPa = 0.003 bar)
        return SourCorrosionResult(
            method="H₂S General Corrosion",
            corrosion_rate_mm_per_year=0.0,
            h2s_partial_pressure_bar=h2s_partial_pressure_bar,
            mechanism="none",
            description="H₂S partial pressure below sour service threshold (0.003 bar).",
            notes=["No significant H₂S-related general corrosion expected."],
        )

    # H₂S corrosion rate model (simplified from de Waard & Lotz 1995)
    t_k = temperature_c + 273.15

    if ph2s < 0.1:
        # Low H₂S: accelerating regime
        cr_h2s = 0.1 + 2.5 * ph2s * math.exp(-1000.0 / t_k)
    elif ph2s < 1.0:
        # Moderate H₂S: FeS protective film forms
        cr_h2s = 0.35 + 0.15 * math.log10(ph2s) * math.exp(-1200.0 / t_k)
    else:
        # High H₂S: rate plateaus as FeS film stabilizes
        cr_h2s = 0.5 * math.exp(-1200.0 / t_k) * (1.0 + 0.1 * math.log10(ph2s))

    # CO₂ interaction: in mixed CO₂/H₂S, the FeS film may be disrupted
    if co2_partial_pressure_bar > 0.1 and ph2s < 0.5:
        cr_h2s *= 1.3  # Moderate interaction effect

    cr_h2s = max(0.0, min(cr_h2s, 10.0))

    mechanism = "sour_corrosion" if ph2s >= 0.003 else "minimal"

    notes = []
    if ph2s >= 0.3:
        notes.append(
            f"H₂S p={ph2s:.3f} bar — NACE MR0175 sour service criteria applies. "
            "SSC/HIC assessment required."
        )
    if temperature_c > 60:
        notes.append("High temperature may reduce H₂S solubility but accelerate kinetics.")

    return SourCorrosionResult(
        method="H₂S General Corrosion (de Waard-Lotz)",
        corrosion_rate_mm_per_year=round(cr_h2s, 4),
        h2s_partial_pressure_bar=h2s_partial_pressure_bar,
        mechanism=mechanism,
        description=(
            f"H₂S-related corrosion rate: {cr_h2s:.4f} mm/yr at {temperature_c}°C, "
            f"pH₂S={ph2s:.3f} bar"
        ),
        notes=notes,
    )


# ── Combined Sweet/Sour Assessment ──────────────────────────────────

def assess_sweet_sour_corrosion(
    temperature_c: float,
    co2_partial_pressure_bar: float,
    h2s_partial_pressure_bar: float,
    ph: float = 4.0,
    velocity_ms: float = 1.0,
    pipe_diameter_mm: float = 100.0,
    method: str = "norsok",
) -> SweetSourResult:
    """
    Combined CO₂ + H₂S corrosion assessment.

    When both CO₂ and H₂S are present, the interaction is complex:
    - At H₂S/CO₂ ratio < 0.01: CO₂ dominates
    - At H₂S/CO₂ ratio 0.01–0.1: mixed regime
    - At H₂S/CO₂ ratio > 0.1: H₂S dominates (FeS film protection)
    """
    # CO₂ component
    co2_result = None
    if co2_partial_pressure_bar > 0:
        if method.lower() == "norsok":
            co2_result = norsok_m506(temperature_c, co2_partial_pressure_bar, ph, velocity_ms, pipe_diameter_mm)
        else:
            co2_result = dewaard_milliams_1975(temperature_c, co2_partial_pressure_bar, ph, velocity_ms)

    # H₂S component
    h2s_result = None
    if h2s_partial_pressure_bar > 0:
        h2s_result = h2s_corrosion_rate(
            temperature_c, h2s_partial_pressure_bar, co2_partial_pressure_bar, ph
        )

    # Interaction model
    cr_co2 = co2_result.corrosion_rate_mm_per_year if co2_result else 0.0
    cr_h2s = h2s_result.corrosion_rate_mm_per_year if h2s_result else 0.0

    if cr_co2 == 0 and cr_h2s == 0:
        combined = 0.0
        dominant = "none"
    elif cr_co2 == 0:
        combined = cr_h2s
        dominant = "h2s"
    elif cr_h2s == 0:
        combined = cr_co2
        dominant = "co2"
    else:
        ratio = h2s_partial_pressure_bar / max(co2_partial_pressure_bar, 0.001)
        if ratio < 0.01:
            # CO₂ dominated — H₂S slightly enhances
            combined = cr_co2 * (1.0 + 0.1 * ratio)
            dominant = "co2"
        elif ratio < 0.1:
            # Mixed — competitive FeS/FeCO₃ film
            combined = max(cr_co2, cr_h2s) * 0.9  # Some mutual inhibition
            dominant = "mixed"
        else:
            # H₂S dominated — FeS film may protect against CO₂
            combined = cr_h2s * 1.1
            dominant = "h2s"

    warnings: list[str] = []
    recommendations: list[str] = []

    if h2s_partial_pressure_bar >= 0.003:
        warnings.append(
            f"SOUR SERVICE: H₂S partial pressure = {h2s_partial_pressure_bar:.3f} bar "
            "meets NACE MR0175/ISO 15156 sour service criteria."
        )
        recommendations.append("Perform SSC/HIC screening per NACE MR0175.")
        recommendations.append("Select materials from ISO 15156-2/3 Table A approved lists.")

    if co2_partial_pressure_bar > 1.0:
        warnings.append(
            f"HIGH CO₂: pCO₂ = {co2_partial_pressure_bar:.1f} bar — aggressive sweet corrosion expected."
        )
        recommendations.append("Consider corrosion inhibitor (film-forming amine) injection.")

    if combined > 1.0:
        warnings.append(
            f"High combined corrosion rate ({combined:.3f} mm/yr) — "
            "may require alloy upgrade or enhanced inhibition."
        )

    return SweetSourResult(
        co2_result=co2_result,
        h2s_result=h2s_result,
        combined_rate_mm_per_year=round(combined, 4),
        dominant_mechanism=dominant,
        warnings=warnings,
        recommendations=recommendations,
    )
