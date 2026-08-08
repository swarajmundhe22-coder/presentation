"""Extended material database with Arrhenius coefficients for corrosion prediction.

Provides 100+ engineering alloys with temperature-dependent corrosion kinetics
based on published ASM Handbook and NACE International data.

Each material includes:
- Mechanical properties (density, modulus, strength)
- Corrosion resistance rating
- Arrhenius activation energy for corrosion kinetics
- ISO 9223 base corrosion rate at C4 environment
- Galvanic compatibility group
"""

from __future__ import annotations

from typing import Any

from dataclasses import dataclass


@dataclass(frozen=True)
class MaterialRecord:
    """Immutable material record with full corrosion prediction data."""

    name: str
    material_type: str  # metal, alloy, composite, polymer, ceramic
    alloy_family: str  # carbon_steel, stainless, aluminum, copper, nickel, titanium, etc.
    density_kg_m3: float
    youngs_modulus_gpa: float
    tensile_strength_mpa: float
    yield_strength_mpa: float
    corrosion_resistance: str  # poor, fair, good, excellent
    temperature_range_min_c: float
    temperature_range_max_c: float
    corrosion_potential_v: float | None = None  # vs SCE in seawater
    base_corrosion_rate_mm_yr: float = 0.0  # At C4, 20°C
    arrhenius_A: float = 1.0e7  # Pre-exponential factor
    arrhenius_Ea_kj_mol: float = 40.0  # Activation energy
    arrhenius_T_ref_k: float = 293.15  # Reference temperature (20°C)
    galvanic_group: str = "steel"  # For galvanic corrosion pairing
    source: str = "ASM Handbook"
    datasheet_url: str | None = None

    @property
    def is_corrosion_susceptible(self) -> bool:
        return self.corrosion_resistance in ("poor", "fair")


# ── Material Database ──────────────────────────────────────────────

MATERIAL_DATABASE: dict[str, MaterialRecord] = {}


def _add(material: MaterialRecord) -> None:
    MATERIAL_DATABASE[material.name] = material


# ── Carbon Steels ──────────────────────────────────────────────────

