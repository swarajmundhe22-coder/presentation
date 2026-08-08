"""Monte Carlo Uncertainty Quantification for corrosion rate predictions.

Provides probabilistic corrosion rate estimates with confidence intervals
using Monte Carlo simulation. Each environmental parameter is sampled from
its probability distribution, and the corrosion rate is computed for each
sample to produce a distribution of outcomes.

References:
- ISO 9223:2012 - Corrosivity of atmospheres
- NACE SP0169 - Control of External Corrosion on Underground/Submerged Metallic Piping Systems
- ASTM G102 - Standard Practice for Calculation of Corrosion Rates
"""

from __future__ import annotations

import math
import random  # nosec B311 -- simulation, not security
from dataclasses import dataclass

from app.services.mqtt_sensor_service import (
    classify_iso_category,
    compute_corrosion_rate,
)


@dataclass(frozen=True)
class UncertaintyResult:
    """Result of Monte Carlo uncertainty quantification."""

    nominal_rate_mm_yr: float
    nominal_iso_category: str
    mean_rate_mm_yr: float
    median_rate_mm_yr: float
    std_dev_rate_mm_yr: float
    ci_50_low: float
    ci_50_high: float
    ci_90_low: float
    ci_90_high: float
    ci_95_low: float
    ci_95_high: float
    ci_99_low: float
    ci_99_high: float
    p5: float
    p25: float
    p75: float
    p95: float
    n_simulations: int
    distribution_type: str
    iso_category_mean: str
    iso_category_95_high: str
    sensitivity_ranking: list[tuple[str, float]]

    def to_dict(self) -> dict:
        return {
            "nominal": {
                "rate_mm_yr": self.nominal_rate_mm_yr,
                "iso_category": self.nominal_iso_category,
            },
            "monte_carlo": {
                "mean_mm_yr": self.mean_rate_mm_yr,
                "median_mm_yr": self.median_rate_mm_yr,
                "std_dev_mm_yr": self.std_dev_rate_mm_yr,
                "n_simulations": self.n_simulations,
            },
            "confidence_intervals": {
                "ci_50": {"low": self.ci_50_low, "high": self.ci_50_high},
                "ci_90": {"low": self.ci_90_low, "high": self.ci_90_high},
                "ci_95": {"low": self.ci_95_low, "high": self.ci_95_high},
                "ci_99": {"low": self.ci_99_low, "high": self.ci_99_high},
            },
            "percentiles": {
                "p5": self.p5, "p25": self.p25,
                "p75": self.p75, "p95": self.p95,
            },
            "iso_categories": {
                "mean": self.iso_category_mean,
                "p95_high": self.iso_category_95_high,
            },
            "sensitivity": {
                "ranking": [
                    {"parameter": name, "contribution_pct": round(contrib, 1)}
                    for name, contrib in self.sensitivity_ranking
                ],
            },
        }


def _sample_normal(base: float, sigma_pct: float, rng: random.Random | None = None) -> float:
    """Sample from normal distribution with percentage-based sigma."""
    sigma = base * sigma_pct
    if rng is not None:
        return rng.gauss(base, sigma)
    return random.gauss(base, sigma)


def _sensitivity_analysis(
    temperature_c: float,
    humidity_pct: float,
    chloride_mg_m2_day: float,
    material_type: str,
    so2_ug_m3: float,
    n_samples: int = 200,
    rng: random.Random | None = None,
) -> list[tuple[str, float]]:
    """One-at-a-time sensitivity analysis.

    Varies each parameter independently and measures impact on corrosion rate.
    """
    params = {
        "temperature": (temperature_c, 0.20),
        "humidity": (humidity_pct, 0.20),
        "chloride": (chloride_mg_m2_day, 0.30),
        "so2": (so2_ug_m3, 0.30),
    }

    sensitivities: dict[str, float] = {}

    for name, (base_val, sigma_pct) in params.items():
        rates = []
        for _ in range(n_samples):
            sampled_val = max(0, _sample_normal(base_val, sigma_pct, rng))

            if name == "temperature":
                r = compute_corrosion_rate(sampled_val, humidity_pct, chloride_mg_m2_day, material_type, so2_ug_m3)
            elif name == "humidity":
                r = compute_corrosion_rate(temperature_c, sampled_val, chloride_mg_m2_day, material_type, so2_ug_m3)
            elif name == "chloride":
                r = compute_corrosion_rate(temperature_c, humidity_pct, sampled_val, material_type, so2_ug_m3)
            else:
                r = compute_corrosion_rate(temperature_c, humidity_pct, chloride_mg_m2_day, material_type, sampled_val)
            rates.append(r)

        std_dev = _std_dev(rates)
        sensitivities[name] = std_dev

    total = sum(sensitivities.values()) or 1.0
    return sorted(
        [(name, (val / total) * 100) for name, val in sensitivities.items()],
        key=lambda x: x[1],
        reverse=True,
    )


