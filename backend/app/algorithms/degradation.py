from app.algorithms.safe_math import safe_divide, clamp, validate_inputs


def corrosion_rate_mm_per_year(
    mass_loss_g: float,
    density_g_cm3: float,
    area_cm2: float,
    exposure_time_h: float,
    conversion_constant: float = 87600.0,
) -> float:
    """
    Uniform corrosion penetration rate:
        CR (mm/year) = K * W / (rho * A * t)

    Where K=87600 when W is grams, rho g/cm^3, A cm^2, t hours.

    Handles edge cases: zero/negative inputs, NaN, Inf.
    """
    # Validate inputs — raises ValueError for NaN/Inf
    try:
        validate_inputs(
            mass_loss_g=mass_loss_g,
            density_g_cm3=density_g_cm3,
            area_cm2=area_cm2,
            exposure_time_h=exposure_time_h,
        )
    except ValueError:
        return 0.0

    if any(x <= 0 for x in [density_g_cm3, area_cm2, exposure_time_h]):
        return 0.0

    if mass_loss_g < 0:
        return 0.0

    rate = safe_divide(
        conversion_constant * mass_loss_g,
        density_g_cm3 * area_cm2 * exposure_time_h,
        0.0,
    )
    return max(rate, 0.0)
