"""
Real climate reference data for Nagpur, Maharashtra, India (21.15N, 79.09E).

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
class NagpurMonthlyClimate:
    month: int
    temp_high_c: float
    temp_low_c: float
    temp_mean_c: float
    rh_mean_pct: float
    rainfall_mm: float
    wind_speed_mph: float
    solar_radiation_kwh_m2_day: float


@dataclass(frozen=True)
class NagpurClimateReference:
    latitude: float = 21.1458
    longitude: float = 79.0882
    elevation_m: float = 310
    annual_mean_temp_c: float = 27.0
    annual_mean_rh_pct: float = 55.0
    annual_rainfall_mm: float = 1150.0
    annual_wind_speed_mph: float = 6.5
    annual_solar_kwh_m2_day: float = 5.5
    monsoon_season: str = "June-September"
    climate_type: str = "Tropical wet and dry (Aw) - hot semi-arid"
    monthly: list[NagpurMonthlyClimate] = field(default_factory=list)


NAGPUR_MONTHLY_CLIMATE = [
    NagpurMonthlyClimate(1, 28.6, 12.4, 20.5, 47, 12.0, 5.5, 4.6),
    NagpurMonthlyClimate(2, 32.2, 14.8, 23.5, 38, 18.0, 6.0, 5.4),
    NagpurMonthlyClimate(3, 36.8, 18.9, 27.9, 30, 22.0, 6.5, 6.0),
    NagpurMonthlyClimate(4, 40.6, 23.7, 32.2, 25, 12.0, 7.0, 6.5),
    NagpurMonthlyClimate(5, 42.8, 27.3, 35.1, 28, 18.0, 8.5, 6.4),
    NagpurMonthlyClimate(6, 38.5, 26.5, 32.5, 52, 185.0, 9.5, 5.5),
    NagpurMonthlyClimate(7, 32.0, 24.0, 28.0, 72, 320.0, 8.5, 4.5),
    NagpurMonthlyClimate(8, 30.8, 23.2, 27.0, 75, 290.0, 7.5, 4.2),
    NagpurMonthlyClimate(9, 32.5, 22.4, 27.5, 68, 190.0, 6.5, 5.0),
    NagpurMonthlyClimate(10, 33.2, 19.2, 26.2, 52, 55.0, 5.0, 5.2),
    NagpurMonthlyClimate(11, 30.8, 15.0, 22.9, 48, 15.0, 4.5, 4.8),
    NagpurMonthlyClimate(12, 28.4, 12.0, 20.2, 46, 8.0, 4.5, 4.4),
]


NAGPUR_ENVIRONMENTAL_REFERENCE = {
    "so2_annual_mean_ug_m3": 15.0,
    "no2_annual_mean_ug_m3": 35.0,
    "pm10_annual_mean_ug_m3": 90.0,
    "pm25_annual_mean_ug_m3": 38.0,
    "chloride_deposition_mg_m2_day": 8.0,
    "so2_deposition_mg_m2_day": 16.0,
    "annual_tow_hours": 2200.0,
    "seismic_zone_irrigation": 2,
    "soil_resistivity_typical_ohm_cm": 5000.0,
    "uv_index_annual_mean": 8.0,
    "pressure_hpa_annual_mean": 980.0,
}


def get_nagpur_climate_reference() -> NagpurClimateReference:
    return NagpurClimateReference(monthly=list(NAGPUR_MONTHLY_CLIMATE))


def get_nagpur_environmental_params() -> dict[str, float]:
    return dict(NAGPUR_ENVIRONMENTAL_REFERENCE)

def get_environmental_input() -> CorrosivityEnvironmentalInput:
    env = NAGPUR_ENVIRONMENTAL_REFERENCE
    return CorrosivityEnvironmentalInput(
        annual_mean_temperature_c=27.0,
        annual_mean_rh_pct=55.0,
        so2_deposition_mg_m2_day=env["so2_deposition_mg_m2_day"],
        chloride_deposition_mg_m2_day=env["chloride_deposition_mg_m2_day"],
        tow_hours_per_year=env["annual_tow_hours"],
    )