def _percentile(sorted_data: list[float], p: float) -> float:
    """Compute percentile from sorted data."""
    n = len(sorted_data)
    k = (p / 100) * (n - 1)
    f = math.floor(k)
    c = math.ceil(k)
    if f == c:
        return sorted_data[int(k)]
    return sorted_data[f] * (c - k) + sorted_data[c] * (k - f)


def _std_dev(data: list[float]) -> float:
    """Compute standard deviation."""
    n = len(data)
    if n < 2:
        return 0.0
    mean = sum(data) / n
    variance = sum((x - mean) ** 2 for x in data) / (n - 1)
    return math.sqrt(variance)




def compute_pitting_rate(
    corrosion_rate_mm_yr: float,
    chloride_mg_m2_day: float,
    temperature_c: float,
    material_type: str = "carbon_steel",
) -> dict[str, float]:
    """Compute pitting corrosion rate using critical pitting temperature model.
    
    Pitting is accelerated by chloride concentration and temperature.
    The pitting factor (ratio of max pit depth to uniform corrosion) typically
    ranges from 3-10 for carbon steel in chloride environments.
    
    Reference: ASTM G48 Method A, NACE TM0177
    """
    # Base pitting factor from literature (ASTM G48)
    pitting_factors = {
        "carbon_steel": 5.0,
        "stainless": 3.0,
        "duplex": 2.5,
        "super_duplex": 2.0,
        "aluminum": 8.0,
        "copper": 4.0,
        "nickel": 2.0,
        "titanium": 1.5,
    }
    pf = pitting_factors.get(material_type, 5.0)
    
    # Chloride enhancement factor
    cl_enhancement = min(2.0, 0.5 + (chloride_mg_m2_day / 100))
    
    # Temperature acceleration (pitting accelerates faster than uniform)
    temp_factor = 1.0 + 0.03 * max(0, temperature_c - 20)
    
    pitting_rate = corrosion_rate_mm_yr * pf * cl_enhancement * temp_factor
    
    return {
        "pitting_rate_mm_yr": round(min(pitting_rate, 5.0), 4),
        "pitting_factor": round(pf, 1),
        "chloride_enhancement": round(cl_enhancement, 2),
        "max_pit_depth_mm_10yr": round(min(pitting_rate * 10, 50.0), 2),
    }


def compute_crevice_rate(
    corrosion_rate_mm_yr: float,
    temperature_c: float,
    chloride_mg_m2_day: float,
    material_type: str = "carbon_steel",
    crevice_gap_mm: float = 0.05,
) -> dict[str, float]:
    """Compute crevice corrosion rate using modified Fontana model.
    
    Crevice corrosion occurs in confined geometries where stagnant
    conditions create aggressive micro-environments. Rate depends on
    crevice geometry, temperature, and chloride concentration.
    
    Reference: Fontana & Greene, Corrosion Engineering
    """
    # Crevice geometry factor (smaller gap = more aggressive)
    gap_factor = 1.0 + (0.1 / max(0.01, crevice_gap_mm))
    
    # Temperature factor for crevice
    temp_factor = math.exp(0.05 * max(0, temperature_c - 15))
    
    # Chloride factor
    cl_factor = 1.0 + 0.5 * (chloride_mg_m2_day / 100)
    
    # Crevice attack ratio (typically 2-10x uniform rate)
    crevice_ratios = {
        "carbon_steel": 5.0,
        "stainless": 8.0,
        "duplex": 4.0,
        "aluminum": 6.0,
        "copper": 3.0,
        "nickel": 3.0,
    }
    ratio = crevice_ratios.get(material_type, 5.0)
    
    crevice_rate = corrosion_rate_mm_yr * ratio * gap_factor * temp_factor * cl_factor
    
    return {
        "crevice_rate_mm_yr": round(min(crevice_rate, 10.0), 4),
        "crevice_ratio": round(ratio, 1),
        "gap_factor": round(gap_factor, 2),
        "temperature_factor": round(temp_factor, 2),
    }

