"""
Cathodic Protection Design Module — DNV-RP-B401 / NACE SP0169.

Provides sacrificial anode and impressed current CP system design
calculations for buried and submerged steel structures.

Models implemented:
  1. Sacrificial anode sizing and consumption (Al-Zn-In, Zn, Mg alloys)
  2. Impressed current system design (anode bed resistance, current demand)
  3. CP potential distribution along pipeline
  4. Anode life calculation per DNV-RP-B401

References:
  - DNV-RP-B401 (2021) — Cathodic Protection Design
  - NACE SP0169-2013 — Control of External Corrosion on Underground Piping
  - NACE SP0176-2007 — Corrosion Control for Steel Offshore Structures
  - ISO 15589-2:2015 — Cathodic Protection of Pipeline Systems
  - NACE SP0177-2013 — Control of Stray Current Corrosion
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from enum import Enum


class AnodeMaterial(str, Enum):
    ALUMINIUM = "aluminium"        # Al-5%Zn-0.02%In
    ZINC = "zinc"                  # High-purity zinc
    MAGNESIUM = "magnesium"        # Mg-Mn alloy
    COMPOSITE = "composite"        # Al-Zn-In + Zn hybrid


class StructureType(str, Enum):
    PIPELINE = "pipeline"
    TANK = "tank"
    OFFSHORE_PLATFORM = "offshore_platform"
    JETTY = "jetty"
    GENERIC = "generic"


@dataclass(frozen=True)
class CPDesignInput:
    """Input parameters for CP system design."""
    structure_type: StructureType = StructureType.PIPELINE
    steel_surface_area_m2: float = 100.0
    design_current_density_ma_m2: float = 10.0   # Required CP current density
    design_life_years: float = 25.0
    soil_resistivity_ohm_cm: float = 3000.0
    seawater_resistivity_ohm_cm: float = 25.0
    anode_material: AnodeMaterial = AnodeMaterial.ALUMINIUM
    pipe_od_mm: float = 300.0                     # For pipeline CP
    pipe_wall_thickness_mm: float = 10.0
    is_marine: bool = False
    cathodic_protection_potential_mv: float = -850.0  # vs Cu/CuSO₄


@dataclass(frozen=True)
class AnodeProperties:
    """Physical properties of sacrificial anode materials."""
    material: AnodeMaterial
    density_kg_m3: float
    theoretical_capacity_ah_kg: float
    actual_capacity_ah_kg: float        # Including efficiency
    driving_potential_v: float           # vs Cu/CuSO₄ in seawater
    consumption_rate_kg_ah: float        # Inverse of capacity
    description: str


ANODE_PROPERTIES: dict[AnodeMaterial, AnodeProperties] = {
    AnodeMaterial.ALUMINIUM: AnodeProperties(
        AnodeMaterial.ALUMINIUM, 2700.0, 2980.0, 2500.0, -1.05,
        1.0 / 2500.0, "Aluminium Al-Zn-In alloy — DNV-RP-B401 compliant"
    ),
    AnodeMaterial.ZINC: AnodeProperties(
        AnodeMaterial.ZINC, 7135.0, 820.0, 780.0, -1.10,
        1.0 / 780.0, "High-purity zinc — traditional marine anode"
    ),
    AnodeMaterial.MAGNESIUM: AnodeProperties(
        AnodeMaterial.MAGNESIUM, 1740.0, 2200.0, 1800.0, -1.55,
        1.0 / 1800.0, "Magnesium Mg-Mn alloy — high driving voltage for high-resistance soils"
    ),
    AnodeMaterial.COMPOSITE: AnodeProperties(
        AnodeMaterial.COMPOSITE, 3500.0, 1800.0, 1500.0, -1.10,
        1.0 / 1500.0, "Composite Al-Zn-In + Zn hybrid"
    ),
}


@dataclass(frozen=True)
class SacrificialAnodeDesignResult:
    """Result of sacrificial anode CP system design."""
    total_current_required_a: float
    anode_output_per_unit_a: float
    number_of_anodes: int
    total_anode_mass_kg: float
    anode_life_years: float
    anode_spacing_m: float
    anode_material: AnodeMaterial
    description: str
    notes: list[str] = field(default_factory=list)


@dataclass(frozen=True)
class ImpressedCurrentDesignResult:
    """Result of impressed current CP system design."""
    total_current_required_a: float
    rectifier_voltage_v: float
    rectifier_current_a: float
    anode_bed_resistance_ohm: float
    number_of_anodes: int
    cable_resistance_ohm: float
    description: str
    notes: list[str] = field(default_factory=list)


def design_sacrificial_anode_cp(
    input_data: CPDesignInput,
) -> SacrificialAnodeDesignResult:
    """
    Design a sacrificial anode cathodic protection system per DNV-RP-B401.

    Calculates:
    1. Total CP current demand
    2. Anode output per unit
    3. Number of anodes required
    4. Total anode mass
    5. Anode service life
    """
    props = ANODE_PROPERTIES[input_data.anode_material]

    # Total current demand (A)
    total_current_a = (
        input_data.steel_surface_area_m2 * input_data.design_current_density_ma_m2 / 1000.0
    )

    # Output of single anode (A)
    # I_anode = E_driving / R_anode
    # Simplified: use DNV-RP-B401 formula for single anode output
    # R = ρ / (2πL) × ln(4L/d) for a cylindrical anode in soil
    # DNV-RP-B401 simplified output:
    #   Al anode: ~0.2 A per anode in seawater, ~0.08 A in soil
    #   Zn anode: ~0.15 A per anode in seawater, ~0.05 A in soil
    #   Mg anode: ~0.4 A per anode in soil

    if input_data.is_marine:
        base_output = {
            AnodeMaterial.ALUMINIUM: 0.20,
            AnodeMaterial.ZINC: 0.15,
            AnodeMaterial.MAGNESIUM: 0.40,
            AnodeMaterial.COMPOSITE: 0.18,
        }.get(input_data.anode_material, 0.15)
    else:
        # Soil output depends on resistivity
        rho_ratio = input_data.soil_resistivity_ohm_cm / 3000.0
        base_output = {
            AnodeMaterial.ALUMINIUM: 0.08 / rho_ratio,
            AnodeMaterial.ZINC: 0.05 / rho_ratio,
            AnodeMaterial.MAGNESIUM: 0.40 / rho_ratio,
            AnodeMaterial.COMPOSITE: 0.07 / rho_ratio,
        }.get(input_data.anode_material, 0.05)

    anode_output_a = max(0.01, base_output)

    # Number of anodes (with 20% safety factor)
    n_anodes = max(1, math.ceil(total_current_a * 1.2 / anode_output_a))

    # Anode mass
    # m = (I × t) / (capacity × utilization_factor)
    # DNV-RP-B401: utilization factor = 0.9 for Al, 0.9 for Zn, 0.5 for Mg
    utilization = {
        AnodeMaterial.ALUMINIUM: 0.9,
        AnodeMaterial.ZINC: 0.9,
        AnodeMaterial.MAGNESIUM: 0.5,
        AnodeMaterial.COMPOSITE: 0.85,
    }.get(input_data.anode_material, 0.8)

    total_charge_ah = total_current_a * input_data.design_life_years * 8760.0
    mass_kg = total_charge_ah * props.consumption_rate_kg_ah / utilization
    mass_per_anode = mass_kg / n_anodes

    # Anode life (with the actual mass per anode)
    charge_per_anode_ah = mass_per_anode * props.actual_capacity_ah_kg * utilization
    anode_life = charge_per_anode_ah / max(anode_output_a, 0.01) / 8760.0

    # Spacing (for linear pipeline)
    pipe_length_m = input_data.steel_surface_area_m2 / (
        math.pi * input_data.pipe_od_mm / 1000.0
    )
    spacing = pipe_length_m / max(n_anodes - 1, 1) if n_anodes > 1 else pipe_length_m

    notes = [
        f"Utilization factor: {utilization:.0%} ({input_data.anode_material.value})",
        f"Mass per anode: {mass_per_anode:.1f} kg",
    ]
    if anode_life < input_data.design_life_years:
        notes.append(
            f"⚠️ Anode life ({anode_life:.1f} yr) < design life ({input_data.design_life_years:.0f} yr). "
            "Increase number or size of anodes."
        )

    return SacrificialAnodeDesignResult(
        total_current_required_a=round(total_current_a, 3),
        anode_output_per_unit_a=round(anode_output_a, 4),
        number_of_anodes=n_anodes,
        total_anode_mass_kg=round(mass_kg, 1),
        anode_life_years=round(anode_life, 1),
        anode_spacing_m=round(spacing, 1),
        anode_material=input_data.anode_material,
        description=(
            f"Sacrificial anode CP: {n_anodes} × {input_data.anode_material.value} anodes "
            f"({mass_per_anode:.1f} kg each), total mass {mass_kg:.0f} kg, "
            f"life {anode_life:.1f} years"
        ),
        notes=notes,
    )


def design_impressed_current_cp(
    input_data: CPDesignInput,
    number_of_anodes: int = 10,
    cable_resistance_ohm: float = 0.5,
    groundbed_resistance_ohm: float = 1.0,
) -> ImpressedCurrentDesignResult:
    """
    Design an impressed current cathodic protection (ICCP) system.

    Calculates rectifier sizing and anode bed requirements.
    """
    total_current_a = (
        input_data.steel_surface_area_m2 * input_data.design_current_density_ma_m2 / 1000.0
    )

    # Anode bed resistance (simplified: linear array in soil)
    rho = input_data.soil_resistivity_ohm_cm * 0.01  # Convert to Ω·m
    n = max(number_of_anodes, 1)
    L_anode = 1.5  # Typical anode length (m)
    d_anode = 0.05  # Typical anode diameter (m)

    # Resistance per anode (Hemer equation for vertical ground rod)
    r_single = rho / (2.0 * math.pi * L_anode) * math.log(2.0 * L_anode / d_anode)

    # Parallel combination
    anode_bed_r = r_single / n if n > 0 else groundbed_resistance_ohm

    # Total circuit resistance
    total_r = anode_bed_r + cable_resistance_ohm + 0.5  # Structure-to-ground resistance

    # Rectifier voltage (Ohm's law + 2V for driving potential)
    drive_voltage = 2.0  # Minimum driving voltage
    rectifier_voltage = total_current_a * total_r + drive_voltage
    rectifier_voltage = max(12.0, rectifier_voltage)  # Minimum practical voltage

    # Rectifier current rating (with 20% margin)
    rectifier_current = total_current_a * 1.2

    notes = [
        f"Groundbed resistance: {anode_bed_r:.2f} Ω ({n} anodes)",
        f"Total circuit resistance: {total_r:.2f} Ω",
        f"Required driving voltage: {rectifier_voltage:.1f} V",
    ]
    if rectifier_voltage > 50:
        notes.append("⚠️ High voltage requirement — consider reducing anode bed resistance.")

    return ImpressedCurrentDesignResult(
        total_current_required_a=round(total_current_a, 3),
        rectifier_voltage_v=round(rectifier_voltage, 1),
        rectifier_current_a=round(rectifier_current, 2),
        anode_bed_resistance_ohm=round(anode_bed_r, 4),
        number_of_anodes=number_of_anodes,
        cable_resistance_ohm=cable_resistance_ohm,
        description=(
            f"ICCP: {rectifier_voltage:.0f}V / {rectifier_current:.1f}A rectifier, "
            f"{n} anodes, groundbed R={anode_bed_r:.2f} Ω"
        ),
        notes=notes,
    )
