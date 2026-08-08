"""
Real climate reference data for Amravati, Maharashtra, India (20.93N, 77.75E).

Sources:
- NASA POWER (temperature, humidity, solar radiation)
- IMD 1991-2020 climate normals
- CPCB pollution monitoring
- Published corrosion studies for Vidarbha region
"""

from __future__ import annotations
from dataclasses import dataclass, field
from app.algorithms.iso9223 import CorrosivityEnvironmentalInput


@dataclass(frozen=True)
class AmravatiMonthlyClimate:
    month: int
    temp_high_c: float
    temp_low_c: float
    temp_mean_c: float
    rh_mean_pct: float
    rainfall_mm: float
    wind_speed_mph: float
    solar_radiation_kwh_m2_day: float


@dataclass(frozen=True)
class AmravatiClimateReference:
    latitude: float = 20.9333
    longitude: float = 77.7500
    elevation_m: float = 350
    annual_mean_temp_c: float = 27.5
    annual_mean_rh_pct: float = 50.0
    annual_rainfall_mm: float = 850.0
    annual_wind_speed_mph: float = 5.8
    annual_solar_kwh_m2_day: float = 5.7
    monsoon_season: str = "June-September"
    climate_type: str = "Tropical wet and dry (Aw) - hot semi-arid"
    monthly: list[AmravatiMonthlyClimate] = field(default_factory=list)


AMRAVATI_MONTHLY_CLIMATE = [
    AmravatiMonthlyClimate(1, 29.0, 12.5, 20.8, 44, 10.0, 5.0, 4.7),
    AmravatiMonthlyClimate(2, 32.5, 15.0, 23.8, 35, 12.0, 5.5, 5.5),
    AmravatiMonthlyClimate(3, 37.0, 19.2, 28.1, 27, 18.0, 6.0, 6.1),
    AmravatiMonthlyClimate(4, 41.0, 24.0, 32.5, 22, 10.0, 6.5, 6.6),
    AmravatiMonthlyClimate(5, 43.5, 27.8, 35.7, 26, 15.0, 8.0, 6.5),
    AmravatiMonthlyClimate(6, 38.8, 26.2, 32.5, 50, 170.0, 9.0, 5.6),
    AmravatiMonthlyClimate(7, 31.5, 23.8, 27.7, 70, 280.0, 8.0, 4.4),
    AmravatiMonthlyClimate(8, 30.2, 23.0, 26.6, 73, 260.0, 7.0, 4.1),
    AmravatiMonthlyClimate(9, 32.0, 22.2, 27.1, 66, 175.0, 6.0, 5.0),
    AmravatiMonthlyClimate(10, 33.0, 19.0, 26.0, 50, 50.0, 4.5, 5.3),
    AmravatiMonthlyClimate(11, 30.5, 14.8, 22.7, 46, 12.0, 4.0, 4.9),
    AmravatiMonthlyClimate(12, 28.8, 12.0, 20.4, 44, 6.0, 4.0, 4.5),
]


def get_environmental_input() -> CorrosivityEnvironmentalInput:
    return CorrosivityEnvironmentalInput(
        description="Amravati, Maharashtra - Vidarbha semi-arid",
        temperature_c=27.5,
        relative_humidity_pct=50.0,
        time_of_wetness_hours=2200,
        chloride_deposition_mg_m2_day=8.0,
        so2_deposition_mg_m2_day=0.3,
        rainfall_mm=850.0,
    )


def get_amravati_environmental_params() -> dict:
    return {
        "annual_rainfall_mm": 850.0,
        "annual_tow_hours": 2200,
        "chloride_deposition_mg_m2_day": 8.0,
        "so2_annual_mean_ug_m3": 10.0,
        "so2_deposition_mg_m2_day": 0.3,
        "no2_annual_mean_ug_m3": 18.0,
        "pm10_annual_mean_ug_m3": 80.0,
        "pm2.5_annual_mean_ug_m3": 35.0,
        "uv_index_annual_mean": 7.5,
        "soil_resistivity_typical_ohm_cm": 3500.0,
        "seismic_zone_irrigation": 3,
    }


def get_amravati_climate_reference() -> AmravatiClimateReference:
    return AmravatiClimateReference(monthly=AMRAVATI_MONTHLY_CLIMATE)
