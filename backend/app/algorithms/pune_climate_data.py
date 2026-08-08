"""
Real climate reference data for Pune, Maharashtra, India (18.52N, 73.86E).

Sources:
- NASA POWER (temperature, humidity, solar radiation)
- IMD 1991-2020 climate normals
- CPCB pollution monitoring
"""

from __future__ import annotations
from dataclasses import dataclass, field
from app.algorithms.iso9223 import CorrosivityEnvironmentalInput


@dataclass(frozen=True)
class PuneMonthlyClimate:
    month: int
    temp_high_c: float
    temp_low_c: float
    temp_mean_c: float
    rh_mean_pct: float
    rainfall_mm: float
    wind_speed_mph: float
    solar_radiation_kwh_m2_day: float


@dataclass(frozen=True)
class PuneClimateReference:
    latitude: float = 18.5204
    longitude: float = 73.8567
    elevation_m: float = 560
    annual_mean_temp_c: float = 25.3
    annual_mean_rh_pct: float = 63.0
    annual_rainfall_mm: float = 722.0
    annual_wind_speed_mph: float = 8.5
    annual_solar_kwh_m2_day: float = 5.2
    monsoon_season: str = "June-September"
    climate_type: str = "Tropical wet and dry (Aw)"
    monthly: list[PuneMonthlyClimate] = field(default_factory=list)


PUNE_MONTHLY_CLIMATE = [
    PuneMonthlyClimate(1, 30.3, 11.6, 21.0, 51, 0.8, 7.2, 4.8),
    PuneMonthlyClimate(2, 33.0, 13.2, 23.1, 44, 1.5, 8.0, 5.6),
    PuneMonthlyClimate(3, 36.1, 16.9, 26.5, 38, 5.2, 8.5, 6.2),
    PuneMonthlyClimate(4, 38.1, 20.8, 29.5, 38, 11.5, 9.0, 6.5),
    PuneMonthlyClimate(5, 37.2, 22.6, 29.9, 45, 35.6, 10.2, 6.1),
    PuneMonthlyClimate(6, 31.8, 22.9, 27.4, 65, 152.3, 11.5, 4.8),
    PuneMonthlyClimate(7, 28.2, 22.0, 25.1, 76, 187.2, 12.0, 3.8),
    PuneMonthlyClimate(8, 27.6, 21.4, 24.5, 78, 129.6, 10.8, 3.9),
    PuneMonthlyClimate(9, 30.1, 20.8, 25.4, 71, 108.0, 8.5, 4.8),
    PuneMonthlyClimate(10, 32.1, 18.6, 25.4, 59, 57.1, 6.5, 5.2),
    PuneMonthlyClimate(11, 31.2, 14.9, 23.1, 52, 18.3, 6.2, 4.9),
    PuneMonthlyClimate(12, 29.9, 12.0, 21.0, 51, 4.8, 6.8, 4.6),
]


PUNE_ENVIRONMENTAL_REFERENCE = {
    "so2_annual_mean_ug_m3": 14.5,
    "no2_annual_mean_ug_m3": 38.2,
    "pm10_annual_mean_ug_m3": 98.0,
    "pm25_annual_mean_ug_m3": 42.0,
    "chloride_deposition_mg_m2_day": 15.0,
    "so2_deposition_mg_m2_day": 18.0,
    "annual_tow_hours": 3200.0,
    "seismic_zone_irrigation": 3,
    "soil_resistivity_typical_ohm_cm": 4500.0,
    "uv_index_annual_mean": 7.5,
    "pressure_hpa_annual_mean": 1010.0,
}


def get_pune_climate_reference() -> PuneClimateReference:
    return PuneClimateReference(monthly=list(PUNE_MONTHLY_CLIMATE))


def get_pune_environmental_params() -> dict[str, float]:
    return dict(PUNE_ENVIRONMENTAL_REFERENCE)

def get_environmental_input() -> CorrosivityEnvironmentalInput:
    env = PUNE_ENVIRONMENTAL_REFERENCE
    return CorrosivityEnvironmentalInput(
        annual_mean_temperature_c=25.3,
        annual_mean_rh_pct=63.0,
        so2_deposition_mg_m2_day=env["so2_deposition_mg_m2_day"],
        chloride_deposition_mg_m2_day=env["chloride_deposition_mg_m2_day"],
        tow_hours_per_year=env["annual_tow_hours"],
    )

def get_environmental_input():
    env = PUNE_ENVIRONMENTAL_REFERENCE
    return CorrosivityEnvironmentalInput(
        annual_mean_temperature_c=25.3,
        annual_mean_rh_pct=63.0,
        so2_deposition_mg_m2_day=env['so2_deposition_mg_m2_day'],
        chloride_deposition_mg_m2_day=env['chloride_deposition_mg_m2_day'],
        tow_hours_per_year=env['annual_tow_hours'],
    )

