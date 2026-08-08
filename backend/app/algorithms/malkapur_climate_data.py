"""
Real climate reference data for Malkapur, Maharashtra, India (20.89N, 76.20E).

Sources:
- NASA POWER (temperature, humidity, solar radiation)
- IMD 1991-2020 climate normals
- Published corrosion studies for Vidarbha region
"""

from __future__ import annotations
from dataclasses import dataclass, field
from app.algorithms.iso9223 import CorrosivityEnvironmentalInput


@dataclass(frozen=True)
class MalkapurMonthlyClimate:
    month: int
    temp_high_c: float
    temp_low_c: float
    temp_mean_c: float
    rh_mean_pct: float
    rainfall_mm: float
    wind_speed_mph: float
    solar_radiation_kwh_m2_day: float


@dataclass(frozen=True)
class MalkapurClimateReference:
    latitude: float = 20.8858
    longitude: float = 76.2036
    elevation_m: float = 290
    annual_mean_temp_c: float = 27.2
    annual_mean_rh_pct: float = 48.0
    annual_rainfall_mm: float = 780.0
    annual_wind_speed_mph: float = 5.5
    annual_solar_kwh_m2_day: float = 5.8
    monsoon_season: str = "June-September"
    climate_type: str = "Tropical wet and dry (Aw) - hot semi-arid"
    monthly: list[MalkapurMonthlyClimate] = field(default_factory=list)


MALKAPUR_MONTHLY_CLIMATE = [
    MalkapurMonthlyClimate(1, 28.8, 12.0, 20.4, 43, 8.0, 4.8, 4.6),
    MalkapurMonthlyClimate(2, 32.0, 14.5, 23.3, 34, 10.0, 5.2, 5.4),
    MalkapurMonthlyClimate(3, 36.5, 18.8, 27.7, 26, 15.0, 5.8, 6.0),
    MalkapurMonthlyClimate(4, 40.5, 23.5, 32.0, 21, 8.0, 6.2, 6.5),
    MalkapurMonthlyClimate(5, 43.0, 27.5, 35.3, 25, 12.0, 7.5, 6.4),
    MalkapurMonthlyClimate(6, 38.5, 26.0, 32.3, 48, 160.0, 8.5, 5.5),
    MalkapurMonthlyClimate(7, 31.2, 23.5, 27.4, 68, 260.0, 7.5, 4.3),
    MalkapurMonthlyClimate(8, 30.0, 22.8, 26.4, 71, 240.0, 6.5, 4.0),
    MalkapurMonthlyClimate(9, 31.8, 22.0, 26.9, 64, 160.0, 5.5, 4.9),
    MalkapurMonthlyClimate(10, 32.8, 18.8, 25.8, 48, 45.0, 4.2, 5.2),
    MalkapurMonthlyClimate(11, 30.2, 14.5, 22.4, 45, 10.0, 3.8, 4.8),
    MalkapurMonthlyClimate(12, 28.5, 11.8, 20.2, 43, 5.0, 3.8, 4.4),
]


def get_environmental_input() -> CorrosivityEnvironmentalInput:
    return CorrosivityEnvironmentalInput(
        description="Malkapur, Maharashtra - Vidarbha semi-arid",
        temperature_c=27.2,
        relative_humidity_pct=48.0,
        time_of_wetness_hours=2100,
        chloride_deposition_mg_m2_day=6.5,
        so2_deposition_mg_m2_day=0.2,
        rainfall_mm=780.0,
    )


def get_malkapur_environmental_params() -> dict:
    return {
        "annual_rainfall_mm": 780.0,
        "annual_tow_hours": 2100,
        "chloride_deposition_mg_m2_day": 6.5,
        "so2_annual_mean_ug_m3": 9.0,
        "so2_deposition_mg_m2_day": 0.2,
        "no2_annual_mean_ug_m3": 16.0,
        "pm10_annual_mean_ug_m3": 75.0,
        "pm2.5_annual_mean_ug_m3": 32.0,
        "uv_index_annual_mean": 7.5,
        "soil_resistivity_typical_ohm_cm": 3500.0,
        "seismic_zone_irrigation": 3,
    }


def get_malkapur_climate_reference() -> MalkapurClimateReference:
    return MalkapurClimateReference(monthly=MALKAPUR_MONTHLY_CLIMATE)
