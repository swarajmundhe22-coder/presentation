"""
Real climate reference data for Sangvi, Pune, Maharashtra, India (18.56N, 73.82E).

Sangvi is a western suburb of Pune located near the Western Ghats foothills.
Its microclimate is slightly cooler and more humid than central Pune due to
Ghat proximity and green cover.

Sources:
- NASA POWER (temperature, humidity, solar radiation)
- IMD Pune observatory data
- Published corrosion studies for Pune region
"""

from __future__ import annotations
from dataclasses import dataclass, field
from app.algorithms.iso9223 import CorrosivityEnvironmentalInput


@dataclass(frozen=True)
class SangviMonthlyClimate:
    month: int
    temp_high_c: float
    temp_low_c: float
    temp_mean_c: float
    rh_mean_pct: float
    rainfall_mm: float
    wind_speed_mph: float
    solar_radiation_kwh_m2_day: float


@dataclass(frozen=True)
class SangviClimateReference:
    latitude: float = 18.5600
    longitude: float = 73.8200
    elevation_m: float = 580.0
    annual_mean_temp_c: float = 24.5
    annual_mean_rh_pct: float = 67.0
    annual_rainfall_mm: float = 900.0
    annual_mean_wind_mph: float = 6.5
    annual_mean_solar_kwh_m2_day: float = 5.2
    chloride_mg_m2_day: float = 12.0
    chloride_ppm: float = 12.0
    soil_resistivity_ohm_cm: float = 5000.0
    uv_index: float = 7.5
    mic_activity: str = "low"
    so2_ug_m3: float = 18.0
    nox_ug_m3: float = 35.0
    pm10_ug_m3: float = 85.0
    pm25_ug_m3: float = 38.0
    time_of_wetness_hours_year: float = 2200.0
    monthly: tuple[SangviMonthlyClimate, ...] = (
        SangviMonthlyClimate(1, 30.0, 12.0, 21.0, 46.0, 2.0, 5.0, 5.0),
        SangviMonthlyClimate(2, 32.0, 13.0, 22.5, 40.0, 1.0, 5.5, 5.8),
        SangviMonthlyClimate(3, 35.5, 16.5, 26.0, 38.0, 5.0, 6.0, 6.2),
        SangviMonthlyClimate(4, 37.5, 20.0, 28.5, 40.0, 15.0, 6.5, 6.5),
        SangviMonthlyClimate(5, 36.0, 22.0, 29.0, 52.0, 40.0, 7.0, 6.0),
        SangviMonthlyClimate(6, 31.0, 22.5, 26.5, 72.0, 160.0, 8.0, 4.5),
        SangviMonthlyClimate(7, 28.0, 21.5, 24.5, 85.0, 260.0, 8.5, 3.8),
        SangviMonthlyClimate(8, 27.5, 21.0, 24.0, 84.0, 220.0, 7.5, 4.0),
        SangviMonthlyClimate(9, 29.5, 21.0, 25.0, 78.0, 140.0, 6.0, 4.8),
        SangviMonthlyClimate(10, 31.5, 18.5, 25.0, 62.0, 50.0, 5.0, 5.2),
        SangviMonthlyClimate(11, 30.5, 15.0, 22.5, 54.0, 12.0, 4.5, 5.0),
        SangviMonthlyClimate(12, 29.5, 12.5, 21.0, 48.0, 3.0, 4.5, 4.8),
    )


AMBIENT_CORROSIVITY = CorrosivityEnvironmentalInput(
    annual_mean_temperature_c=24.5,
    annual_mean_rh_pct=67.0,
    so2_deposition_mg_m2_day=18.0,
    chloride_deposition_mg_m2_day=12.0,
    tow_hours_per_year=2200.0,
)


def get_sangvi_environmental_params() -> CorrosivityEnvironmentalInput:
    return AMBIENT_CORROSIVITY


def get_sangvi_climate_reference() -> SangviClimateReference:
    return SangviClimateReference()
