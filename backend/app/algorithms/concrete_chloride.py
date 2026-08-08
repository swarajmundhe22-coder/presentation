"""
Concrete Chloride Ingress Model — Fick's Second Law.

Implements time-dependent chloride diffusion and time-to-initiation
for reinforced concrete structures exposed to chloride environments.

The model predicts:
  1. Chloride concentration profile C(x, t) at depth x and time t
  2. Time to corrosion initiation (when Cl⁻ at rebar depth exceeds critical)
  3. Chloride diffusion coefficient and its environmental dependence
  4. Service life estimation for marine/splash-zone exposure

References:
  - Fick's Second Law of diffusion
  - NT BUILD 492 — Chloride migration coefficient
  - fib Model Code 2010 — Service Life Design
  - ISO 16204 — Service Life Design of Concrete Structures
  - DuraCrete — Probabilistic Service Life Prediction
  - AASHTO LRFD — Bridge Design Specifications (chloride limits)
"""
from __future__ import annotations

import math
from dataclasses import dataclass
from enum import Enum


class ExposureClass(str, Enum):
    """Chloride exposure classes per EN 206-1 / fib Model Code."""
    XS1 = "XS1"    # Exposed to airborne salt but not in direct contact
    XS2 = "XS2"    # Permanently submerged
    XS3 = "XS3"    # Tidal, splash and spray zones
    XD1 = "XD1"    # Exposed to airborne salt not in direct contact
    XD2 = "XD2"    # Wet, rarely dry
    XD3 = "XD3"    # Cyclic wet and dry (most aggressive for RC)
    XF1 = "XF1"    # Moderate water absorption, no freeze-thaw
    XF2 = "XF2"    # High water absorption, no freeze-thaw
    XF3 = "XF3"    # Moderate water absorption, freeze-thaw with de-icing
    XF4 = "XF4"    # High water absorption, freeze-thaw with de-icing


@dataclass(frozen=True)
class ChlorideIngressInput:
    """Input parameters for chloride ingress modelling."""
    concrete_grade: str = "M30"            # Concrete grade (M20–M60)
    w_c_ratio: float = 0.45                # Water/cement ratio
    cement_type: str = "opc"               # opc, ppc, psc, slag, silica_fume
    cover_depth_mm: float = 40.0           # Concrete cover to rebar
    exposure_class: ExposureClass = ExposureClass.XS3
    surface_chloride_pct: float = 0.6      # Surface chloride (% by weight of cement)
    critical_chloride_pct: float = 0.4     # Threshold for corrosion initiation
    temperature_c: float = 25.0            # Mean annual temperature
    relative_humidity_pct: float = 70.0    # Mean annual RH
    structure_age_years: float = 0.0       # Current age (for assessment)
    design_life_years: float = 50.0        # Target design life
    chloride_diffusivity_m2_per_s: float | None = None  # Measured value (if available)


@dataclass(frozen=True)
class ChlorideIngressResult:
    """Chloride ingress prediction result."""
    effective_diffusion_coeff_m2_per_s: float
    surface_chloride_pct: float
    critical_chloride_pct: float
    cover_depth_mm: float
    time_to_initiation_years: float
    chloride_at_rebar_pct: float           # At current age
    passes_design_life: bool               # Whether structure meets target
    description: str
    reference: str


# ── Chloride diffusion coefficient models ────────────────────────────

