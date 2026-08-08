"""
Amravati-specific simulation service.

Provides pre-configured Amravati environmental parameters
for engineers running pre-construction lifecycle simulations.
Data sourced from IMD 1991-2020 normals, NASA POWER, CPCB.
"""

from __future__ import annotations

from app.algorithms.amravati_climate_data import get_amravati_environmental_params, get_amravati_climate_reference
from app.models.environment import EnvironmentInput


def get_amravati_simulation_defaults() -> dict:
    climate = get_amravati_climate_reference()
    env = get_amravati_environmental_params()
    return {
        "region": "amravati_inland",
        "city": "Amravati",
        "state": "Maharashtra",
        "country": "India",
        "latitude": climate.latitude,
        "longitude": climate.longitude,
        "elevation_m": climate.elevation_m,
        "temperature_c": climate.annual_mean_temp_c,
        "relative_humidity_pct": climate.annual_mean_rh_pct,
        "annual_rainfall_mm": climate.annual_rainfall_mm,
        "chloride_deposition_mg_m2_day": env.get("chloride_deposition_mg_m2_day", 8.0),
        "so2_deposition_mg_m2_day": env.get("so2_deposition_mg_m2_day", 0.3),
        "pm10_annual_mean_ug_m3": env.get("pm10_annual_mean_ug_m3", 80.0),
        "pm2.5_annual_mean_ug_m3": env.get("pm2.5_annual_mean_ug_m3", 35.0),
        "uv_index_annual_mean": env.get("uv_index_annual_mean", 7.5),
        "soil_resistivity_typical_ohm_cm": env.get("soil_resistivity_typical_ohm_cm", 3500.0),
        "time_of_wetness_hours": env.get("annual_tow_hours", 2200),
        "seismic_zone": env.get("seismic_zone_irrigation", 3),
    }


def get_amravati_environment_input() -> EnvironmentInput:
    climate = get_amravati_climate_reference()
    return EnvironmentInput(
        temperature_c=climate.annual_mean_temp_c,
        relative_humidity_pct=climate.annual_mean_rh_pct,
        chloride_ppm=8.0,
        ph=7.2,
        dissolved_oxygen_mg_l=6.5,
    )
