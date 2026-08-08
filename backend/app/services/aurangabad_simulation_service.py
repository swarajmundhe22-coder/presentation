"""
Aurangabad-specific simulation service.

Provides pre-configured Aurangabad environmental parameters
for engineers running pre-construction lifecycle simulations.
Data sourced from IMD 1991-2020 normals, NASA POWER, CPCB.
"""

from __future__ import annotations

from app.algorithms.aurangabad_climate_data import get_aurangabad_environmental_params, get_aurangabad_climate_reference
from app.models.environment import EnvironmentInput


def get_aurangabad_simulation_defaults() -> dict:
    climate = get_aurangabad_climate_reference()
    env = get_aurangabad_environmental_params()
    return {
        "region": "aurangabad_inland",
        "city": "Aurangabad",
        "state": "Maharashtra",
        "country": "India",
        "latitude": climate.latitude,
        "longitude": climate.longitude,
        "elevation_m": climate.elevation_m,
        "temperature_c": climate.annual_mean_temp_c,
        "relative_humidity_pct": climate.annual_mean_rh_pct,
        "annual_rainfall_mm": climate.annual_rainfall_mm,
        "chloride_deposition_mg_m2_day": env.get("chloride_deposition_mg_m2_day", 12.0),
        "so2_deposition_ug_m3": env.get("so2_annual_mean_ug_m3", 14.0),
        "soil_resistivity_ohm_cm": env.get("soil_resistivity_typical_ohm_cm", 3000.0),
        "uv_index": env.get("uv_index_annual_mean", 7.5),
        "seismic_zone": env.get("seismic_zone_irrigation", 3),
    }


def get_aurangabad_environment_input() -> EnvironmentInput:
    defaults = get_aurangabad_simulation_defaults()
    return EnvironmentInput(
        temperature_c=defaults["temperature_c"],
        relative_humidity_pct=defaults["relative_humidity_pct"],
        chloride_ppm=defaults["chloride_deposition_mg_m2_day"],
        ph=7.2,
        dissolved_oxygen_mg_l=6.5,
    )
