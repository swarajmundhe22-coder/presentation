"""
Real climate reference data for Kolhapur, Maharashtra, India (16.70N, 74.24E).

Sources:
- NASA POWER (temperature, humidity, solar radiation)
- IMD 1991-2020 climate normals
- CPCB pollution monitoring
- Western Ghats / Lateritic soil studies
"""

from __future__ import annotations
from app.algorithms.iso9223 import CorrosivityEnvironmentalInput


KOLHAPUR_ENVIRONMENTAL_REFERENCE: dict = {
    "annual_rainfall_mm": 1200.0,
    "annual_tow_hours": 3800,
    "chloride_deposition_mg_m2_day": 12.0,
    "so2_annual_mean_ug_m3": 10.0,
    "so2_deposition_mg_m2_day": 1.5,
    "no2_annual_mean_ug_m3": 18.0,
    "pm10_annual_mean_ug_m3": 70.0,
    "pm2.5_annual_mean_ug_m3": 32.0,
    "uv_index_annual_mean": 6.5,
    "soil_resistivity_typical_ohm_cm": 2500.0,
    "seismic_zone_irrigation": 3,
}


class KolhapurClimateReference:
    def __init__(self):
        self.latitude = 16.7000
        self.longitude = 74.2400
        self.elevation_m = 570
        self.annual_mean_temp_c = 26.0
        self.annual_mean_rh_pct = 68.0
        self.annual_rainfall_mm = 1200.0


MONTHLY_CLIMATE_DATA: list[dict] = [
    {"month": 1, "temp_high": 31.0, "temp_low": 16.0, "temp_mean": 23.5, "rh": 55, "rainfall": 2.0, "wind": 4.0, "solar": 5.5},
    {"month": 2, "temp_high": 33.5, "temp_low": 18.0, "temp_mean": 25.5, "rh": 50, "rainfall": 1.0, "wind": 4.5, "solar": 6.0},
    {"month": 3, "temp_high": 36.0, "temp_low": 21.0, "temp_mean": 28.5, "rh": 48, "rainfall": 5.0, "wind": 5.0, "solar": 6.5},
    {"month": 4, "temp_high": 37.0, "temp_low": 23.5, "temp_mean": 30.0, "rh": 52, "rainfall": 15.0, "wind": 5.5, "solar": 6.5},
    {"month": 5, "temp_high": 35.5, "temp_low": 24.0, "temp_mean": 29.5, "rh": 60, "rainfall": 45.0, "wind": 6.0, "solar": 5.8},
    {"month": 6, "temp_high": 28.5, "temp_low": 22.5, "temp_mean": 25.5, "rh": 78, "rainfall": 280.0, "wind": 7.5, "solar": 3.5},
    {"month": 7, "temp_high": 27.0, "temp_low": 21.5, "temp_mean": 24.0, "rh": 82, "rainfall": 320.0, "wind": 7.0, "solar": 3.0},
    {"month": 8, "temp_high": 27.0, "temp_low": 21.5, "temp_mean": 24.0, "rh": 81, "rainfall": 260.0, "wind": 6.5, "solar": 3.5},
    {"month": 9, "temp_high": 28.5, "temp_low": 21.5, "temp_mean": 25.0, "rh": 76, "rainfall": 180.0, "wind": 5.5, "solar": 4.5},
    {"month": 10, "temp_high": 30.5, "temp_low": 20.0, "temp_mean": 25.0, "rh": 65, "rainfall": 70.0, "wind": 4.0, "solar": 5.5},
    {"month": 11, "temp_high": 31.0, "temp_low": 18.0, "temp_mean": 24.5, "rh": 58, "rainfall": 15.0, "wind": 3.5, "solar": 5.5},
    {"month": 12, "temp_high": 30.5, "temp_low": 16.0, "temp_mean": 23.0, "rh": 55, "rainfall": 5.0, "wind": 3.5, "solar": 5.0},
]


def get_environmental_input() -> CorrosivityEnvironmentalInput:
    return CorrosivityEnvironmentalInput(
        annual_mean_temperature_c=26.0,
        annual_mean_rh_pct=68.0,
        so2_deposition_mg_m2_day=KOLHAPUR_ENVIRONMENTAL_REFERENCE["so2_deposition_mg_m2_day"],
        chloride_deposition_mg_m2_day=KOLHAPUR_ENVIRONMENTAL_REFERENCE["chloride_deposition_mg_m2_day"],
        tow_hours_per_year=KOLHAPUR_ENVIRONMENTAL_REFERENCE["annual_tow_hours"],
    )


def get_kolhapur_environmental_params() -> dict:
    return dict(KOLHAPUR_ENVIRONMENTAL_REFERENCE)


def get_kolhapur_climate_reference() -> KolhapurClimateReference:
    return KolhapurClimateReference()
