"""
Real climate reference data for Aurangabad, Maharashtra, India (19.88N, 75.33E).

Sources:
- NASA POWER (temperature, humidity, solar radiation)
- IMD 1991-2020 climate normals
- CPCB pollution monitoring
- Deccan Trap / Black Cotton Soil studies
"""

from __future__ import annotations
from dataclasses import dataclass, field
from app.algorithms.iso9223 import CorrosivityEnvironmentalInput


AURANGABAD_ENVIRONMENTAL_REFERENCE: dict = {
    "annual_rainfall_mm": 800.0,
    "annual_tow_hours": 2800,
    "chloride_deposition_mg_m2_day": 12.0,
    "so2_annual_mean_ug_m3": 14.0,
    "so2_deposition_mg_m2_day": 1.8,
    "no2_annual_mean_ug_m3": 22.0,
    "pm10_annual_mean_ug_m3": 85.0,
    "pm2.5_annual_mean_ug_m3": 40.0,
    "uv_index_annual_mean": 7.5,
    "soil_resistivity_typical_ohm_cm": 3000.0,
    "seismic_zone_irrigation": 3,
}


@dataclass(frozen=True)
class AurangabadClimateReference:
    latitude: float = 19.8762
    longitude: float = 75.3433
    elevation_m: float = 580
    annual_mean_temp_c: float = 26.0
    annual_mean_rh_pct: float = 50.0
    annual_rainfall_mm: float = 800.0


MONTHLY_CLIMATE_DATA: list[dict] = [
    {"month": 1, "temp_high": 30.0, "temp_low": 13.5, "temp_mean": 21.5, "rh": 43, "rainfall": 3.0, "wind": 4.5, "solar": 5.2},
    {"month": 2, "temp_high": 32.5, "temp_low": 16.0, "temp_mean": 24.0, "rh": 38, "rainfall": 2.0, "wind": 5.0, "solar": 5.8},
    {"month": 3, "temp_high": 36.0, "temp_low": 20.0, "temp_mean": 28.0, "rh": 33, "rainfall": 6.0, "wind": 5.5, "solar": 6.4},
    {"month": 4, "temp_high": 38.5, "temp_low": 24.0, "temp_mean": 31.0, "rh": 35, "rainfall": 10.0, "wind": 6.0, "solar": 6.8},
    {"month": 5, "temp_high": 39.5, "temp_low": 26.0, "temp_mean": 33.0, "rh": 40, "rainfall": 20.0, "wind": 6.5, "solar": 6.5},
    {"month": 6, "temp_high": 35.0, "temp_low": 24.5, "temp_mean": 29.0, "rh": 57, "rainfall": 120.0, "wind": 7.0, "solar": 5.0},
    {"month": 7, "temp_high": 30.5, "temp_low": 23.0, "temp_mean": 26.5, "rh": 66, "rainfall": 160.0, "wind": 6.5, "solar": 4.0},
    {"month": 8, "temp_high": 30.0, "temp_low": 22.5, "temp_mean": 26.0, "rh": 65, "rainfall": 150.0, "wind": 5.5, "solar": 4.2},
    {"month": 9, "temp_high": 31.0, "temp_low": 22.0, "temp_mean": 26.5, "rh": 60, "rainfall": 130.0, "wind": 4.5, "solar": 5.0},
    {"month": 10, "temp_high": 32.0, "temp_low": 19.5, "temp_mean": 25.5, "rh": 48, "rainfall": 55.0, "wind": 3.5, "solar": 5.5},
    {"month": 11, "temp_high": 30.5, "temp_low": 16.0, "temp_mean": 23.0, "rh": 44, "rainfall": 15.0, "wind": 3.5, "solar": 5.0},
    {"month": 12, "temp_high": 29.5, "temp_low": 13.5, "temp_mean": 21.0, "rh": 42, "rainfall": 5.0, "wind": 4.0, "solar": 4.8},
]


def get_environmental_input() -> CorrosivityEnvironmentalInput:
    return CorrosivityEnvironmentalInput(
        annual_mean_temperature_c=26.0,
        annual_mean_rh_pct=50.0,
        so2_deposition_mg_m2_day=AURANGABAD_ENVIRONMENTAL_REFERENCE["so2_deposition_mg_m2_day"],
        chloride_deposition_mg_m2_day=AURANGABAD_ENVIRONMENTAL_REFERENCE["chloride_deposition_mg_m2_day"],
        tow_hours_per_year=AURANGABAD_ENVIRONMENTAL_REFERENCE["annual_tow_hours"],
    )


def get_aurangabad_environmental_params() -> dict:
    return dict(AURANGABAD_ENVIRONMENTAL_REFERENCE)


def get_aurangabad_climate_reference() -> AurangabadClimateReference:
    return AurangabadClimateReference()
