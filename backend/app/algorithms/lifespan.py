from app.algorithms.safe_math import clamp, safe_divide


def estimate_lifespan_years(
    initial_thickness_mm: float,
    minimum_safe_thickness_mm: float,
    corrosion_rate_mm_per_year: float,
) -> float:
    """Estimate remaining lifespan from thickness loss rate.

    Handles edge cases: zero/negative rate, NaN, Inf, reversed thickness.
    """
    if initial_thickness_mm is None or minimum_safe_thickness_mm is None or corrosion_rate_mm_per_year is None:
        return 0.0
    init = max(0.0, float(initial_thickness_mm))
    min_safe = max(0.0, float(minimum_safe_thickness_mm))
    rate = abs(float(corrosion_rate_mm_per_year)) if corrosion_rate_mm_per_year > 0 else 0.0
    consumable = max(init - min_safe, 0.0)
    if rate <= 1e-15 or consumable <= 1e-15:
        return 99999.0
    return clamp(consumable / rate, 0.0, 99999.0)