def _apparent_diffusion_coefficient(
    w_c_ratio: float,
    cement_type: str,
    temperature_c: float,
    age_years: float = 28.0,
) -> float:
    """
    Estimate apparent chloride diffusion coefficient.

    Uses the fib Model Code 2010 approach:
      D_app = D_RCM,0 × k_e × k_t × k_c × k_T × t⁻ᵅ

    Where D_RCM,0 is the migration coefficient at 28 days,
    and α is the age factor.

    Reference: fib Model Code 2010, Section 5.3
    """
    # Base D_RCM,0 at 28 days (m²/s) from literature
    # Thomas & Bamforth (2009), fib Bulletin 34
    base_d = {
        "opc": 12.0e-12,           # Pure OPC
        "ppc": 8.0e-12,            # OPC + fly ash
        "psc": 7.0e-12,            # OPC + slag
        "slag": 6.0e-12,           # GGBS
        "silica_fume": 4.0e-12,    # Silica fume
        "ggbfs": 6.0e-12,          # Ground granulated blast furnace slag
    }.get(cement_type.lower(), 12.0e-12)

    # w/c ratio effect (Stutterich & Gjørv, 1982)
    # D increases approximately exponentially with w/c
    wc_factor = math.exp(12.0 * (w_c_ratio - 0.45))

    # Temperature effect (Arrhenius) — NT Build 492 correction
    # Ref temperature = 20°C, activation energy ~44 kJ/mol for OPC
    e_a = 44000.0  # J/mol
    r_gas = 8.314  # J/(mol·K)
    t_ref_k = 293.15
    t_k = temperature_c + 273.15
    temp_factor = math.exp(e_a / r_gas * (1.0 / t_ref_k - 1.0 / t_k))

    # Age factor (fib Model Code 2010) — diffusion decreases over time
    # as hydration products fill pore space
    # Reference: fib Bulletin 34, Thomas & Bamforth (2009)
    alpha = {
        "opc": 0.30,
        "ppc": 0.60,
        "psc": 0.45,
        "slag": 0.65,
        "ggbfs": 0.65,          # GGBFS: same as slag (ground granulated blast furnace slag)
        "silica_fume": 0.50,
        "sf_ggbfs": 0.55,       # Silica fume + GGBFS blend
        "sf_fly_ash": 0.55,     # Silica fume + fly ash blend
    }.get(cement_type.lower(), 0.30)

    age_factor = (28.0 / max(age_years, 28.0)) ** alpha

    d_app = base_d * wc_factor * temp_factor * age_factor
    d_app = max(1.0e-13, min(d_app, 1.0e-10))  # Physical bounds

    return d_app


def _surface_chloride_concentration(
    exposure_class: ExposureClass,
    concrete_grade: str,
) -> float:
    """
    Surface chloride concentration (Cs) as % by weight of cement.

    Values from fib Model Code 2010 and Tuutti (1982).
    """
    # Base values by exposure class (% by weight of cement)
    base_cs = {
        ExposureClass.XS1: 0.3,
        ExposureClass.XS2: 2.5,
        ExposureClass.XS3: 5.0,
        ExposureClass.XD1: 0.3,
        ExposureClass.XD2: 1.5,
        ExposureClass.XD3: 3.0,
    }.get(exposure_class, 1.5)

    # Higher-grade concrete has lower surface chloride (denser matrix)
    grade_map = {
        "M20": 1.2, "M25": 1.1, "M30": 1.0, "M35": 0.95,
        "M40": 0.9, "M50": 0.85, "M60": 0.8,
    }
    grade_factor = grade_map.get(concrete_grade.upper(), 1.0)

    return base_cs * grade_factor


# ── Fick's Second Law solution ───────────────────────────────────────

def chloride_concentration(
    depth_mm: float,
    time_years: float,
    surface_chloride_pct: float,
    diffusion_coeff_m2_per_s: float,
    initial_chloride_pct: float = 0.0,
) -> float:
    """
    Fick's Second Law — semi-infinite diffusion solution.

    C(x, t) = C_s × [1 - erf(x / (2√(D×t)))]

    Where:
      C_s = surface chloride concentration (% by weight of cement)
      x   = depth from exposed surface (m)
      t   = exposure time (s)
      D   = apparent diffusion coefficient (m²/s)
      erf = error function

    Returns: chloride concentration at depth x at time t (% by weight of cement)
    """
    x_m = depth_mm / 1000.0
    t_s = time_years * 365.25 * 24.0 * 3600.0
    D = diffusion_coeff_m2_per_s

    if t_s <= 0 or D <= 0:
        return initial_chloride_pct

    arg = x_m / (2.0 * math.sqrt(D * t_s))

    # Abramowitz & Stegun approximation for erf (error < 1.5 × 10⁻⁷)
    # erf(x) ≈ 1 - (a₁t + a₂t² + a₃t³) × exp(-x²)
    # where t = 1 / (1 + px), p = 0.3275911
    if arg > 5.0:
        erf_val = 1.0  # Essentially full penetration
    else:
        p = 0.3275911
        t_val = 1.0 / (1.0 + p * arg)
        a1 = 0.254829592
        a2 = -0.284496736
        a3 = 1.421413741
        a4 = -1.453152027
        a5 = 1.061405429
        erf_val = 1.0 - (a1 * t_val + a2 * t_val**2 + a3 * t_val**3 +
                         a4 * t_val**4 + a5 * t_val**5) * math.exp(-arg**2)

    c = surface_chloride_pct * (1.0 - erf_val)
    c = max(initial_chloride_pct, c)
    return c


