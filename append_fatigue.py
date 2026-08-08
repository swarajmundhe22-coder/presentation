import os

algo = "backend/app/algorithms"
path = os.path.join(algo, "fatigue_engine.py")

# Read existing content
with open(path) as f:
    existing = f.read()

print(f"Existing {path}: {len(existing)} chars")

# Write complete fatigue engine
with open(path, "w") as f:
    f.write('''"""
Fatigue and Fracture Mechanics Engine.
S-N curves (Basquin), Palmgren-Miner cumulative damage, Paris Law crack propagation.
References: EN 1993-1-9, BS 7608, ASME BPVC Section VIII Div 2, API 579-1
"""

from __future__ import annotations
import math
from dataclasses import dataclass
from enum import Enum


class FatigueLoadType(str, Enum):
    CONSTANT_AMPLITUDE = "constant_amplitude"
    VARIABLE_AMPLITUDE = "variable_amplitude"
    RANDOM = "random"


@dataclass(frozen=True)
class SNeqCurveParams:
    """S-N curve parameters: N = C * Sa^(-m) (Basquin)."""
    material: str
    fatigue_class: str
    m_exponent: float
    logC: float
    endurance_limit_mpa: float
    description: str


# EN 1993-1-9 FAT classes for structural steel details
S_N_CURVES: dict[str, list[SNeqCurveParams]] = {
    "carbon_steel": [
        SNeqCurveParams("carbon_steel", "FAT100", 3.0, 12.301, 52.0, "Base metal, as-rolled"),
        SNeqCurveParams("carbon_steel", "FAT90", 3.0, 12.255, 47.0, "Butt weld, ground flush, 100% NDE"),
        SNeqCurveParams("carbon_steel", "FAT80", 3.0, 12.204, 41.0, "Butt weld as-welded, 100% NDE"),
        SNeqCurveParams("carbon_steel", "FAT71", 3.0, 12.151, 37.0, "Butt weld as-welded, normal NDE"),
        SNeqCurveParams("carbon_steel", "FAT63", 3.0, 12.099, 33.0, "Cruciform joint, full penetration"),
        SNeqCurveParams("carbon_steel", "FAT56", 3.0, 12.042, 29.0, "Transverse stiffener welded to web"),
        SNeqCurveParams("carbon_steel", "FAT50", 3.0, 11.989, 26.0, "Longitudinal welded attachment"),
        SNeqCurveParams("carbon_steel", "FAT45", 3.0, 11.931, 23.0, "Transverse attachment welded on edge"),
        SNeqCurveParams("carbon_steel", "FAT40", 3.0, 11.872, 21.0, "Non-load-carrying welded detail"),
        SNeqCurveParams("carbon_steel", "FAT36", 3.0, 11.821, 19.0, "Complex connection with stress concentration"),
    ],
    "stainless_steel": [
        SNeqCurveParams("stainless_steel", "FAT100", 3.5, 13.577, 48.0, "Austenitic base metal, polished"),
        SNeqCurveParams("stainless_steel", "FAT80", 3.5, 13.477, 38.0, "Welded joint, post-weld treated"),
        SNeqCurveParams("stainless_steel", "FAT63", 3.5, 13.374, 30.0, "Welded joint as-welded"),
    ],
    "aluminum": [
        SNeqCurveParams("aluminum", "Al-Base", 4.0, 14.70, 38.0, "Aluminum 5083-H321 base metal"),
        SNeqCurveParams("aluminum", "Al-Weld", 4.0, 14.30, 22.0, "Aluminum welded joint"),
    ],
}


def get_sn_params(material: str, detail: str | None = None) -> SNeqCurveParams | None:
    curves = S_N_CURVES.get(material, [])
    if not curves:
        return None
    if detail:
        for c in curves:
            if c.fatigue_class == detail:
                return c
    return curves[0]


def cycles_to_failure(stress_range_mpa: float, sn: SNeqCurveParams) -> float:
    """Cycles to failure using Basquin: N = C * Sa^(-m)."""
    sa = stress_range_mpa / 2.0
    if sa <= 0:
        return 1e12
    if sa <= sn.endurance_limit_mpa:
        return 1e8
    C = 10.0 ** sn.logC
    N = C * (sa ** (-sn.m_exponent))
    return max(1.0, min(N, 1e12))


def miner_damage(stress_blocks: list[tuple[float, int]], sn: SNeqCurveParams) -> float:
    """Palmgren-Miner cumulative damage: D = sum(n_i/N_i)."""
    total = 0.0
    for s, n in stress_blocks:
        if s > 0 and n > 0:
            total += n / cycles_to_failure(s, sn)
    return total


def fatigue_life_years(stress_ranges: list[float], cycles_per_block: list[int],
                       blocks_per_year: float, material: str = "carbon_steel",
                       detail: str | None = None) -> tuple[float, float, str]:
    """Estimate fatigue life in years from variable amplitude loading."""
    sn = get_sn_params(material, detail)
    if not sn:
        return 0.0, 0.0, "unknown"
    dpy = miner_damage(list(zip(stress_ranges, cycles_per_block)), sn) * blocks_per_year
    if dpy <= 0:
        return 100.0, 0.0, "infinite"
    life = 1.0 / dpy
    if life >= 100:
        cls = "infinite"
    elif life >= 50:
        cls = "very_high"
    elif life >= 25:
        cls = "high"
    elif life >= 10:
        cls = "moderate"
    elif life >= 5:
        cls = "limited"
    else:
        cls = "critical"
    return life, dpy, cls


@dataclass(frozen=True)
class ParisLawParams:
    """Paris Law parameters for fatigue crack propagation."""
    material: str
    C: float
    m: float
    Delta_K_th: float
    KIC: float
    environment: str


PARIS_LAWS: dict[str, list[ParisLawParams]] = {
    "carbon_steel": [
        ParisLawParams("carbon_steel", 2.1e-13, 3.0, 7.0, 120.0, "air"),
        ParisLawParams("carbon_steel", 5.6e-13, 3.0, 5.0, 80.0, "marine"),
        ParisLawParams("carbon_steel", 8.5e-13, 3.0, 4.0, 60.0, "corrosive"),
    ],
    "stainless_steel": [
        ParisLawParams("stainless_steel", 1.5e-13, 3.2, 8.0, 150.0, "air"),
        ParisLawParams("stainless_steel", 3.2e-13, 3.2, 6.0, 100.0, "marine"),
    ],
}


def get_paris(material: str, env: str = "air") -> ParisLawParams | None:
    """Get Paris Law parameters for material and environment."""
    plist = PARIS_LAWS.get(material, [])
    for p in plist:
        if p.environment == env:
            return p
    return plist[0] if plist else None


def stress_intensity(stress_mpa: float, crack_m: float, Y: float = 1.12) -> float:
    """Stress intensity factor: K = Y * sigma * sqrt(pi * a)."""
    if crack_m <= 0:
        return 0.0
    return Y * stress_mpa * math.sqrt(math.pi * crack_m)


def paris_dadn(delta_K: float, p: ParisLawParams) -> float:
    """Paris Law: da/dN = C * (Delta_K)^m."""
    if delta_K <= p.Delta_K_th:
        return 0.0
    return p.C * (delta_K ** p.m)


def crack_growth_life(initial_m: float, critical_m: float, stress_range_mpa: float,
                      material: str = "carbon_steel", env: str = "air") -> float:
    """Calculate fatigue crack growth life using Paris Law integration."""
    p = get_paris(material, env)
    if not p or initial_m >= critical_m:
        return 0.0
    da = (critical_m - initial_m) / 1000.0
    a = initial_m
    cycles = 0.0
    while a < critical_m and cycles < 1e10:
        dk = stress_intensity(stress_range_mpa, a)
        r = paris_dadn(dk, p)
        if r <= 0:
            return 1e12
        cycles += da / r
        a += da
    return cycles


@dataclass
class CorrosionFatigueResult:
    """Combined corrosion-fatigue assessment."""
    material: str
    corrosion_rate_mm_per_year: float
    fatigue_life_no_corrosion_years: float
    fatigue_life_with_corrosion_years: float
    damage_ratio: float
    governing_mode: str
    recommended_inspection_days: int
    remaining_crack_growth_life_cycles: int


def assess_corrosion_fatigue(material: str = "carbon_steel",
                             corrosion_rate_mm_per_year: float = 0.05,
                             stress_range_mpa: float = 50.0,
                             cycles_per_year: float = 100000.0,
                             wall_thickness_m: float = 0.012) -> CorrosionFatigueResult:
    """Assess combined corrosion-fatigue damage for structural integrity."""
    sn = get_sn_params(material)
    nf = cycles_to_failure(stress_range_mpa, sn) if sn else 1e8
    pure_fatigue = nf / max(cycles_per_year, 1)
    
    critical_loss = wall_thickness_m * 1000.0 * 0.5
    corrosion_only = critical_loss / max(corrosion_rate_mm_per_year, 0.001)
    
    if corrosion_rate_mm_per_year > 0.05:
        env = "corrosive"
    elif corrosion_rate_mm_per_year > 0.02:
        env = "marine"
    else:
        env = "air"
    
    critical_crack = wall_thickness_m * 0.8
    crack_cycles = crack_growth_life(0.0005, critical_crack, stress_range_mpa, material, env)
    crack_yrs = crack_cycles / max(cycles_per_year, 1)
    
    combined =
