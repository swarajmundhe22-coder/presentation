"""
Real climate reference data for Mumbai, Maharashtra, India (19.08N, 72.88E).

Sources:
- NASA POWER (temperature, humidity, solar radiation)
- IMD 1991-2020 climate normals
- CPCB pollution monitoring
- Published corrosion studies for coastal Maharashtra
"""

from __future__ import annotations
from dataclasses import dataclass, field
from app.algorithms.iso9223 import CorrosivityEnvironmentalInput


@dataclass(frozen=True)
class MumbaiMonthlyClimate:
    month: int
    temp_high_c: float
    temp_low_c: float
    temp_mean_c: float
    rh_mean_pct: float
    rainfall_mm: float
    wind_speed_mph: float
    solar_radiation_kwh_m2_day: float


@dataclass(frozen=True)
class MumbaiClimateReference:
    latitude: float = 19.0760
    longitude: float = 72.8777
    elevation_m: float = 14
    annual_mean_temp_c: float = 27.5
    annual_mean_rh_pct: float = 72.0
    annual_rainfall_mm: float = 2200.0
    annual_wind_speed_mph: float = 10.5
    annual_solar_kwh_m2_day: float = 5.4
    monsoon_season: str = "June-September"
    climate_type: str = "Tropical wet and dry (Aw) - coastal"
    monthly: list[MumbaiMonthlyClimate] = field(default_factory=list)


MUMBAI_MONTHLY_CLIMATE = [
    MumbaiMonthlyClimate(1, 30.7, 16.8, 23.8, 60, 0.6, 7.5, 5.0),
    MumbaiMonthlyClimate(2, 31.2, 18.2, 24.7, 58, 1.2, 8.0, 5.5),
    MumbaiMonthlyClimate(3, 32.5, 20.8, 26.6, 62, 2.8, 8.5, 6.0),
    MumbaiMonthlyClimate(4, 33.4, 23.9, 28.6, 68, 4.5, 9.0, 6.2),
    MumbaiMonthlyClimate(5, 33.6, 26.3, 30.0, 72, 55.0, 9.5, 5.8),
    MumbaiMonthlyClimate(6, 32.0, 25.8, 28.9, 80, 480.0, 12.0, 4.5),
    MumbaiMonthlyClimate(7, 29.8, 24.8, 27.3, 85, 780.0, 14.5, 3.5),
    MumbaiMonthlyClimate(8, 29.6, 24.7, 27.2, 84, 520.0, 12.5, 3.8),
    MumbaiMonthlyClimate(9, 30.4, 24.3, 27.4, 80, 310.0, 9.5, 4.5),
    MumbaiMonthlyClimate(10, 32.8, 22.9, 27.9, 72, 62.0, 7.5, 5.2),
    MumbaiMonthlyClimate(11, 33.2, 20.0, 26.6, 65, 12.0, 7.0, 5.0),
    MumbaiMonthlyClimate(12, 31.6, 17.4, 24.5, 62, 2.5, 7.0, 4.8),
]


MUMBAI_ENVIRONMENTAL_REFERENCE = {
    "so2_annual_mean_ug_m3": 12.0,
    "no2_annual_mean_ug_m3": 42.0,
    "pm10_annual_mean_ug_m3": 90.0,
    "pm25_annual_mean_ug_m3": 38.0,
    "chloride_deposition_mg_m2_day": 250.0,
    "so2_deposition_mg_m2_day": 15.0,
    "annual_tow_hours": 5500.0,
    "seismic_zone_irrigation": 3,
    "soil_resistivity_typical_ohm_cm": 50.0,
    "uv_index_annual_mean": 7.0,
    "pressure_hpa_annual_mean": 1008.0,
}


def get_mumbai_climate_reference() -> MumbaiClimateReference:
    return MumbaiClimateReference(monthly=list(MUMBAI_MONTHLY_CLIMATE))


def get_mumbai_environmental_params() -> dict[str, float]:
    return dict(MUMBAI_ENVIRONMENTAL_REFERENCE)

def get_environmental_input() -> CorrosivityEnvironmentalInput:
    env = MUMBAI_ENVIRONMENTAL_REFERENCE
    return CorrosivityEnvironmentalInput(
        annual_mean_temperature_c=27.5,
        annual_mean_rh_pct=72.0,
        so2_deposition_mg_m2_day=env["so2_deposition_mg_m2_day"],
        chloride_deposition_mg_m2_day=env["chloride_deposition_mg_m2_day"],
        tow_hours_per_year=env["annual_tow_hours"],
    )