def time_to_chloride_initiation(
    surface_chloride_pct: float,
    critical_chloride_pct: float,
    diffusion_coeff_m2_per_s: float,
    cover_depth_mm: float,
) -> float:
    """
    Calculate time to corrosion initiation.

    Find t such that C(cover_depth, t) = C_critical

    Inverse of Fick's Second Law:
      t = x² / (4 × D × [erf⁻¹(1 - C_crit/C_s)]²)
    """
    x_m = cover_depth_mm / 1000.0
    D = diffusion_coeff_m2_per_s

    if D <= 0 or surface_chloride_pct <= 0:
        return 999.0  # Essentially infinite life

    ratio = critical_chloride_pct / surface_chloride_pct
    if ratio >= 1.0:
        return 999.0  # Surface Cl already below critical — no risk

    # erf⁻¹(1 - ratio) — Newton's method approximation
    y = 1.0 - ratio  # This is the argument to erf⁻¹
    if y <= 0:
        return 999.0

    # Approximate erf⁻¹ using rational approximation (Abramowitz & Stegun)
    # For y in (0, 1): erf⁻¹(y) ≈ polynomial in ln(1/(1-y²))
    if y < 0.8:
        # For smaller arguments
        ln_term = math.log(1.0 / max(y * (2.0 - y), 1e-10))
        erf_inv = math.sqrt(ln_term) * (
            1.0 + (-0.140012 + (-0.0839819 - 0.0114736 * ln_term) * ln_term)
            / (1.0 + (0.619413 + 0.2387555 * ln_term) * ln_term)
        )
    else:
        # For larger arguments
        sqrt_ln = math.sqrt(-math.log((1.0 - y) * math.sqrt(math.pi)))
        erf_inv = sqrt_ln - (2.515517 + 0.802853 * sqrt_ln + 0.010328 * sqrt_ln**2) / \
                       (1.0 + 1.432788 * sqrt_ln + 0.189269 * sqrt_ln**2 + 0.001308 * sqrt_ln**3)

    if erf_inv <= 0:
        return 999.0

    t_years = (x_m ** 2) / (4.0 * D * erf_inv ** 2)
    t_years /= (365.25 * 24.0 * 3600.0)  # Convert seconds to years

    return min(max(0.0, t_years), 999.0)


# ── Main assessment API ──────────────────────────────────────────────

def assess_chloride_ingress(
    input_data: ChlorideIngressInput,
) -> ChlorideIngressResult:
    """
    Complete chloride ingress assessment for a reinforced concrete element.

    Calculates:
    1. Effective diffusion coefficient
    2. Chloride profile at current age
    3. Time to initiation (when Cl⁻ at rebar depth = C_crit)
    4. Whether design life is met
    """
    # Calculate effective diffusion coefficient
    if input_data.chloride_diffusivity_m2_per_s is not None:
        D_eff = input_data.chloride_diffusivity_m2_per_s
    else:
        D_eff = _apparent_diffusion_coefficient(
            input_data.w_c_ratio,
            input_data.cement_type,
            input_data.temperature_c,
        )

    # Surface chloride concentration
    Cs = input_data.surface_chloride_pct
    if Cs <= 0:
        Cs = _surface_chloride_concentration(
            input_data.exposure_class, input_data.concrete_grade
        )

    # Chloride at rebar depth at current age
    if input_data.structure_age_years > 0:
        Cl_at_rebar = chloride_concentration(
            input_data.cover_depth_mm,
            input_data.structure_age_years,
            Cs, D_eff,
        )
    else:
        Cl_at_rebar = 0.0

    # Time to initiation
    t_init = time_to_chloride_initiation(
        Cs, input_data.critical_chloride_pct, D_eff, input_data.cover_depth_mm
    )

    # Design life check
    passes = t_init >= input_data.design_life_years

    # Description
    if passes:
        desc = (
            f"Chloride ingress assessment PASSES for {input_data.design_life_years:.0f}-year design life. "
            f"Estimated time to initiation: {t_init:.0f} years. "
            f"Current Cl⁻ at rebar depth ({input_data.cover_depth_mm:.0f} mm): "
            f"{Cl_at_rebar:.3f}% vs critical {input_data.critical_chloride_pct:.1f}%."
        )
    else:
        desc = (
            f"⚠️ Chloride ingress assessment FAILS for {input_data.design_life_years:.0f}-year design life. "
            f"Estimated time to initiation: {t_init:.0f} years — "
            f"insufficient cover or diffusion coefficient too high."
        )

    return ChlorideIngressResult(
        effective_diffusion_coeff_m2_per_s=D_eff,
        surface_chloride_pct=Cs,
        critical_chloride_pct=input_data.critical_chloride_pct,
        cover_depth_mm=input_data.cover_depth_mm,
        time_to_initiation_years=round(t_init, 1),
        chloride_at_rebar_pct=round(Cl_at_rebar, 4),
        passes_design_life=passes,
        description=desc,
        reference="fib Model Code 2010, Fick's Second Law",
    )
