"""
Solapur-specific simulation service.
"""
from __future__ import annotations
from app.algorithms.solapur_climate_data import get_solapur_environmental_params, get_solapur_climate_reference
from app.models.environment import EnvironmentInput

def get_solapur_simulation_defaults() -> dict:
    climate = get_solapur_climate_reference()
    env = get_solapur_environmental_params()
    return {
        "region": "solapur_inland","city": "Solapur","state": "Maharashtra","country": "India",
        "latitude": climate.latitude,"longitude": climate.longitude,"elevation_m": climate.elevation_m,
        "temperature_c": climate.annual_mean_temp_c,"relative_humidity_pct": climate.annual_mean_rh_pct,
        "annual_rainfall_mm": climate.annual_rainfall_mm,
        "chloride_deposition_mg_m2_day": env.get("chloride_deposition_mg_m2_day", 10.0),
        "so2_deposition_ug_m3": env.get("so2_annual_mean_ug_m3", 12.0),
        "soil_resistivity_ohm_cm": env.get("soil_resistivity_typical_ohm_cm", 4000.0),
        "uv_index": env.get("uv_index_annual_mean", 8.0),
        "seismic_zone": env.get("seismic_zone_irrigation", 3),
    }

def get_solapur_environment_input() -> EnvironmentInput:
    d = get_solapur_simulation_defaults()
    return EnvironmentInput(temperature_c=d["temperature_c"], relative_humidity_pct=d["relative_humidity_pct"],
        chloride_ppm=d["chloride_deposition_mg_m2_day"], ph=7.3, dissolved_oxygen_mg_l=6.2)