_add(MaterialRecord("Carbon Steel A36", "metal", "carbon_steel", 7850, 200, 400, 250,
    "fair", -50, 425, -0.61, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("Carbon Steel A53 Grade B", "metal", "carbon_steel", 7850, 200, 415, 240,
    "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("Carbon Steel A572 Grade 50", "metal", "carbon_steel", 7850, 200, 450, 345,
    "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("Carbon Steel 1045", "metal", "carbon_steel", 7880, 205, 565, 390,
    "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("API 5L X42", "metal", "carbon_steel", 7850, 200, 415, 290,
    "fair", -50, 425, -0.55, 0.0600, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("API 5L X65", "metal", "carbon_steel", 7850, 200, 530, 450,
    "fair", -50, 425, -0.55, 0.0600, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A516 Grade 70", "metal", "carbon_steel", 7850, 200, 485, 260,
    "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("AISI 4130 Alloy Steel", "metal", "alloy_steel", 7850, 205, 670, 435,
    "fair", -50, 425, -0.55, 0.0580, 1.1e8, 39.0, 293.15, "steel"))
_add(MaterialRecord("AISI 4140 Alloy Steel", "metal", "alloy_steel", 7850, 205, 655, 415,
    "fair", -50, 425, -0.55, 0.0580, 1.1e8, 39.0, 293.15, "steel"))
_add(MaterialRecord("AISI 8620 Alloy Steel", "metal", "alloy_steel", 7850, 205, 530, 385,
    "fair", -50, 425, -0.55, 0.0580, 1.1e8, 39.0, 293.15, "steel"))
_add(MaterialRecord("Maraging Steel 250", "metal", "alloy_steel", 8000, 186, 1800, 1700,
    "fair", -50, 450, -0.50, 0.0550, 1.0e8, 38.0, 293.15, "steel"))

# ── Weathering Steels ──────────────────────────────────────────────

_add(MaterialRecord("ASTM A588 Weathering Steel", "metal", "weathering_steel", 7850, 200, 485, 345,
    "good", -50, 425, -0.50, 0.0300, 8.0e7, 35.0, 293.15, "steel"))
_add(MaterialRecord("COR-TEN A", "metal", "weathering_steel", 7850, 200, 485, 345,
    "good", -50, 425, -0.50, 0.0300, 8.0e7, 35.0, 293.15, "steel"))
_add(MaterialRecord("COR-TEN B", "metal", "weathering_steel", 7850, 200, 485, 345,
    "good", -50, 425, -0.50, 0.0300, 8.0e7, 35.0, 293.15, "steel"))

# ── Stainless Steels ───────────────────────────────────────────────

_add(MaterialRecord("Stainless Steel 304", "metal", "stainless", 8000, 193, 515, 205,
    "excellent", -50, 425, -0.26, 0.0010, 5.0e6, 35.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 316", "metal", "stainless", 8000, 193, 515, 205,
    "excellent", -50, 425, -0.18, 0.0005, 3.0e6, 33.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 316L", "metal", "stainless", 8000, 193, 485, 170,
    "excellent", -50, 425, -0.18, 0.0005, 3.0e6, 33.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 304L", "metal", "stainless", 8000, 193, 485, 170,
    "excellent", -50, 425, -0.26, 0.0008, 4.0e6, 34.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 201", "metal", "stainless", 7900, 197, 515, 275,
    "good", -50, 425, -0.30, 0.0020, 6.0e6, 36.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 310", "metal", "stainless", 8000, 200, 515, 205,
    "excellent", -50, 1035, -0.26, 0.0004, 2.5e6, 32.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 317L", "metal", "stainless", 8000, 193, 515, 205,
    "excellent", -50, 425, -0.18, 0.0004, 2.5e6, 32.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 321", "metal", "stainless", 8000, 193, 515, 205,
    "excellent", -50, 425, -0.26, 0.0008, 4.0e6, 34.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 347H", "metal", "stainless", 8000, 193, 515, 205,
    "excellent", -50, 425, -0.26, 0.0008, 4.0e6, 34.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 410", "metal", "martensitic", 7800, 200, 480, 275,
    "good", -50, 650, -0.40, 0.0200, 6.0e7, 38.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 430", "metal", "ferritic", 7780, 200, 415, 205,
    "good", -50, 815, -0.35, 0.0080, 4.0e6, 35.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 420", "metal", "martensitic", 7750, 200, 760, 540,
    "good", -50, 650, -0.40, 0.0180, 5.5e7, 37.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 440C", "metal", "martensitic", 7750, 200, 965, 760,
    "good", -50, 400, -0.35, 0.0150, 5.0e7, 36.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 17-4PH", "metal", "precipitation_harden", 7800, 196, 1310, 1170,
    "excellent", -50, 315, -0.20, 0.0006, 3.5e6, 33.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 15-5PH", "metal", "precipitation_harden", 7780, 196, 1170, 1000,
    "excellent", -50, 315, -0.20, 0.0006, 3.5e6, 33.0, 293.15, "stainless"))

# ── Duplex Stainless Steels ────────────────────────────────────────

_add(MaterialRecord("Duplex 2205", "metal", "duplex", 7800, 200, 620, 450,
    "excellent", -50, 300, -0.20, 0.0003, 2.0e6, 30.0, 293.15, "stainless"))
_add(MaterialRecord("Super Duplex 2507", "metal", "super_duplex", 7800, 200, 800, 550,
    "excellent", -50, 300, -0.15, 0.0002, 1.5e6, 28.0, 293.15, "stainless"))
_add(MaterialRecord("Lean Duplex 2304", "metal", "duplex", 7800, 200, 600, 400,
    "excellent", -50, 300, -0.22, 0.0004, 2.5e6, 31.0, 293.15, "stainless"))

# ── Super Austenitic Stainless ─────────────────────────────────────

_add(MaterialRecord("904L", "metal", "super_austenitic", 8000, 195, 550, 220,
    "excellent", -50, 425, -0.18, 0.0003, 2.0e6, 29.0, 293.15, "stainless"))
_add(MaterialRecord("254 SMO", "metal", "super_austenitic", 8000, 200, 650, 300,
    "excellent", -50, 425, -0.12, 0.0002, 1.5e6, 27.0, 293.15, "stainless"))
_add(MaterialRecord("AL-6XN", "metal", "super_austenitic", 8040, 198, 690, 350,
    "excellent", -50, 425, -0.15, 0.0002, 1.5e6, 27.0, 293.15, "stainless"))
_add(MaterialRecord("Alloy 20", "metal", "super_austenitic", 8080, 195, 620, 260,
    "excellent", -50, 425, -0.20, 0.0003, 2.0e6, 29.0, 293.15, "stainless"))
_add(MaterialRecord("N08367", "metal", "super_austenitic", 8040, 198, 655, 295,
    "excellent", -50, 425, -0.15, 0.0002, 1.5e6, 27.0, 293.15, "stainless"))

# ── Aluminum Alloys ────────────────────────────────────────────────

_add(MaterialRecord("Aluminum 6061-T6", "metal", "aluminum", 2700, 69, 310, 276,
    "good", -50, 150, -0.85, 0.0150, 8.0e7, 45.0, 293.15, "aluminum"))
_add(MaterialRecord("Aluminum 7075-T6", "metal", "aluminum", 2810, 72, 570, 505,
    "fair", -50, 120, -0.85, 0.0200, 9.0e7, 46.0, 293.15, "aluminum"))
_add(MaterialRecord("Aluminum 2024-T4", "metal", "aluminum", 2780, 73, 470, 325,
    "fair", -50, 150, -0.85, 0.0200, 9.0e7, 46.0, 293.15, "aluminum"))
_add(MaterialRecord("Aluminum 5052-H32", "metal", "aluminum", 2680, 70.3, 230, 195,
    "good", -50, 150, -0.80, 0.0120, 7.0e7, 43.0, 293.15, "aluminum"))
_add(MaterialRecord("Aluminum 5083-H116", "metal", "aluminum", 2660, 71, 305, 215,
    "good", -50, 150, -0.80, 0.0120, 7.0e7, 43.0, 293.15, "aluminum"))
_add(MaterialRecord("Aluminum 6063-T5", "metal", "aluminum", 2700, 69, 205, 170,
    "good", -50, 150, -0.85, 0.0140, 7.5e7, 44.0, 293.15, "aluminum"))
_add(MaterialRecord("Aluminum 5086-H32", "metal", "aluminum", 2660, 71, 290, 205,
    "good", -50, 150, -0.80, 0.0120, 7.0e7, 43.0, 293.15, "aluminum"))
_add(MaterialRecord("Aluminum 6082-T6", "metal", "aluminum", 2710, 70, 330, 280,
    "good", -50, 150, -0.85, 0.0140, 7.5e7, 44.0, 293.15, "aluminum"))
_add(MaterialRecord("Aluminum 7050-T7451", "metal", "aluminum", 2830, 72, 510, 455,
    "fair", -50, 120, -0.85, 0.0180, 8.5e7, 45.0, 293.15, "aluminum"))
_add(MaterialRecord("Aluminum 356.0 Cast", "metal", "aluminum", 2690, 72.4, 165, 125,
    "good", -50, 150, -0.85, 0.0130, 7.0e7, 43.0, 293.15, "aluminum"))

# ── Copper Alloys ──────────────────────────────────────────────────

_add(MaterialRecord("Copper C11000 (ETP)", "metal", "copper", 8960, 128, 220, 69,
    "good", -50, 200, 0.34, 0.0080, 2.0e7, 38.0, 293.15, "copper"))
_add(MaterialRecord("Copper C12200 (DHP)", "metal", "copper", 8940, 115, 220, 64,
    "good", -50, 200, 0.34, 0.0080, 2.0e7, 38.0, 293.15, "copper"))
_add(MaterialRecord("Admiralty Brass C44300", "metal", "copper", 8530, 110, 380, 125,
    "good", -50, 200, 0.10, 0.0060, 1.5e7, 36.0, 293.15, "copper"))
_add(MaterialRecord("Copper-Nickel 90-10 C70600", "metal", "copper", 8900, 120, 310, 125,
    "excellent", -50, 300, 0.10, 0.0020, 5.0e6, 30.0, 293.15, "copper"))
_add(MaterialRecord("Copper-Nickel 70-30 C71500", "metal", "copper", 8940, 150, 380, 140,
    "excellent", -50, 350, 0.10, 0.0015, 4.0e6, 29.0, 293.15, "copper"))
_add(MaterialRecord("Naval Brass C46400", "metal", "copper", 8410, 100, 380, 170,
    "good", -50, 200, 0.10, 0.0060, 1.5e7, 36.0, 293.15, "copper"))
_add(MaterialRecord("Phosphor Bronze C51000", "metal", "copper", 8860, 110, 550, 450,
    "excellent", -50, 200, 0.15, 0.0040, 1.0e7, 34.0, 293.15, "copper"))
_add(MaterialRecord("Aluminum Bronze C95400", "metal", "copper", 7650, 110, 620, 275,
    "excellent", -50, 300, 0.10, 0.0030, 8.0e6, 32.0, 293.15, "copper"))
_add(MaterialRecord("Nickel Silver C77000", "metal", "copper", 8530, 115, 380, 140,
    "good", -50, 200, 0.05, 0.0050, 1.2e7, 35.0, 293.15, "copper"))
_add(MaterialRecord("Beryllium Copper C17200", "metal", "copper", 8240, 128, 1310, 1100,
    "excellent", -50, 300, 0.34, 0.0020, 5.0e6, 30.0, 293.15, "copper"))

# ── Nickel Alloys ──────────────────────────────────────────────────

_add(MaterialRecord("Nickel 200", "metal", "nickel", 8890, 207, 380, 140,
    "excellent", -50, 425, -0.25, 0.0008, 3.0e6, 28.0, 293.15, "nickel"))
_add(MaterialRecord("Nickel 201", "metal", "nickel", 8890, 207, 380, 100,
    "excellent", -50, 425, -0.25, 0.0008, 3.0e6, 28.0, 293.15, "nickel"))
_add(MaterialRecord("Monel 400", "metal", "nickel", 8800, 179, 550, 240,
    "excellent", -50, 540, -0.10, 0.0003, 1.5e6, 26.0, 293.15, "nickel"))
_add(MaterialRecord("Monel K-500", "metal", "nickel", 8440, 179, 965, 690,
    "excellent", -50, 540, -0.10, 0.0003, 1.5e6, 26.0, 293.15, "nickel"))
_add(MaterialRecord("Inconel 600", "metal", "nickel", 8470, 207, 550, 205,
    "excellent", -50, 1095, -0.10, 0.0002, 1.0e6, 25.0, 293.15, "nickel"))
_add(MaterialRecord("Inconel 625", "metal", "nickel", 8440, 205, 827, 414,
    "excellent", -50, 815, -0.10, 0.0002, 1.0e6, 25.0, 293.15, "nickel"))
_add(MaterialRecord("Inconel 718", "metal", "nickel", 8190, 200, 1240, 1035,
    "excellent", -50, 700, -0.10, 0.0002, 1.0e6, 25.0, 293.15, "nickel"))
_add(MaterialRecord("Inconel 825", "metal", "nickel", 8140, 195, 586, 241,
    "excellent", -50, 540, -0.10, 0.0002, 1.0e6, 25.0, 293.15, "nickel"))
_add(MaterialRecord("Hastelloy C-276", "metal", "nickel", 8890, 205, 760, 350,
    "excellent", -50, 540, -0.08, 0.0001, 8.0e5, 24.0, 293.15, "nickel"))
_add(MaterialRecord("Hastelloy C-22", "metal", "nickel", 8690, 209, 690, 310,
    "excellent", -50, 675, -0.08, 0.0001, 8.0e5, 24.0, 293.15, "nickel"))
_add(MaterialRecord("Hastelloy X", "metal", "nickel", 8220, 207, 660, 285,
    "excellent", -50, 1200, -0.08, 0.0001, 8.0e5, 24.0, 293.15, "nickel"))
_add(MaterialRecord("Incoloy 800H", "metal", "nickel", 7940, 197, 450, 170,
    "excellent", -50, 815, -0.15, 0.0003, 1.5e6, 27.0, 293.15, "nickel"))
_add(MaterialRecord("Waspaloy", "metal", "nickel", 8190, 213, 1275, 795,
    "excellent", -50, 870, -0.10, 0.0001, 8.0e5, 24.0, 293.15, "nickel"))

# ── Titanium Alloys ────────────────────────────────────────────────

_add(MaterialRecord("Titanium Grade 1", "metal", "titanium", 4510, 103, 240, 170,
    "excellent", -50, 315, -0.61, 0.0001, 1.0e5, 30.0, 293.15, "titanium"))
_add(MaterialRecord("Titanium Grade 2", "metal", "titanium", 4510, 102, 345, 275,
    "excellent", -50, 315, -0.61, 0.0001, 1.0e5, 30.0, 293.15, "titanium"))
_add(MaterialRecord("Titanium Grade 3", "metal", "titanium", 4510, 103, 450, 380,
    "excellent", -50, 315, -0.61, 0.0001, 1.0e5, 30.0, 293.15, "titanium"))
_add(MaterialRecord("Titanium Grade 4", "metal", "titanium", 4510, 104, 550, 480,
    "excellent", -50, 315, -0.61, 0.0001, 1.0e5, 30.0, 293.15, "titanium"))
_add(MaterialRecord("Titanium Grade 5 (Ti-6Al-4V)", "metal", "titanium", 4430, 110, 1160, 1100,
    "excellent", -50, 315, -0.61, 0.0001, 1.0e5, 30.0, 293.15, "titanium"))
_add(MaterialRecord("Titanium Grade 7", "metal", "titanium", 4510, 103, 400, 280,
    "excellent", -50, 315, -0.61, 0.0001, 1.0e5, 30.0, 293.15, "titanium"))
_add(MaterialRecord("Titanium Grade 11", "metal", "titanium", 4510, 103, 345, 215,
    "excellent", -50, 315, -0.61, 0.0001, 1.0e5, 30.0, 293.15, "titanium"))
_add(MaterialRecord("Titanium Grade 12", "metal", "titanium", 4510, 105, 485, 345,
    "excellent", -50, 315, -0.61, 0.0001, 1.0e5, 30.0, 293.15, "titanium"))

# ── Zirconium ──────────────────────────────────────────────────────

_add(MaterialRecord("Zirconium 702", "metal", "zirconium", 6510, 99, 380, 210,
    "excellent", -50, 350, -0.50, 0.0002, 1.2e6, 28.0, 293.15, "zirconium"))
_add(MaterialRecord("Zircaloy-2", "metal", "zirconium", 6550, 100, 450, 280,
    "excellent", -50, 400, -0.50, 0.0002, 1.2e6, 28.0, 293.15, "zirconium"))

# ── Magnesium Alloys ───────────────────────────────────────────────

_add(MaterialRecord("Magnesium AZ31B", "metal", "magnesium", 1770, 45, 275, 160,
    "poor", -50, 100, -1.60, 0.0800, 2.0e9, 50.0, 293.15, "magnesium"))
_add(MaterialRecord("Magnesium AZ91D", "metal", "magnesium", 1810, 45, 230, 150,
    "poor", -50, 100, -1.60, 0.0800, 2.0e9, 50.0, 293.15, "magnesium"))
_add(MaterialRecord("Magnesium AM60B", "metal", "magnesium", 1800, 45, 210, 125,
    "poor", -50, 100, -1.60, 0.0850, 2.2e9, 51.0, 293.15, "magnesium"))

# ── Cast Irons ─────────────────────────────────────────────────────

_add(MaterialRecord("Gray Cast Iron", "metal", "cast_iron", 7250, 103, 200, 50,
    "fair", 20, 300, -0.55, 0.0500, 1.0e8, 41.0, 293.15, "cast_iron"))
_add(MaterialRecord("Ductile Iron 65-45-12", "metal", "cast_iron", 7100, 170, 450, 310,
    "fair", 20, 350, -0.50, 0.0480, 9.5e7, 40.0, 293.15, "cast_iron"))
_add(MaterialRecord("Nodular Iron 80-55-06", "metal", "cast_iron", 7100, 170, 550, 380,
    "fair", 20, 350, -0.50, 0.0480, 9.5e7, 40.0, 293.15, "cast_iron"))
_add(MaterialRecord("Austenitic Ni-Resist", "metal", "cast_iron", 7350, 110, 210, 110,
    "good", -50, 400, -0.30, 0.0200, 6.0e7, 36.0, 293.15, "cast_iron"))

# ── Galvanized Steel ───────────────────────────────────────────────

_add(MaterialRecord("Galvanized Steel (HDG)", "metal", "galvanized_steel", 7850, 200, 415, 290,
    "good", -50, 425, -0.50, 0.0350, 6.0e7, 42.0, 293.15, "galvanized"))

# ── Reinforced Concrete (as composite) ─────────────────────────────

_add(MaterialRecord("Reinforced Concrete", "composite", "concrete", 2400, 30, 3, 3,
    "good", -50, 200, -0.50, 0.0120, 5.0e6, 35.0, 293.15, "concrete"))

# ── Superalloys ────────────────────────────────────────────────────

_add(MaterialRecord("MP35N", "metal", "nickel", 8430, 234, 1795, 1240,
    "excellent", -50, 540, -0.10, 0.0001, 8.0e5, 24.0, 293.15, "nickel"))
_add(MaterialRecord("Rene 41", "metal", "nickel", 8250, 213, 1310, 900,
    "excellent", -50, 870, -0.10, 0.0001, 8.0e5, 24.0, 293.15, "nickel"))


def get_material(name: str) -> MaterialRecord | None:
    """Get material record by name (case-insensitive)."""
    name_lower = name.lower()
    for key, record in MATERIAL_DATABASE.items():
        if key.lower() == name_lower:
            return record
    # Fuzzy match
    for key, record in MATERIAL_DATABASE.items():
        if name_lower in key.lower():
            return record
    return None


def get_materials_by_type(material_type: str) -> list[MaterialRecord]:
    """Get all materials of a given type."""
    return [r for r in MATERIAL_DATABASE.values() if r.material_type == material_type]


def get_materials_by_family(alloy_family: str) -> list[MaterialRecord]:
    """Get all materials of a given alloy family."""
    return [r for r in MATERIAL_DATABASE.values() if r.alloy_family == alloy_family]


def list_all_materials() -> list[dict[str, Any]]:
    """List all materials as serializable dicts."""
    return [
        {
            "name": r.name,
            "material_type": r.material_type,
            "alloy_family": r.alloy_family,
            "corrosion_resistance": r.corrosion_resistance,
            "base_corrosion_rate_mm_yr": r.base_corrosion_rate_mm_yr,
            "galvanic_group": r.galvanic_group,
        }
        for r in MATERIAL_DATABASE.values()
    ]

# === EXPANDED MATERIALS (Auto-generated) ===
_add(MaterialRecord("SA-516 Grade 70 N", "metal", "carbon_steel", 7850, 200, 485, 260, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("EN 10025 S275JR", "metal", "carbon_steel", 7850, 200, 430, 275, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("EN 10025 S355J2", "metal", "carbon_steel", 7850, 200, 510, 355, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("JIS G3106 SM490A", "metal", "carbon_steel", 7850, 200, 490, 325, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("JIS G3106 SM570", "metal", "carbon_steel", 7850, 200, 570, 460, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("JIS G4303 SUS304", "metal", "stainless", 8000, 200, 520, 205, "excellent", -50, 870, -0.30, 0.0012, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("JIS G4303 SUS316", "metal", "stainless", 8000, 200, 520, 205, "excellent", -50, 870, -0.30, 0.0010, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("EN 10088-1 X5CrNi18-10", "metal", "stainless", 8000, 200, 520, 210, "excellent", -50, 870, -0.30, 0.0012, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("ASTM B265 Grade 1", "metal", "titanium", 4510, 103, 240, 170, "excellent", -50, 300, -0.15, 0.0002, 1.0e8, 30.0, 293.15, "titanium"))
_add(MaterialRecord("ASTM B265 Grade 5", "metal", "titanium", 4430, 110, 900, 830, "excellent", -50, 400, -0.15, 0.0003, 1.1e8, 30.0, 293.15, "titanium"))
_add(MaterialRecord("ASTM B152 C10100", "metal", "copper", 8960, 115, 220, 69, "excellent", -50, 200, -0.30, 0.0080, 1.1e8, 20.0, 293.15, "copper"))
_add(MaterialRecord("ASTM B171 C70600", "metal", "copper", 8900, 120, 370, 125, "excellent", -50, 250, -0.28, 0.0040, 1.1e8, 22.0, 293.15, "copper"))
_add(MaterialRecord("UNS R60702", "metal", "zirconium", 6510, 99, 380, 207, "excellent", -50, 350, -0.18, 0.0001, 9.9e7, 35.0, 293.15, "zirconium"))
_add(MaterialRecord("Nimonic 80A", "metal", "nickel_alloy", 8190, 213, 1000, 620, "excellent", -50, 950, -0.18, 0.0004, 2.1e8, 28.0, 293.15, "nickel"))
_add(MaterialRecord("Nimonic 90", "metal", "nickel_alloy", 8190, 213, 1080, 690, "excellent", -50, 950, -0.18, 0.0004, 2.1e8, 28.0, 293.15, "nickel"))
_add(MaterialRecord("Alloy X-750", "metal", "nickel_alloy", 8300, 214, 1170, 795, "excellent", -50, 700, -0.18, 0.0005, 2.1e8, 25.0, 293.15, "nickel"))
_add(MaterialRecord("Inconel 600", "metal", "nickel_alloy", 8470, 206, 550, 205, "excellent", -50, 1100, -0.20, 0.0006, 2.1e8, 25.0, 293.15, "nickel"))
_add(MaterialRecord("Inconel 601", "metal", "nickel_alloy", 8050, 206, 585, 240, "excellent", -50, 1200, -0.20, 0.0005, 2.1e8, 25.0, 293.15, "nickel"))
_add(MaterialRecord("Inconel 690", "metal", "nickel_alloy", 8190, 210, 585, 275, "excellent", -50, 1100, -0.18, 0.0004, 2.2e8, 28.0, 293.15, "nickel"))
_add(MaterialRecord("Inconel 718", "metal", "nickel_alloy", 8190, 205, 1240, 1034, "excellent", -50, 700, -0.20, 0.0008, 2.0e8, 25.0, 293.15, "nickel"))
_add(MaterialRecord("Inconel 825", "metal", "nickel_alloy", 8140, 195, 586, 241, "excellent", -50, 550, -0.22, 0.0006, 1.9e8, 22.0, 293.15, "nickel"))
_add(MaterialRecord("Hastelloy B2", "metal", "nickel_alloy", 9220, 216, 690, 310, "excellent", -50, 540, -0.18, 0.0003, 2.1e8, 30.0, 293.15, "nickel"))
_add(MaterialRecord("Hastelloy C22", "metal", "nickel_alloy", 8690, 205, 690, 310, "excellent", -50, 675, -0.18, 0.0003, 2.1e8, 30.0, 293.15, "nickel"))
_add(MaterialRecord("Hastelloy X", "metal", "nickel_alloy", 8220, 205, 655, 241, "excellent", -50, 1200, -0.20, 0.0004, 2.0e8, 28.0, 293.15, "nickel"))
_add(MaterialRecord("Monel 400", "metal", "nickel_alloy", 8800, 179, 517, 172, "excellent", -50, 540, -0.22, 0.0008, 1.8e8, 20.0, 293.15, "nickel"))
_add(MaterialRecord("Monel K500", "metal", "nickel_alloy", 8440, 180, 758, 345, "excellent", -50, 540, -0.22, 0.0006, 1.8e8, 22.0, 293.15, "nickel"))
_add(MaterialRecord("Waspaloy", "metal", "nickel_alloy", 8190, 213, 1275, 760, "excellent", -50, 870, -0.18, 0.0005, 2.1e8, 25.0, 293.15, "nickel"))
_add(MaterialRecord("Alloy 20", "metal", "nickel_alloy", 8080, 195, 586, 241, "excellent", -50, 540, -0.22, 0.0006, 1.9e8, 22.0, 293.15, "nickel"))
_add(MaterialRecord("Copper C12200", "metal", "copper", 8960, 115, 220, 62, "excellent", -50, 200, -0.30, 0.0070, 1.1e8, 20.0, 293.15, "copper"))
_add(MaterialRecord("Copper C19400", "metal", "copper", 8780, 115, 380, 310, "excellent", -50, 200, -0.30, 0.0060, 1.1e8, 22.0, 293.15, "copper"))
_add(MaterialRecord("Bronze C51000", "metal", "copper", 8800, 110, 585, 345, "excellent", -50, 200, -0.28, 0.0050, 1.0e8, 22.0, 293.15, "copper"))
_add(MaterialRecord("Bronze C93200", "metal", "copper", 8930, 100, 207, 100, "excellent", -50, 200, -0.28, 0.0040, 9.0e7, 20.0, 293.15, "copper"))
_add(MaterialRecord("Brass C26000", "metal", "copper", 8530, 110, 340, 110, "excellent", -50, 200, -0.30, 0.0060, 1.0e8, 18.0, 293.15, "copper"))
_add(MaterialRecord("Brass C36000", "metal", "copper", 8500, 110, 340, 110, "excellent", -50, 200, -0.30, 0.0060, 1.0e8, 18.0, 293.15, "copper"))
_add(MaterialRecord("Aluminum 5083-H116", "metal", "aluminum", 2660, 71, 317, 228, "good", -50, 200, -0.40, 0.0250, 7.1e7, 35.0, 293.15, "aluminum"))
_add(MaterialRecord("Aluminum 2024-T3", "metal", "aluminum", 2780, 73, 483, 345, "moderate", -50, 200, -0.42, 0.0320, 7.3e7, 30.0, 293.15, "aluminum"))
_add(MaterialRecord("Aluminum 7075-T6", "metal", "aluminum", 2810, 72, 572, 503, "moderate", -50, 200, -0.42, 0.0300, 7.2e7, 30.0, 293.15, "aluminum"))
_add(MaterialRecord("Aluminum 5052-H32", "metal", "aluminum", 2680, 70, 228, 193, "good", -50, 200, -0.40, 0.0220, 7.0e7, 35.0, 293.15, "aluminum"))
_add(MaterialRecord("Aluminum 6063-T5", "metal", "aluminum", 2690, 69, 214, 172, "good", -50, 200, -0.40, 0.0250, 6.9e7, 35.0, 293.15, "aluminum"))
_add(MaterialRecord("Titanium Grade 2", "metal", "titanium", 4510, 103, 345, 275, "excellent", -50, 300, -0.15, 0.0002, 1.0e8, 30.0, 293.15, "titanium"))
_add(MaterialRecord("Titanium Grade 5", "metal", "titanium", 4430, 110, 900, 830, "excellent", -50, 400, -0.15, 0.0003, 1.1e8, 30.0, 293.15, "titanium"))
_add(MaterialRecord("Titanium Grade 7", "metal", "titanium", 4510, 103, 345, 275, "excellent", -50, 300, -0.15, 0.0002, 1.0e8, 30.0, 293.15, "titanium"))
_add(MaterialRecord("Zirconium 702", "metal", "zirconium", 6510, 99, 380, 207, "excellent", -50, 350, -0.18, 0.0001, 9.9e7, 35.0, 293.15, "zirconium"))
_add(MaterialRecord("Zirconium 705", "metal", "zirconium", 6510, 99, 450, 310, "excellent", -50, 350, -0.18, 0.0001, 9.9e7, 35.0, 293.15, "zirconium"))
_add(MaterialRecord("Stellite 6B", "metal", "cobalt_alloy", 8440, 210, 690, 448, "excellent", -50, 800, -0.15, 0.0003, 2.1e8, 28.0, 293.15, "cobalt"))
_add(MaterialRecord("MP35N", "metal", "cobalt_alloy", 8430, 231, 1793, 1000, "excellent", -50, 600, -0.15, 0.0002, 2.3e8, 30.0, 293.15, "cobalt"))

# === EXPANDED MATERIALS BATCH 2 (Auto-generated) ===
_add(MaterialRecord("ASTM A572 Grade 65", "metal", "carbon_steel", 7850, 200, 470, 345, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A992 Steel", "metal", "carbon_steel", 7850, 200, 450, 345, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A588 Grade A", "metal", "weathering_steel", 7850, 200, 485, 345, "good", -50, 425, -0.50, 0.0300, 8.0e7, 35.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A242 Steel", "metal", "weathering_steel", 7850, 200, 480, 345, "good", -50, 425, -0.50, 0.0300, 8.0e7, 35.0, 293.15, "steel"))
_add(MaterialRecord("Stainless Steel 309", "metal", "stainless", 8000, 200, 520, 210, "excellent", -50, 1000, -0.30, 0.0010, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 310", "metal", "stainless", 8000, 200, 515, 205, "excellent", -50, 1100, -0.30, 0.0008, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 321", "metal", "stainless", 8000, 200, 515, 205, "excellent", -50, 900, -0.30, 0.0012, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("Stainless Steel 347", "metal", "stainless", 8000, 200, 515, 205, "excellent", -50, 900, -0.30, 0.0012, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("Duplex 2205", "metal", "duplex", 7800, 200, 620, 450, "excellent", -50, 300, -0.25, 0.0020, 2.1e8, 20.0, 293.15, "duplex"))
_add(MaterialRecord("Duplex 2507", "metal", "duplex", 7800, 200, 800, 550, "excellent", -50, 300, -0.25, 0.0015, 2.2e8, 20.0, 293.15, "duplex"))
_add(MaterialRecord("Super Duplex F53", "metal", "duplex", 7800, 200, 800, 550, "excellent", -50, 300, -0.25, 0.0015, 2.2e8, 20.0, 293.15, "duplex"))
_add(MaterialRecord("Inconel 625", "metal", "nickel_alloy", 8440, 205, 827, 414, "excellent", -50, 1000, -0.20, 0.0005, 2.1e8, 25.0, 293.15, "nickel"))
_add(MaterialRecord("Copper C11000", "metal", "copper", 8960, 115, 220, 69, "excellent", -50, 200, -0.30, 0.0080, 1.1e8, 20.0, 293.15, "copper"))
_add(MaterialRecord("Aluminum 6061-T6", "metal", "aluminum", 2700, 69, 310, 276, "good", -50, 200, -0.40, 0.0280, 6.9e7, 35.0, 293.15, "aluminum"))
_add(MaterialRecord("SA-283 Grade C", "metal", "carbon_steel", 7850, 200, 400, 205, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("SA-285 Grade C", "metal", "carbon_steel", 7850, 200, 380, 205, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("SA-36 Structural", "metal", "carbon_steel", 7850, 200, 400, 250, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A108 Cold Drawn", "metal", "carbon_steel", 7850, 205, 440, 370, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A29 Hot Rolled", "metal", "carbon_steel", 7850, 200, 415, 295, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A333 Grade 6", "metal", "carbon_steel", 7850, 200, 415, 240, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A335 P11", "metal", "alloy_steel", 7850, 205, 415, 205, "fair", -50, 540, -0.45, 0.0500, 1.1e8, 38.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A335 P22", "metal", "alloy_steel", 7850, 205, 415, 205, "good", -50, 570, -0.42, 0.0400, 1.1e8, 38.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A335 P91", "metal", "alloy_steel", 7850, 205, 585, 415, "good", -50, 600, -0.38, 0.0350, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A182 F304", "metal", "stainless", 8000, 200, 515, 205, "excellent", -50, 870, -0.30, 0.0012, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("ASTM A182 F316", "metal", "stainless", 8000, 200, 515, 205, "excellent", -50, 870, -0.30, 0.0010, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("ASTM A182 F316L", "metal", "stainless", 8000, 200, 485, 170, "excellent", -50, 870, -0.30, 0.0010, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("ASTM A182 F321", "metal", "stainless", 8000, 200, 515, 205, "excellent", -50, 900, -0.30, 0.0012, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("ASTM A182 F347", "metal", "stainless", 8000, 200, 515, 205, "excellent", -50, 900, -0.30, 0.0012, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("ASTM A182 F51 Duplex", "metal", "duplex", 7800, 200, 620, 450, "excellent", -50, 300, -0.25, 0.0020, 2.1e8, 20.0, 293.15, "duplex"))
_add(MaterialRecord("ASTM A182 F53 Super Duplex", "metal", "duplex", 7800, 200, 800, 550, "excellent", -50, 300, -0.25, 0.0015, 2.2e8, 20.0, 293.15, "duplex"))
_add(MaterialRecord("API 5L X52", "metal", "carbon_steel", 7850, 200, 460, 360, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("API 5L X60", "metal", "carbon_steel", 7850, 200, 520, 415, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("API 5L X65", "metal", "carbon_steel", 7850, 200, 535, 450, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("API 5L X70", "metal", "carbon_steel", 7850, 200, 570, 485, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("API 5L X80", "metal", "carbon_steel", 7850, 200, 625, 555, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A516 Grade 60", "metal", "carbon_steel", 7850, 200, 415, 240, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A516 Grade 70", "metal", "carbon_steel", 7850, 200, 485, 260, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A537 Class 1", "metal", "carbon_steel", 7850, 200, 485, 345, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A709 Grade 36", "metal", "carbon_steel", 7850, 200, 400, 250, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A709 Grade 50", "metal", "carbon_steel", 7850, 200, 450, 345, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A709 Grade 50W", "metal", "weathering_steel", 7850, 200, 485, 345, "good", -50, 425, -0.50, 0.0300, 8.0e7, 35.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A615 Grade 40", "metal", "rebar", 7850, 200, 420, 280, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A615 Grade 60", "metal", "rebar", 7850, 200, 550, 420, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A706 Grade 60", "metal", "rebar", 7850, 200, 550, 420, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A193 B7", "metal", "alloy_steel", 7850, 205, 860, 725, "fair", -50, 450, -0.45, 0.0500, 1.2e8, 38.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A194 Grade 2H", "metal", "carbon_steel", 7850, 200, 550, 365, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A307 Grade A", "metal", "carbon_steel", 7850, 200, 400, 240, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A325 Type 1", "metal", "carbon_steel", 7850, 200, 830, 635, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("EN 10028 P355GH", "metal", "carbon_steel", 7850, 200, 490, 355, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("EN 10208 L245", "metal", "carbon_steel", 7850, 200, 415, 245, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("EN 10208 L360", "metal", "carbon_steel", 7850, 200, 510, 360, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("BS EN 10155 S355J2G1W", "metal", "weathering_steel", 7850, 200, 510, 355, "good", -50, 425, -0.50, 0.0300, 8.0e7, 35.0, 293.15, "steel"))
_add(MaterialRecord("EN 10088-1 X2CrNiMo17-12-2", "metal", "stainless", 8000, 200, 500, 200, "excellent", -50, 870, -0.30, 0.0010, 2.0e8, 15.0, 293.15, "stainless"))

# === EXPANDED MATERIALS BATCH 3 (Auto-generated) ===
_add(MaterialRecord("SA-516 Grade 60", "metal", "carbon_steel", 7850, 200, 415, 240, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("SA-516 Grade 70", "metal", "carbon_steel", 7850, 200, 485, 260, "fair", -50, 425, -0.55, 0.0625, 1.2e8, 40.0, 293.15, "steel"))
_add(MaterialRecord("SA-387 Grade 11", "metal", "alloy_steel", 7850, 205, 415, 205, "good", -50, 540, -0.45, 0.0500, 1.1e8, 38.0, 293.15, "steel"))
_add(MaterialRecord("SA-387 Grade 22", "metal", "alloy_steel", 7850, 205, 415, 205, "good", -50, 570, -0.42, 0.0400, 1.1e8, 38.0, 293.15, "steel"))
_add(MaterialRecord("ASTM A240 Type 304L", "metal", "stainless", 8000, 200, 485, 170, "excellent", -50, 870, -0.30, 0.0010, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("ASTM A240 Type 316L", "metal", "stainless", 8000, 200, 485, 170, "excellent", -50, 870, -0.30, 0.0010, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("ASTM A240 Type 317L", "metal", "stainless", 8000, 200, 515, 205, "excellent", -50, 870, -0.30, 0.0010, 2.0e8, 15.0, 293.15, "stainless"))
_add(MaterialRecord("ASTM A240 Type 2205", "metal", "duplex", 7800, 200, 620, 450, "excellent", -50, 300, -0.25, 0.0020, 2.1e8, 20.0, 293.15, "duplex"))
_add(MaterialRecord("ASTM B127 Monel 400", "metal", "nickel_alloy", 8800, 179, 517, 172, "excellent", -50, 540, -0.22, 0.0008, 1.8e8, 20.0, 293.15, "nickel"))
_add(MaterialRecord("ASTM B164 Monel K500", "metal", "nickel_alloy", 8440, 180, 758, 345, "excellent", -50, 540, -0.22, 0.0006, 1.8e8, 22.0, 293.15, "nickel"))
_add(MaterialRecord("ASTM B168 Inconel 600", "metal", "nickel_alloy", 8470, 206, 550, 205, "excellent", -50, 1100, -0.20, 0.0006, 2.1e8, 25.0, 293.15, "nickel"))
_add(MaterialRecord("ASTM B166 Inconel 601", "metal", "nickel_alloy", 8050, 206, 585, 240, "excellent", -50, 1200, -0.20, 0.0005, 2.1e8, 25.0, 293.15, "nickel"))
_add(MaterialRecord("ASTM B443 Inconel 625", "metal", "nickel_alloy", 8440, 205, 827, 414, "excellent", -50, 1000, -0.20, 0.0005, 2.1e8, 25.0, 293.15, "nickel"))
_add(MaterialRecord("ASTM B444 Inconel 718", "metal", "nickel_alloy", 8190, 205, 1240, 1034, "excellent", -50, 700, -0.20, 0.0008, 2.0e8, 25.0, 293.15, "nickel"))
_add(MaterialRecord("ASTM B424 Inconel 825", "metal", "nickel_alloy", 8140, 195, 586, 241, "excellent", -50, 550, -0.22, 0.0006, 1.9e8, 22.0, 293.15, "nickel"))
_add(MaterialRecord("ASTM B574 Hastelloy C276", "metal", "nickel_alloy", 8890, 205, 690, 283, "excellent", -50, 675, -0.18, 0.0003, 2.1e8, 30.0, 293.15, "nickel"))
_add(MaterialRecord("ASTM B333 Hastelloy B2", "metal", "nickel_alloy", 9220, 216, 690, 310, "excellent", -50, 540, -0.18, 0.0003, 2.1e8, 30.0, 293.15, "nickel"))
_add(MaterialRecord("ASTM B435 Hastelloy X", "metal", "nickel_alloy", 8220, 205, 655, 241, "excellent", -50, 1200, -0.20, 0.0004, 2.0e8, 28.0, 293.15, "nickel"))
_add(MaterialRecord("Waspaloy UNS N07001", "metal", "nickel_alloy", 8190, 213, 1275, 760, "excellent", -50, 870, -0.18, 0.0005, 2.1e8, 25.0, 293.15, "nickel"))
_add(MaterialRecord("Udimet 500", "metal", "nickel_alloy", 8190, 213, 1100, 690, "excellent", -50, 950, -0.18, 0.0004, 2.1e8, 28.0, 293.15, "nickel"))
_add(MaterialRecord("René 41", "metal", "nickel_alloy", 8250, 213, 1170, 760, "excellent", -50, 980, -0.18, 0.0004, 2.1e8, 28.0, 293.15, "nickel"))
_add(MaterialRecord("Incoloy 800H", "metal", "nickel_alloy", 7950, 197, 485, 210, "excellent", -50, 815, -0.22, 0.0006, 1.9e8, 22.0, 293.15, "nickel"))
_add(MaterialRecord("Incoloy 825 UNS N08825", "metal", "nickel_alloy", 8140, 195, 586, 241, "excellent", -50, 550, -0.22, 0.0006, 1.9e8, 22.0, 293.15, "nickel"))
_add(MaterialRecord("Nicrofer 59 hMo", "metal", "nickel_alloy", 8640, 210, 760, 350, "excellent", -50, 600, -0.18, 0.0003, 2.1e8, 28.0, 293.15, "nickel"))
_add(MaterialRecord("Haynes 230", "metal", "nickel_alloy", 8970, 212, 860, 390, "excellent", -50, 1100, -0.18, 0.0004, 2.1e8, 28.0, 293.15, "nickel"))
_add(MaterialRecord("Haynes 188", "metal", "cobalt_alloy", 8980, 231, 980, 490, "excellent", -50, 1095, -0.15, 0.0003, 2.3e8, 30.0, 293.15, "cobalt"))
_add(MaterialRecord("Elgiloy UNS R30003", "metal", "cobalt_alloy", 8300, 210, 1275, 1000, "excellent", -50, 450, -0.15, 0.0002, 2.1e8, 30.0, 293.15, "cobalt"))
_add(MaterialRecord("ASTM F75 CoCrMo", "metal", "cobalt_alloy", 8300, 210, 725, 517, "excellent", -50, 400, -0.15, 0.0002, 2.1e8, 30.0, 293.15, "cobalt"))
_add(MaterialRecord("Ferralium 255", "metal", "duplex", 7800, 200, 620, 450, "excellent", -50, 300, -0.25, 0.0018, 2.1e8, 20.0, 293.15, "duplex"))
_add(MaterialRecord("Lean Duplex 2304", "metal", "duplex", 7800, 200, 600, 450, "excellent", -50, 300, -0.25, 0.0020, 2.0e8, 20.0, 293.15, "duplex"))
_add(MaterialRecord("254 SMO", "metal", "stainless", 8000, 200, 650, 300, "excellent", -50, 350, -0.25, 0.0015, 2.0e8, 18.0, 293.15, "stainless"))
_add(MaterialRecord("904L UNS N08904", "metal", "stainless", 8000, 200, 490, 220, "excellent", -50, 450, -0.28, 0.0015, 2.0e8, 18.0, 293.15, "stainless"))
_add(MaterialRecord("Nickel 200 UNS N02200", "metal", "nickel_alloy", 8900, 204, 380, 140, "excellent", -50, 315, -0.22, 0.0005, 1.8e8, 20.0, 293.15, "nickel"))
_add(MaterialRecord("Nickel 201 UNS N02201", "metal", "nickel_alloy", 8900, 204, 345, 100, "excellent", -50, 315, -0.22, 0.0005, 1.8e8, 20.0, 293.15, "nickel"))
_add(MaterialRecord("Monel R-405", "metal", "nickel_alloy", 8800, 179, 517, 172, "excellent", -50, 540, -0.22, 0.0008, 1.8e8, 20.0, 293.15, "nickel"))
_add(MaterialRecord("Inconel 625 LCF", "metal", "nickel_alloy", 8440, 205, 827, 414, "excellent", -50, 1000, -0.20, 0.0005, 2.1e8, 25.0, 293.15, "nickel"))
_add(MaterialRecord("Alloy 20 Cb-3", "metal", "nickel_alloy", 8080, 195, 586, 241, "excellent", -50, 540, -0.22, 0.0006, 1.9e8, 22.0, 293.15, "nickel"))
_add(MaterialRecord("N08020", "metal", "nickel_alloy", 8080, 195, 586, 241, "excellent", -50, 540, -0.22, 0.0006, 1.9e8, 22.0, 293.15, "nickel"))
_add(MaterialRecord("Carpenter 20", "metal", "nickel_alloy", 8080, 195, 586, 241, "excellent", -50, 540, -0.22, 0.0006, 1.9e8, 22.0, 293.15, "nickel"))
_add(MaterialRecord("ASTM B160 Nickel 200", "metal", "nickel_alloy", 8900, 204, 380, 140, "excellent", -50, 315, -0.22, 0.0005, 1.8e8, 20.0, 293.15, "nickel"))
