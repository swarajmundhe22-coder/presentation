"""
Sangvi-specific simulation service (western Pune suburb, Ghat foothills).

Provides pre-configured Sangvi environmental parameters
for engineers running pre-construction lifecycle simulations.
Data sourced from IMD Pune observatory and NASA POWER.
"""

from __future__ import annotations

from app.algorithms.sangvi_climate_data import get_sangvi_environmental_params, get_sangvi_climate_reference
from app.models.environment import EnvironmentInput


def get_sangvi_simulation_defaults() -> dict:
    climate = get_sangvi_climate_reference()
    env = get_sangvi_environmental_params()
    return {
        "region": "sangvi_inland",
        "city": "Sangvi",
        "state": "Maharashtra",
        "country": "India",
        "latitude": climate.latitude,
        "longitude": climate.longitude,
        "elevation_m": climate.elevation_m,
        "annual_mean_temp_c": climate.annual_mean_temp_c,
        "annual_mean_rh_pct": climate.annual_mean_rh_pct,
        "annual_rainfall_mm": climate.annual_rainfall_mm,
        "chloride_ppm": climate.chloride_ppm,
        "soil_resistivity_ohm_cm": climate.soil_resistivity_ohm_cm,
        "uv_index": climate.uv_index,
        "mic_activity": climate.mic_activity,
    }


def get_sangvi_environment_input() -> EnvironmentInput:
    """Return EnvironmentInput for Sangvi for use in corrosion calculations."""
    return EnvironmentInput(
        temperature_c=24.5,
        relative_humidity_pct=67.0,
        chloride_ppm=12.0,
        ph=7.2,
        dissolved_oxygen_mg_l=8.5,
    )
