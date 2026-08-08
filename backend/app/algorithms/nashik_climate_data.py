"""
Real climate reference data for Nashik, Maharashtra, India (19.99N, 73.79E).

Sources:
- NASA POWER (temperature, humidity, solar radiation)
- IMD 1991-2020 climate normals
- CPCB pollution monitoring
"""

from __future__ import annotations
from dataclasses import dataclass, field
from app.algorithms.iso9223 import CorrosivityEnvironmentalInput


@dataclass(frozen=True)
class NashikMonthlyClimate:
    month: int
    temp_high_c: float
    temp_low_c: float
    temp_mean_c: float
    rh_mean_pct: float
    rainfall_mm: float
    wind_speed_mph: float
    solar_radiation_kwh_m2_day: float


@dataclass(frozen=True)
class NashikClimateReference:
    latitude: float = 19.9975
    longitude: float = 73.7898
    elevation_m: float = 600
    annual_mean_temp_c: float = 25.0
    annual_mean_rh_pct: float = 62.0
    annual_rainfall_mm: float = 800.0
    annual_wind_speed_mph: float = 7.5
    annual_solar_kwh_m2_day: float = 5.3
    monsoon_season: str = "June-September"
    climate_type: str = "Tropical wet and dry (Aw) - moderate"
    monthly: list[NashikMonthlyClimate] = field(default_factory=list)


NASIK_MONTHLY_CLIMATE = [
    NashikMonthlyClimate(1, 29.2, 11.0, 20.1, 48, 2.0, 5.5, 4.8),
    NashikMonthlyClimate(2, 32.0, 12.8, 22.4, 42, 1.0, 6.0, 5.5),
    NashikMonthlyClimate(3, 35.8, 16.5, 26.2, 36, 3.0, 6.5, 6.2),
    NashikMonthlyClimate(4, 37.4, 20.2, 28.8, 38, 8.0, 7.0, 6.5),
    NashikMonthlyClimate(5, 37.0, 22.5, 29.8, 48, 18.0, 8.5, 6.0),
    NashikMonthlyClimate(6, 32.5, 22.8, 27.7, 68, 145.0, 10.0, 4.8),
    NashikMonthlyClimate(7, 28.5, 22.0, 25.3, 80, 210.0, 11.5, 3.8),
    NashikMonthlyClimate(8, 27.8, 21.4, 24.6, 78, 165.0, 9.5, 3.9),
    NashikMonthlyClimate(9, 29.8, 20.5, 25.2, 72, 130.0, 7.5, 4.8),
    NashikMonthlyClimate(10, 32.2, 18.0, 25.1, 58, 48.0, 5.5, 5.2),
    NashikMonthlyClimate(11, 31.0, 14.5, 22.8, 52, 15.0, 5.0, 4.9),
    NashikMonthlyClimate(12, 29.5, 11.8, 20.7, 50, 5.0, 5.0, 4.6),
]


NASIK_ENVIRONMENTAL_REFERENCE = {
    "so2_annual_mean_ug_m3": 12.0,
    "no2_annual_mean_ug_m3": 30.0,
    "pm10_annual_mean_ug_m3": 80.0,
    "pm25_annual_mean_ug_m3": 34.0,
    "chloride_deposition_mg_m2_day": 10.0,
    "so2_deposition_mg_m2_day": 14.0,
    "annual_tow_hours": 3000.0,
    "seismic_zone_irrigation": 3,
    "soil_resistivity_typical_ohm_cm": 4000.0,
    "uv_index_annual_mean": 7.0,
    "pressure_hpa_annual_mean": 940.0,
}


def get_nashik_climate_reference() -> NashikClimateReference:
    return NashikClimateReference(monthly=list(NASIK_MONTHLY_CLIMATE))


def get_nashik_environmental_params() -> dict[str, float]:
    return dict(NASIK_ENVIRONMENTAL_REFERENCE)

def get_environmental_input() -> CorrosivityEnvironmentalInput:
    env = NASIK_ENVIRONMENTAL_REFERENCE
    return CorrosivityEnvironmentalInput(
        annual_mean_temperature_c=25.0,
        annual_mean_rh_pct=62.0,
        so2_deposition_mg_m2_day=env["so2_deposition_mg_m2_day"],
        chloride_deposition_mg_m2_day=env["chloride_deposition_mg_m2_day"],
        tow_hours_per_year=env["annual_tow_hours"],
    )
