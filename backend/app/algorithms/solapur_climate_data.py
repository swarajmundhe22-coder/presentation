"""
Real climate reference data for Solapur, Maharashtra, India (17.68N, 75.92E).

Sources:
- NASA POWER (temperature, humidity, solar radiation)
- IMD 1991-2020 climate normals
- CPCB pollution monitoring
"""

from __future__ import annotations
from app.algorithms.iso9223 import CorrosivityEnvironmentalInput

SOLAPUR_ENVIRONMENTAL_REFERENCE: dict = {
    "annual_rainfall_mm": 550.0,
    "annual_tow_hours": 1800,
    "chloride_deposition_mg_m2_day": 10.0,
    "so2_annual_mean_ug_m3": 12.0,
    "so2_deposition_mg_m2_day": 1.6,
    "no2_annual_mean_ug_m3": 20.0,
    "pm10_annual_mean_ug_m3": 95.0,
    "pm2.5_annual_mean_ug_m3": 45.0,
    "uv_index_annual_mean": 8.0,
    "soil_resistivity_typical_ohm_cm": 4000.0,
    "seismic_zone_irrigation": 3,
}

class SolapurClimateReference:
    def __init__(self):
        self.latitude = 17.6800
        self.longitude = 75.9200
        self.elevation_m = 460
        self.annual_mean_temp_c = 27.5
        self.annual_mean_rh_pct = 42.0
        self.annual_rainfall_mm = 550.0

def get_environmental_input() -> CorrosivityEnvironmentalInput:
    return CorrosivityEnvironmentalInput(
        annual_mean_temperature_c=27.5,
        annual_mean_rh_pct=42.0,
        so2_deposition_mg_m2_day=SOLAPUR_ENVIRONMENTAL_REFERENCE["so2_deposition_mg_m2_day"],
        chloride_deposition_mg_m2_day=SOLAPUR_ENVIRONMENTAL_REFERENCE["chloride_deposition_mg_m2_day"],
        tow_hours_per_year=SOLAPUR_ENVIRONMENTAL_REFERENCE["annual_tow_hours"],
    )

def get_solapur_environmental_params() -> dict:
    return dict(SOLAPUR_ENVIRONMENTAL_REFERENCE)

def get_solapur_climate_reference() -> SolapurClimateReference:
    return SolapurClimateReference()
