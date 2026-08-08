"""
Validation Framework for Corrosion Predictions.
ISO 9224 guiding values for model calibration and verification.
Compares predicted corrosion rates against standard reference values.
"""
from __future__ import annotations
from dataclasses import dataclass


@dataclass
class ValidationResult:
    model_name: str
    material: str
    environment: str
    predicted_rate_mm_per_year: float
    reference_rate_mm_per_year: float
    error_pct: float
    within_tolerance: bool
    tolerance_pct: float
    notes: str


@dataclass
class ValidationSummary:
    total_checks: int
    passed: int
    failed: int
    max_error_pct: float
    avg_error_pct: float
    results: list[ValidationResult]


# ISO 9224 guiding corrosion rates for carbon steel (mm/year)
# These are standard reference values for atmospheric exposure
ISO9224_CARBON_STEEL_RATES: dict[str, float] = {
    "C1_interior": 0.0013,
    "C2_rural": 0.025,
    "C3_urban": 0.050,
    "C4_industrial": 0.080,
    "C5_marine": 0.200,
    "CX_offshore": 0.700,
}


# Standard corrosion rates for zinc (mm/year)
ISO9224_ZINC_RATES: dict[str, float] = {
    "C1_interior": 0.0001,
    "C2_rural": 0.0007,
    "C3_urban": 0.0021,
    "C4_industrial": 0.0042,
    "C5_marine": 0.0084,
    "CX_offshore": 0.025,
}


# ISO 9223 corrosion rate classification by time of wetness and SO2
# This provides expected corrosivity categories for given environmental params
ENVIRONMENT_CATEGORY_MAP: dict[tuple[str, str, str], str] = {
    ("T1", "P0", "S0"): "C1",
    ("T2", "P0", "S0"): "C1",
    ("T2", "P1", "S0"): "C2",
    ("T3", "P0", "S0"): "C2",
    ("T3", "P1", "S1"): "C3",
    ("T3", "P2", "S1"): "C3",
    ("T4", "P1", "S1"): "C3",
    ("T4", "P2", "S2"): "C4",
    ("T4", "P3", "S2"): "C4",
    ("T5", "P2", "S2"): "C4",
    ("T5", "P3", "S2"): "C5",
    ("T5", "P3", "S3"): "CX",
}


def validate_prediction(
    predicted_rate_mm_per_year: float,
    environment_key: str,
    material: str = "carbon_steel",
    tolerance_pct: float = 30.0,
) -> ValidationResult:
    """Compare predicted corrosion rate against ISO 9224 reference values."""
    if material == "carbon_steel":
        ref_rates = ISO9224_CARBON_STEEL_RATES
    elif material == "zinc":
        ref_rates = ISO9224_ZINC_RATES
    else:
        ref_rates = ISO9224_CARBON_STEEL_RATES
    
    ref_rate = ref_rates.get(environment_key, 0.05)
    if ref_rate > 0:
        error_pct = abs(predicted_rate_mm_per_year - ref_rate) / ref_rate * 100.0
    else:
        error_pct = 0.0 if predicted_rate_mm_per_year == 0 else 100.0
    
    within_tolerance = error_pct <= tolerance_pct
    
    notes = (
        f"Predicted: {predicted_rate_mm_per_year:.6f} mm/yr, "
        f"Reference: {ref_rate:.6f} mm/yr, Error: {error_pct:.1f}%"
    )
    if not within_tolerance:
        notes += f" EXCEEDS tolerance of {tolerance_pct}%"
    
    return ValidationResult(
        model_name="ISO 9223 damage function",
        material=material,
        environment=environment_key,
        predicted_rate_mm_per_year=predicted_rate_mm_per_year,
        reference_rate_mm_per_year=ref_rate,
        error_pct=round(error_pct, 1),
        within_tolerance=within_tolerance,
        tolerance_pct=tolerance_pct,
        notes=notes,
    )



def run_validation_suite(predictions: dict[str, dict[str, float]]) -> ValidationSummary:
    """Run a full validation suite against ISO 9224 reference values."""
    results: list[ValidationResult] = []
    for env_key, rates in predictions.items():
        for material, predicted in rates.items():
            result = validate_prediction(predicted, env_key, material)
            results.append(result)
    
    passed = sum(1 for r in results if r.within_tolerance)
    failed = sum(1 for r in results if not r.within_tolerance)
    errors = [r.error_pct for r in results]
    max_error = max(errors) if errors else 0.0
    avg_error = sum(errors) / len(errors) if errors else 0.0
    
    return ValidationSummary(
        total_checks=len(results),
        passed=passed,
        failed=failed,
        max_error_pct=max_error,
        avg_error_pct=round(avg_error, 1),
        results=results,
    )
