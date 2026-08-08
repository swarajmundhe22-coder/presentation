import math
from app.algorithms.safe_math import safe_divide, clamp, validate_inputs, safe_log, safe_float


def faraday_mass_loss(
    current_a: float,
    duration_s: float,
    molar_mass_g_mol: float,
    electrons_exchanged: int,
    faraday_constant_c_mol: float = 96485.33212,
) -> float:
    """
    Faraday's Law mass loss estimate:
        m = (I * t * M) / (n * F)

    Returns grams of material dissolved.

    Handles edge cases: zero/negative inputs, NaN, Inf.
    """
    try:
        validate_inputs(
            current_a=current_a,
            duration_s=duration_s,
            molar_mass_g_mol=molar_mass_g_mol,
        )
    except ValueError:
        return 0.0

    if current_a <= 0 or duration_s <= 0 or molar_mass_g_mol <= 0 or electrons_exchanged <= 0:
        return 0.0

    return safe_divide(
        current_a * duration_s * molar_mass_g_mol,
        electrons_exchanged * faraday_constant_c_mol,
        0.0,
    )


def nernst_potential(
    standard_potential_v: float,
    temperature_k: float,
    reaction_quotient: float,
    electrons_exchanged: int,
    gas_constant_j_mol_k: float = 8.314462618,
    faraday_constant_c_mol: float = 96485.33212,
) -> float:
    """
    Nernst equation:
        E = E0 - (R * T / (n * F)) * ln(Q)

    Returns electrode potential in volts.

    Handles edge cases: Q <= 0, NaN, Inf, extreme temperatures.
    """
    try:
        validate_inputs(
            standard_potential_v=standard_potential_v,
            temperature_k=temperature_k,
            reaction_quotient=reaction_quotient,
        )
    except ValueError:
        return standard_potential_v

    if reaction_quotient <= 0:
        return standard_potential_v  # No correction possible

    if temperature_k <= 0 or electrons_exchanged <= 0:
        return standard_potential_v

    rt_over_nf = safe_divide(
        gas_constant_j_mol_k * temperature_k,
        electrons_exchanged * faraday_constant_c_mol,
        0.0,
    )
    ln_q = safe_log(reaction_quotient, 0.0)
    return standard_potential_v - rt_over_nf * ln_q
