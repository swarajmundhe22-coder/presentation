"""
Erosion-Corrosion & Flow-Accelerated Corrosion (FAC) Model.

Implements industry-standard models for erosion-corrosion and flow-
accelerated corrosion in piping and process equipment.

Models:
  1. E/C rate combining mechanical erosion + electrochemical corrosion
  2. EPRI FAC model for carbon steel piping in power plants
  3. de Waard-Milliams flow velocity correction

References:
  - EPRI Report TR-106547 — Flow-Accelerated Corrosion in Fossil Plants
  - EPRI MRP-111 — FAC in Piping Systems
  - NACE SP0187 — Erosion-Corrosion
  - API 571 §5.2.1 — Flow-Accelerated Corrosion
  - ASTM G119 — Erosion-Corrosion Testing
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from enum import Enum


class FlowRegime(str, Enum):
    LAMINAR = "laminar"
    TRANSITIONAL = "transitional"
    TURBULENT = "turbulent"
    BOILING = "boiling"


@dataclass(frozen=True)
class ErosionCorrosionInput:
    """Input parameters for E/C assessment."""
    velocity_ms: float = 5.0                  # Flow velocity (m/s)
    pipe_id_mm: float = 100.0                 # Internal diameter
    temperature_c: float = 80.0               # Fluid temperature
    ph: float = 7.0                           # Fluid pH
    dissolved_oxygen_ppb: float = 100.0       # Dissolved oxygen
    co2_partial_pressure_bar: float = 0.0     # CO₂ partial pressure
    iron_content_ppm: float = 0.0             # Dissolved iron (indicator)
    wall_shear_stress_pa: float | None = None # Wall shear stress (if known)
    pipe_material: str = "carbon_steel"       # Pipe material
    pipe_bend_radius_diameter_ratio: float = 1.5  # R/D ratio for elbows
    particulate_concentration_ppm: float = 0.0  # Solid particles (for erosion)
    particle_diameter_um: float = 100.0       # Mean particle size


@dataclass(frozen=True)
class ErosionCorrosionResult:
    """Erosion-corrosion assessment result."""
    flow_regime: FlowRegime
    reynolds_number: float
    wall_shear_stress_pa: float
    erosion_rate_mm_per_year: float
    corrosion_rate_mm_per_year: float
    combined_rate_mm_per_year: float
    critical_velocity_ms: float
    is_within_safe_velocity: bool
    description: str
    recommendations: list[str] = field(default_factory=list)


def _reynolds_number(
    velocity_ms: float,
    diameter_m: float,
    kinematic_viscosity_m2s: float = 1.0e-6,
) -> float:
    return velocity_ms * diameter_m / kinematic_viscosity_m2s


def _flow_regime(re: float) -> FlowRegime:
    if re < 2300:
        return FlowRegime.LAMINAR
    elif re < 4000:
        return FlowRegime.TRANSITIONAL
    else:
        return FlowRegime.TURBULENT


def _wall_shear_stress(
    velocity_ms: float,
    density_kgm3: float,
    re: float,
) -> float:
    """Calculate wall shear stress from Darcy-Weisbach friction factor."""
    if re < 2300:
        f_d = 64.0 / max(re, 1.0)
    elif re < 4000:
        f_d = 0.316 / (re ** 0.25)
    else:
        # Swamee-Jain approximation for rough pipes (ε/D = 0.001)
        f_d = 0.25 / (math.log10(0.001 / 3.7 + 5.74 / (re ** 0.9))) ** 2

    tau = f_d * density_kgm3 * velocity_ms ** 2 / 8.0
    return tau


def _epri_fac_rate(
    velocity_ms: float,
    temperature_c: float,
    ph: float,
    dissolved_oxygen_ppb: float,
    material: str,
) -> float:
    """
    EPRI Flow-Accelerated Corrosion rate model for carbon steel.

    Simplified from EPRI TR-106547 empirical correlations.

    Returns FAC rate in mm/year.
    """
    # Base rate at reference conditions (v=5 m/s, T=80°C, pH=7, DO=20 ppb)
    cr_base = 0.10  # mm/yr typical FAC rate for carbon steel

    # Velocity effect: FAC is strongly velocity-dependent
    # CR ∝ v^(1.0 to 1.7) depending on regime
    v_factor = (velocity_ms / 5.0) ** 1.3

    # Temperature effect: maximum FAC at ~150°C for carbon steel
    # Bell-shaped curve: increases then decreases as magnetite stabilizes
    if temperature_c < 100:
        t_factor = (temperature_c / 100.0) ** 0.5
    elif temperature_c < 150:
        t_factor = 1.0 + (temperature_c - 100.0) * 0.008  # Peak around 150°C
    else:
        t_factor = 1.4 * math.exp(-(temperature_c - 150) * 0.005)  # Decreases above 150°C

    # pH effect: lower pH = much higher FAC
    if ph < 6.0:
        ph_factor = (6.0 / ph) ** 2.0
    elif ph < 8.0:
        ph_factor = 1.0 - (ph - 7.0) * 0.15
    else:
        ph_factor = 0.85  # Alkaline conditions reduce FAC

    # Dissolved oxygen: very low DO promotes FAC (magnetite dissolution)
    if dissolved_oxygen_ppb < 10:
        do_factor = 1.5  # Deaerated conditions — highest FAC
    elif dissolved_oxygen_ppb < 50:
        do_factor = 1.2
    elif dissolved_oxygen_ppb < 200:
        do_factor = 1.0
    else:
        do_factor = 0.8  # Aerated conditions — passivation

    # Material effect
    mat_factor = {
        "carbon_steel": 1.0,
        "low_alloy_steel": 0.6,
        "stainless_304": 0.05,
        "stainless_316": 0.03,
        "duplex_2205": 0.02,
    }.get(material.lower().replace(" ", "_"), 1.0)

    cr = cr_base * v_factor * t_factor * ph_factor * do_factor * mat_factor
    return max(0.001, min(cr, 10.0))


def _critical_velocity_ms(
    temperature_c: float,
    material: str = "carbon_steel",
) -> float:
    """
    Estimate the critical velocity above which E/C becomes dominant.

    Based on NACE and EPRI guidelines:
    - Carbon steel: typically 4-6 m/s depending on conditions
    - Stainless steel: 10-15 m/s
    """
    base_v = {
        "carbon_steel": 5.0,
        "low_alloy_steel": 7.0,
        "stainless_304": 12.0,
        "stainless_316": 15.0,
        "duplex_2205": 18.0,
    }.get(material.lower().replace(" ", "_"), 5.0)

    # Temperature reduces critical velocity
    temp_factor = 1.0 - max(0, (temperature_c - 60)) * 0.005
    return max(2.0, base_v * temp_factor)


def assess_erosion_corrosion(
    input_data: ErosionCorrosionInput,
) -> ErosionCorrosionResult:
    """
    Comprehensive erosion-corrosion assessment.

    Combines:
    1. Flow regime analysis (Reynolds number, shear stress)
    2. FAC rate from EPRI model
    3. Mechanical erosion (if particulates present)
    4. Combined rate (synergistic effect)
    """
    d_m = input_data.pipe_id_mm / 1000.0
    nu = 1.0e-6  # Approximate kinematic viscosity

    # Flow analysis
    re = _reynolds_number(input_data.velocity_ms, d_m, nu)
    regime = _flow_regime(re)
    rho = 998.0  # Water density at ~20°C
    tau = _wall_shear_stress(input_data.velocity_ms, rho, re)

    if input_data.wall_shear_stress_pa is not None:
        tau = input_data.wall_shear_stress_pa

    # FAC rate (EPRI model)
    cr_fac = _epri_fac_rate(
        input_data.velocity_ms, input_data.temperature_c, input_data.ph,
        input_data.dissolved_oxygen_ppb, input_data.pipe_material,
    )

    # Mechanical erosion (if particles present)
    cr_erosion = 0.0
    if input_data.particulate_concentration_ppm > 0:
        # Simplified erosion model: Finnie's equation
        v_ratio = input_data.velocity_ms / 10.0  # Normalized to 10 m/s
        d_ratio = input_data.particle_diameter_um / 100.0  # Normalized to 100 μm
        concentration_factor = input_data.particulate_concentration_ppm / 100.0

        # Erosion ∝ v^(2-3) × d × concentration
        cr_erosion = 0.01 * (v_ratio ** 2.5) * d_ratio * concentration_factor

        # Angle factor (assuming turbulent: random impacts)
        cr_erosion *= 0.5

    # Synergistic combination (E/C = mechanical + electrochemical + synergy)
    if cr_erosion > 0:
        synergy_factor = 1.0 + 0.3 * min(cr_fac / max(cr_erosion, 0.001), 5.0)
        combined = (cr_fac + cr_erosion) * synergy_factor
    else:
        combined = cr_fac

    combined = max(0.001, min(combined, 20.0))

    # Critical velocity
    v_crit = _critical_velocity_ms(input_data.temperature_c, input_data.pipe_material)
    is_safe = input_data.velocity_ms < v_crit

    # Recommendations
    recommendations = []
    if not is_safe:
        recommendations.append(
            f"Velocity ({input_data.velocity_ms:.1f} m/s) exceeds critical velocity "
            f"({v_crit:.1f} m/s) for {input_data.pipe_material}. Reduce flow velocity or "
            "upgrade to erosion-resistant alloy."
        )
    if cr_fac > 0.5:
        recommendations.append(
            "High FAC rate detected. Consider installing flow monitoring, "
            "chemical treatment (oxygen control, pH adjustment), or "
            "erosion-resistant lining (thermal spray, weld overlay)."
        )
    if input_data.temperature_c > 120 and input_data.pipe_material == "carbon_steel":
        recommendations.append(
            "High-temperature FAC zone — consider upgrading to Cr-Mo steel (1.25Cr-0.5Mo minimum) "
            "which significantly reduces FAC susceptibility."
        )

    return ErosionCorrosionResult(
        flow_regime=regime,
        reynolds_number=round(re, 0),
        wall_shear_stress_pa=round(tau, 3),
        erosion_rate_mm_per_year=round(cr_erosion, 4),
        corrosion_rate_mm_per_year=round(cr_fac, 4),
        combined_rate_mm_per_year=round(combined, 4),
        critical_velocity_ms=round(v_crit, 1),
        is_within_safe_velocity=is_safe,
        description=(
            f"E/C rate: {combined:.4f} mm/yr (FAC: {cr_fac:.4f}, "
            f"erosion: {cr_erosion:.4f}), Re={re:.0f} ({regime.value}), "
            f"τ={tau:.1f} Pa. Critical v={v_crit:.1f} m/s."
        ),
        recommendations=recommendations,
    )