def run_monte_carlo(
    temperature_c: float,
    humidity_pct: float,
    chloride_mg_m2_day: float,
    material_type: str = "carbon_steel",
    so2_ug_m3: float = 12.0,
    n_simulations: int = 1000,
    n_sensitivity: int = 200,
    temp_sigma_pct: float = 0.10,
    humidity_sigma_pct: float = 0.08,
    chloride_sigma_pct: float = 0.25,
    so2_sigma_pct: float = 0.20,
    random_seed: int | None = None,
) -> UncertaintyResult:
    """Run Monte Carlo simulation for corrosion rate uncertainty.

    Each environmental parameter is sampled from a normal distribution
    centered on its measured value, with sigma as a percentage of the mean.

    The corrosion rate is computed for each sample to build a distribution
    of possible outcomes, from which confidence intervals are derived.

    Args:
        temperature_c: Measured temperature (Celsius)
        humidity_pct: Measured relative humidity (%)
        chloride_mg_m2_day: Measured chloride deposition (mg/m2/day)
        material_type: Material key
        so2_ug_m3: Measured SO2 deposition (ug/m3)
        n_simulations: Number of Monte Carlo samples (default 1000)
        n_sensitivity: Number of samples per parameter in sensitivity analysis
        temp_sigma_pct: Temperature uncertainty as fraction (default 10%)
        humidity_sigma_pct: Humidity uncertainty (default 8%)
        chloride_sigma_pct: Chloride uncertainty (default 25%)
        so2_sigma_pct: SO2 uncertainty (default 20%)
        random_seed: Optional seed for reproducibility

    Returns:
        UncertaintyResult with full statistics and confidence intervals
    """
    rng = random.Random(random_seed)  # nosec B311

    # Deterministic (nominal) estimate
    nominal_rate = compute_corrosion_rate(
        temperature_c, humidity_pct, chloride_mg_m2_day, material_type, so2_ug_m3
    )
    nominal_iso = classify_iso_category(nominal_rate)

    # Monte Carlo samples
    mc_rates: list[float] = []
    mc_isos: list[str] = []

    for _ in range(n_simulations):
        t_sample = max(-40, _sample_normal(temperature_c, temp_sigma_pct, rng))
        h_sample = max(0, min(100, _sample_normal(humidity_pct, humidity_sigma_pct, rng)))
        cl_sample = max(0, _sample_normal(chloride_mg_m2_day, chloride_sigma_pct, rng))
        so2_sample = max(0, _sample_normal(so2_ug_m3, so2_sigma_pct, rng))

        rate = compute_corrosion_rate(t_sample, h_sample, cl_sample, material_type, so2_sample)
        mc_rates.append(rate)
        mc_isos.append(classify_iso_category(rate))

    # Sort for percentile computation
    mc_rates_sorted = sorted(mc_rates)

    # Statistics
    mean_rate = sum(mc_rates) / len(mc_rates)
    median_rate = _percentile(mc_rates_sorted, 50)
    std_dev = _std_dev(mc_rates)

    # Confidence intervals
    ci_50_low = _percentile(mc_rates_sorted, 25)
    ci_50_high = _percentile(mc_rates_sorted, 75)
    ci_90_low = _percentile(mc_rates_sorted, 5)
    ci_90_high = _percentile(mc_rates_sorted, 95)
    ci_95_low = _percentile(mc_rates_sorted, 2.5)
    ci_95_high = _percentile(mc_rates_sorted, 97.5)
    ci_99_low = _percentile(mc_rates_sorted, 0.5)
    ci_99_high = _percentile(mc_rates_sorted, 99.5)

    # Percentiles
    p5 = _percentile(mc_rates_sorted, 5)
    p25 = _percentile(mc_rates_sorted, 25)
    p75 = _percentile(mc_rates_sorted, 75)
    p95 = _percentile(mc_rates_sorted, 95)

    # ISO categories from MC distribution
    iso_counts: dict[str, int] = {}
    for iso in mc_isos:
        iso_counts[iso] = iso_counts.get(iso, 0) + 1
    iso_category_mean = max(iso_counts, key=iso_counts.get)  # type: ignore[arg-type]
    iso_category_95_high = classify_iso_category(ci_95_high)

    # Sensitivity analysis
    sensitivity = _sensitivity_analysis(
        temperature_c, humidity_pct, chloride_mg_m2_day,
        material_type, so2_ug_m3, n_sensitivity,
    )

    return UncertaintyResult(
        nominal_rate_mm_yr=nominal_rate,
        nominal_iso_category=nominal_iso,
        mean_rate_mm_yr=round(mean_rate, 6),
        median_rate_mm_yr=round(median_rate, 6),
        std_dev_rate_mm_yr=round(std_dev, 6),
        ci_50_low=round(ci_50_low, 6),
        ci_50_high=round(ci_50_high, 6),
        ci_90_low=round(ci_90_low, 6),
        ci_90_high=round(ci_90_high, 6),
        ci_95_low=round(ci_95_low, 6),
        ci_95_high=round(ci_95_high, 6),
        ci_99_low=round(ci_99_low, 6),
        ci_99_high=round(ci_99_high, 6),
        p5=round(p5, 6),
        p25=round(p25, 6),
        p75=round(p75, 6),
        p95=round(p95, 6),
        n_simulations=n_simulations,
        distribution_type="normal_mc",
        iso_category_mean=iso_category_mean,
        iso_category_95_high=iso_category_95_high,
        sensitivity_ranking=sensitivity,
    )
