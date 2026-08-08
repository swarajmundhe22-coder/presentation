"""
Nagpur-specific simulation service.

Provides pre-configured Nagpur environmental parameters
for engineers running pre-construction lifecycle simulations.
Data sourced from IMD 1991-2020 normals, NASA POWER, CPCB.
"""

from __future__ import annotations

from app.algorithms.nagpur_climate_data import get_nagpur_environmental_params, get_nagpur_climate_reference
from app.models.environment import EnvironmentInput


def get_nagpur_simulation_defaults() -> dict:
    """Return default environment parameters for Nagpur, India."""
    climate = get_nagpur_climate_reference()
    env = get_nagpur_environmental_params()
    return {
        "region": "nagpur_inland",
        "city": "Nagpur",
        "state": "Maharashtra",
        "country": "India",
        "latitude": climate.latitude,
        "longitude": climate.longitude,
        "elevation_m": climate.elevation_m,
        "temperature_c": climate.annual_mean_temp_c,
        "relative_humidity_pct": climate.annual_mean_rh_pct,
        "annual_rainfall_mm": climate.annual_rainfall_mm,
        "chloride_deposition_mg_m2_day": env.get("chloride_deposition_mg_m2_day", 8.0),
        "so2_deposition_ug_m3": env.get("so2_annual_mean_ug_m3", 15.0),
        "soil_resistivity_ohm_cm": env.get("soil_resistivity_typical_ohm_cm", 5000.0),
        "uv_index": env.get("uv_index_annual_mean", 8.0),
        "seismic_zone": env.get("seismic_zone_irrigation", 2),
    }


def get_nagpur_environment_input() -> EnvironmentInput:
    """Return an EnvironmentInput pre-configured for Nagpur."""
    defaults = get_nagpur_simulation_defaults()
    return EnvironmentInput(
        temperature_c=defaults["temperature_c"],
        relative_humidity_pct=defaults["relative_humidity_pct"],
        chloride_ppm=defaults["chloride_deposition_mg_m2_day"],
        ph=7.5,
        dissolved_oxygen_mg_l=7.0,
    )
