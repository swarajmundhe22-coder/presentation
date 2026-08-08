"""
Malkapur-specific simulation service.
"""

from __future__ import annotations

from app.algorithms.malkapur_climate_data import get_malkapur_environmental_params, get_malkapur_climate_reference
from app.models.environment import EnvironmentInput


def get_malkapur_environment_input() -> EnvironmentInput:
    climate = get_malkapur_climate_reference()
    return EnvironmentInput(
        temperature_c=climate.annual_mean_temp_c,
        relative_humidity_pct=climate.annual_mean_rh_pct,
        chloride_ppm=6.5,
        ph=7.3,
        dissolved_oxygen_mg_l=6.5,
    )


def get_malkapur_simulation_defaults() -> dict:
    climate = get_malkapur_climate_reference()
    env = get_malkapur_environmental_params()
    return {
        "region": "malkapur_inland",
        "city": "Malkapur",
        "state": "Maharashtra",
        "country": "India",
        "latitude": climate.latitude,
        "longitude": climate.longitude,
        "elevation_m": climate.elevation_m,
        "temperature_c": climate.annual_mean_temp_c,
        "relative_humidity_pct": climate.annual_mean_rh_pct,
        "annual_rainfall_mm": climate.annual_rainfall_mm,
        "chloride_deposition_mg_m2_day": env.get("chloride_deposition_mg_m2_day", 6.5),
        "so2_deposition_mg_m2_day": env.get("so2_deposition_mg_m2_day", 0.2),
        "uv_index_annual_mean": env.get("uv_index_annual_mean", 7.5),
        "soil_resistivity_typical_ohm_cm": env.get("soil_resistivity_typical_ohm_cm", 3500.0),
        "time_of_wetness_hours": env.get("annual_tow_hours", 2100),
    }
