from __future__ import annotations

from dataclasses import dataclass
from math import log10

from app.models.environment import EnvironmentInput
from app.algorithms.construction_materials import ConstructionMaterial, MATERIAL_CATALOG, STRUCTURE_MATERIALS, compute_material_corrosion_rate


def clamp(value: float, min_val: float, max_val: float) -> float:
    """Clamp value between min and max bounds."""
    return max(min_val, min(max_val, value))




GLOBAL_CORROSION_MODEL_VERSION = "global-calibrated-v1.1.0"
UNCERTAINTY_CONFIDENCE_LEVEL = 0.99


@dataclass(frozen=True)
class AssetProfile:
    key: str
    initial_thickness_mm: float
    minimum_safe_thickness_mm: float
    exposure_factor: float
    buried: bool


@dataclass(frozen=True)
class MaterialCalibration:
    key: str
    base_uniform_rate_mm_per_year: float
    localized_sensitivity: float


@dataclass(frozen=True)
class RegionCalibrationPack:
    key: str
    label: str
    temperature_multiplier: float
    humidity_multiplier: float
    chloride_multiplier: float
    uv_multiplier: float
    mic_multiplier: float
    soil_multiplier: float
    severity_multiplier: float
    rate_multiplier: float
    uncertainty_sigma: float
    confidence_floor: float


ASSET_PROFILES: dict[str, AssetProfile] = {
    "bridge_suspension": AssetProfile("bridge_suspension", 25.0, 16.0, 1.10, False),
    "bridge_beam": AssetProfile("bridge_beam", 20.0, 13.0, 1.05, False),
    "flyover_elevated_roadway": AssetProfile("flyover_elevated_roadway", 22.0, 14.0, 1.12, False),
    "metro_viaduct_station_canopy": AssetProfile("metro_viaduct_station_canopy", 18.0, 11.5, 1.10, False),
    "industrial_shed_warehouse": AssetProfile("industrial_shed_warehouse", 15.0, 9.5, 1.08, False),
    "high_rise_residential_it_tower": AssetProfile("high_rise_residential_it_tower", 24.0, 15.0, 1.06, False),
    "rcc_water_tank_utility_tank": AssetProfile("rcc_water_tank_utility_tank", 10.0, 6.5, 0.96, False),
    "marine_vessel_hull": AssetProfile("marine_vessel_hull", 18.0, 11.0, 1.28, False),
    "storage_tank_ast": AssetProfile("storage_tank_ast", 16.0, 10.0, 1.08, False),
    "offshore_platform_fixed": AssetProfile("offshore_platform_fixed", 28.0, 18.0, 1.32, False),
    "offshore_platform_fpso": AssetProfile("offshore_platform_fpso", 24.0, 15.0, 1.30, False),
    "cooling_tower": AssetProfile("cooling_tower", 10.0, 6.0, 1.18, False),
    "reinforced_concrete": AssetProfile("reinforced_concrete", 8.0, 4.5, 0.95, True),
    "wind_turbine_tower": AssetProfile("wind_turbine_tower", 22.0, 14.0, 1.08, False),
        "pune_it_park_tower": AssetProfile("pune_it_park_tower", 22.0, 14.0, 1.06, False),
    "pune_metro_viaduct": AssetProfile("pune_metro_viaduct", 18.0, 11.5, 1.10, False),
    "pune_flyover": AssetProfile("pune_flyover", 20.0, 13.0, 1.12, False),
    "pune_rcc_building": AssetProfile("pune_rcc_building", 10.0, 6.0, 0.96, False),
    "pune_water_treatment": AssetProfile("pune_water_treatment", 12.0, 7.5, 1.02, False),

    "sangvi_rcc_building": AssetProfile("sangvi_rcc_building", 10.0, 6.0, 0.98, False),
    "sangvi_highrise_tower": AssetProfile("sangvi_highrise_tower", 18.0, 11.0, 1.02, False),
    "sangvi_flyover": AssetProfile("sangvi_flyover", 20.0, 13.0, 1.05, False),
    "sangvi_water_treatment": AssetProfile("sangvi_water_treatment", 12.0, 7.5, 0.99, False),
    "sangvi_it_park_tower": AssetProfile("sangvi_it_park_tower", 22.0, 14.0, 1.03, False),
    "mumbai_rcc_building": AssetProfile("mumbai_rcc_building", 12.0, 7.0, 1.02, False),
    "mumbai_highrise_tower": AssetProfile("mumbai_highrise_tower", 20.0, 12.0, 1.08, False),
    "mumbai_coastal_bridge": AssetProfile("mumbai_coastal_bridge", 22.0, 14.0, 1.15, False),
    "mumbai_metro_viaduct": AssetProfile("mumbai_metro_viaduct", 18.0, 11.5, 1.12, False),
    "mumbai_seawall": AssetProfile("mumbai_seawall", 25.0, 16.0, 1.20, False),
    "mumbai_port_structure": AssetProfile("mumbai_port_structure", 30.0, 20.0, 1.25, False),
    "nagpur_rcc_building": AssetProfile("nagpur_rcc_building", 10.0, 6.0, 0.94, False),
    "nagpur_metro_viaduct": AssetProfile("nagpur_metro_viaduct", 18.0, 11.5, 1.08, False),
    "nagpur_flyover": AssetProfile("nagpur_flyover", 20.0, 13.0, 1.10, False),
    "nagpur_it_park_tower": AssetProfile("nagpur_it_park_tower", 22.0, 14.0, 1.04, False),
    "nagpur_water_treatment": AssetProfile("nagpur_water_treatment", 12.0, 7.5, 1.00, False),
    "nashik_rcc_building": AssetProfile("nashik_rcc_building", 10.0, 6.0, 0.95, False),
    "nashik_metro_viaduct": AssetProfile("nashik_metro_viaduct", 18.0, 11.5, 1.06, False),
    "nashik_flyover": AssetProfile("nashik_flyover", 20.0, 13.0, 1.08, False),
    "nashik_it_park_tower": AssetProfile("nashik_it_park_tower", 22.0, 14.0, 1.02, False),
    "nashik_water_treatment": AssetProfile("nashik_water_treatment", 12.0, 7.5, 0.98, False),
    "aurangabad_rcc_building": AssetProfile("aurangabad_rcc_building", 10.0, 6.0, 0.95, False),
    "aurangabad_highrise_tower": AssetProfile("aurangabad_highrise_tower", 18.0, 11.0, 1.02, False),
    "aurangabad_flyover": AssetProfile("aurangabad_flyover", 20.0, 13.0, 1.04, False),
    "aurangabad_it_park": AssetProfile("aurangabad_it_park", 22.0, 14.0, 0.98, False),
    "aurangabad_water_treatment": AssetProfile("aurangabad_water_treatment", 12.0, 7.5, 0.96, False),
    "kolhapur_rcc_building": AssetProfile("kolhapur_rcc_building", 10.0, 6.0, 1.00, False),
    "kolhapur_highrise_tower": AssetProfile("kolhapur_highrise_tower", 18.0, 11.0, 1.04, False),
    "kolhapur_bridge": AssetProfile("kolhapur_bridge", 20.0, 13.0, 1.06, False),
    "kolhapur_water_treatment": AssetProfile("kolhapur_water_treatment", 12.0, 7.5, 0.98, False),
    "kolhapur_heritage_structure": AssetProfile("kolhapur_heritage_structure", 15.0, 9.0, 0.95, False),
    "solapur_rcc_building": AssetProfile("solapur_rcc_building", 10.0, 6.0, 0.88, False),
    "solapur_highrise_tower": AssetProfile("solapur_highrise_tower", 18.0, 11.0, 0.95, False),
    "solapur_flyover": AssetProfile("solapur_flyover", 20.0, 13.0, 1.00, False),
    "solapur_water_treatment": AssetProfile("solapur_water_treatment", 12.0, 7.5, 0.92, False),
    "solapur_industrial_shed": AssetProfile("solapur_industrial_shed", 8.0, 5.0, 0.85, False),
    "amravati_rcc_building": AssetProfile("amravati_rcc_building", 10.0, 6.0, 0.92, False),
    "amravati_highrise_tower": AssetProfile("amravati_highrise_tower", 18.0, 11.0, 0.97, False),
    "amravati_flyover": AssetProfile("amravati_flyover", 20.0, 13.0, 1.02, False),
    "amravati_water_treatment": AssetProfile("amravati_water_treatment", 12.0, 7.5, 0.94, False),
    "amravati_industrial_shed": AssetProfile("amravati_industrial_shed", 8.0, 5.0, 0.9, False),
    "malkapur_rcc_building": AssetProfile("malkapur_rcc_building", 10.0, 6.0, 0.91, False),
    "malkapur_highrise_tower": AssetProfile("malkapur_highrise_tower", 18.0, 11.0, 0.96, False),
    "malkapur_flyover": AssetProfile("malkapur_flyover", 20.0, 13.0, 1.00, False),
    "malkapur_water_treatment": AssetProfile("malkapur_water_treatment", 12.0, 7.5, 0.92, False),
    "malkapur_industrial_shed": AssetProfile("malkapur_industrial_shed", 8.0, 5.0, 0.88, False),"generic_asset": AssetProfile("generic_asset", 12.0, 7.5, 1.00, False),
}


MATERIAL_CALIBRATIONS: dict[str, MaterialCalibration] = {
    "carbon_steel": MaterialCalibration("carbon_steel", 0.120, 1.20),
    "stainless_304": MaterialCalibration("stainless_304", 0.018, 0.95),
    "stainless_316": MaterialCalibration("stainless_316", 0.010, 0.85),
    "duplex_2205": MaterialCalibration("duplex_2205", 0.007, 0.78),
    "aluminum_6061": MaterialCalibration("aluminum_6061", 0.035, 1.10),
    "aluminum_5083": MaterialCalibration("aluminum_5083", 0.028, 1.05),
    "copper_nickel_9010": MaterialCalibration("copper_nickel_9010", 0.014, 0.90),
    "nickel_inconel_625": MaterialCalibration("nickel_inconel_625", 0.006, 0.75),
    "titanium_grade_2": MaterialCalibration("titanium_grade_2", 0.003, 0.60),
    "galvanized_steel": MaterialCalibration("galvanized_steel", 0.090, 1.05),
    "weathering_steel": MaterialCalibration("weathering_steel", 0.080, 1.12),
    "cast_iron": MaterialCalibration("cast_iron", 0.110, 1.15),
    "ferrous": MaterialCalibration("ferrous", 0.110, 1.18),
    "austenitic_stainless": MaterialCalibration("austenitic_stainless", 0.016, 0.90),
    "duplex_stainless": MaterialCalibration("duplex_stainless", 0.008, 0.80),
    "aluminum_alloy": MaterialCalibration("aluminum_alloy", 0.030, 1.08),
    "nickel_alloy": MaterialCalibration("nickel_alloy", 0.007, 0.80),
    "titanium": MaterialCalibration("titanium", 0.0035, 0.62),
    "custom": MaterialCalibration("custom", 0.020, 1.00),
}


REGION_CALIBRATION_PACKS: dict[str, RegionCalibrationPack] = {
    "global_default": RegionCalibrationPack(
        "global_default",
        "Global Default",
        1.00,
        1.00,
        1.00,
        1.00,
        1.00,
        1.00,
        1.00,
        1.00,
        0.18,
        0.72,
    ),
    "temperate_industrial": RegionCalibrationPack(
        "temperate_industrial",
        "Temperate Industrial",
        1.02,
        1.03,
        1.04,
        0.98,
        1.02,
        1.00,
        1.02,
        1.03,
        0.13,
        0.84,
    ),
    "north_sea_offshore": RegionCalibrationPack(
        "north_sea_offshore",
        "North Sea Offshore",
        0.96,
        1.05,
        1.18,
        0.92,
        1.08,
        1.03,
        1.08,
        1.12,
        0.14,
        0.82,
    ),
    "gulf_tropical_marine": RegionCalibrationPack(
        "gulf_tropical_marine",
        "Gulf Tropical Marine",
        1.14,
        1.10,
        1.21,
        1.12,
        1.07,
        1.00,
        1.15,
        1.19,
        0.16,
        0.79,
    ),
    "monsoon_coastal": RegionCalibrationPack(
        "monsoon_coastal",
        "Monsoon Coastal",
        1.10,
        1.16,
        1.14,
        1.03,
        1.18,
        1.04,
        1.13,
        1.15,
        0.17,
        0.77,
    ),

    "nagpur_inland": RegionCalibrationPack(
        "nagpur_inland",
        "Nagpur Inland (Vidarbha - Semi-Arid)",
        1.42,   # temperature_multiplier: extreme summers 42C+, annual mean 27C
        0.85,   # humidity_multiplier: low annual mean 55% RH, dry climate
        0.90,   # chloride_multiplier: inland Vidarbha, very low 8 mg/m2/day
        1.18,   # uv_multiplier: high UV index 8.0, clear skies
        0.88,   # mic_multiplier: low MIC risk in dry semi-arid conditions
        0.92,   # soil_multiplier: moderate resistivity 5000 ohm-cm, black cotton soil
        0.92,   # severity_multiplier: moderate-low overall corrosivity
        1.02,   # rate_multiplier: balanced heat-acceleration vs dry-deceleration
        0.18,   # uncertainty_sigma: extreme seasonal variation (5C-48C)
        0.76,   # confidence_floor: good IMD data
    ),

    "nashik_inland": RegionCalibrationPack(
        "nashik_inland",
        "Nashik Inland (Northern Maharashtra - Moderate)",
        1.08,   # temperature_multiplier: cooler annual mean 25C, elevation 600m
        1.04,   # humidity_multiplier: moderate annual mean 62% RH
        0.92,   # chloride_multiplier: inland 10 mg/m2/day, low
        1.06,   # uv_multiplier: UV index 7.0, moderate
        1.00,   # mic_multiplier: moderate MIC risk in monsoon
        1.01,   # soil_multiplier: moderate resistivity 4000 ohm-cm
        1.00,   # severity_multiplier: balanced moderate climate
        1.02,   # rate_multiplier: slightly above baseline from monsoon wetness
        0.15,   # uncertainty_sigma: moderate seasonal variation
        0.77,   # confidence_floor: good IMD data
    ),

    "aurangabad_inland": RegionCalibrationPack(
        "aurangabad_inland",
        "Aurangabad Inland (Marathwada - Dry)",
        1.15,   # temperature_multiplier: annual mean 26C, hot summers 40C+
        0.88,   # humidity_multiplier: low annual mean 50% RH, dry climate
        0.93,   # chloride_multiplier: inland 12 mg/m2/day, low
        1.12,   # uv_multiplier: high UV index 7.5, clear skies
        0.90,   # mic_multiplier: low MIC risk in dry semi-arid conditions
        0.98,   # soil_multiplier: black cotton soil 3000 ohm-cm
        0.95,   # severity_multiplier: below average from dry climate
        0.98,   # rate_multiplier: slightly below baseline
        0.17,   # uncertainty_sigma: moderate data confidence
        0.76,   # confidence_floor: reasonable CPCB data
    ),

    "kolhapur_inland": RegionCalibrationPack(
        "kolhapur_inland",
        "Kolhapur Inland (Southern Maharashtra - Western Ghats)",
        1.10,   # temperature_multiplier: moderate annual mean 26C, elevation 570m
        1.10,   # humidity_multiplier: high annual mean 68% RH, Western Ghats influence
        0.94,   # chloride_multiplier: inland 12 mg/m2/day, low
        0.98,   # uv_multiplier: moderate UV index 6.5, cloud cover from Ghats
        1.08,   # mic_multiplier: elevated MIC risk from high rainfall (1,200mm/yr)
        0.96,   # soil_multiplier: lateritic soil 2500 ohm-cm, more conductive
        1.04,   # severity_multiplier: moderate-high from sustained monsoon humidity
        1.06,   # rate_multiplier: above baseline from high time-of-wetness (3,800 hrs)
        0.16,   # uncertainty_sigma: moderate data confidence
        0.73,   # confidence_floor: reliable IMD data
    ),

    "malkapur_inland": RegionCalibrationPack(
        "malkapur_inland",
        "Malkapur Inland (Buldhana - Northern Vidarbha)",
        1.32,   # temperature_multiplier
        0.82,   # humidity_multiplier
        0.90,   # chloride_multiplier
        1.15,   # uv_multiplier
        0.85,   # mic_multiplier
        0.94,   # soil_multiplier
        0.89,   # severity_multiplier
        1.00,   # rate_multiplier
        0.18,   # uncertainty_sigma
        0.73,   # confidence_floor
    ),

    "solapur_inland": RegionCalibrationPack(
        "solapur_inland",
        "Solapur Inland (South-Central Dry)",
        1.30,   # temperature_multiplier: very hot 27.5C annual mean, 42C+ summers
        0.78,   # humidity_multiplier: extremely low 42% RH, dry climate
        0.92,   # chloride_multiplier: inland 10 mg/m2/day, very low
        1.18,   # uv_multiplier: high UV index 8.0, clear skies year-round
        0.85,   # mic_multiplier: very low MIC risk in extremely dry conditions
        1.02,   # soil_multiplier: black cotton soil 4000 ohm-cm
        0.88,   # severity_multiplier: low overall from extreme dryness
        0.96,   # rate_multiplier: below baseline from dry offsetting heat
        0.18,   # uncertainty_sigma: moderate data confidence
        0.70,   # confidence_floor: reasonable IMD data
    ),
    "amravati_inland": RegionCalibrationPack(
        "amravati_inland",
        "Amravati Inland (Northern Vidarbha - Hot Semi-Arid)",
        1.35,   # temperature_multiplier
        0.83,   # humidity_multiplier
        0.91,   # chloride_multiplier
        1.15,   # uv_multiplier
        0.86,   # mic_multiplier
        0.94,   # soil_multiplier
        0.90,   # severity_multiplier
        1.01,   # rate_multiplier
        0.18,   # uncertainty_sigma
        0.73,   # confidence_floor
    ),
    "pune_inland": RegionCalibrationPack(
        "pune_inland",
        "Pune Inland (Deccan Plateau)",
        1.14,   # temperature_multiplier: annual mean 25.3C, summer peaks 38C -> Arrhenius factor ~1.4, moderated by monsoon
        1.08,   # humidity_multiplier: annual mean 63% RH, monsoon peaks at 78% -> sustained electrolyte film during 4 months
        0.96,   # chloride_multiplier: inland city, 15 mg/m2/day deposition -> low chloride compared to coastal zones
        1.10,   # uv_multiplier: annual mean UV index 7.5 (high), 3,200 hours sunshine/year
        1.06,   # mic_multiplier: warm-humid monsoon creates moderate MIC risk, esp. in buried/wet structures
        1.03,   # soil_multiplier: soil resistivity 4,500 ohm-cm (moderate), typical Deccan Plateau black cotton soil
        1.06,   # severity_multiplier: overall monsoon-driven wet-dry cycling + industrial emissions (PM10 98 ug/m3, SO2 14.5 ug/m3)
        1.04,   # rate_multiplier: moderate acceleration from combined thermal + monsoon wetness + industrial atmosphere
        0.16,   # uncertainty_sigma: high seasonal variation (dry summer 38C -> wet monsoon 28C) increases prediction spread
        0.78,   # confidence_floor: good IMD baseline but local microclimate variation (urban heat island, proximity to hills)
    ),

    "mumbai_coastal": RegionCalibrationPack(
        "mumbai_coastal",
        "Mumbai Coastal (Arabian Sea)",
        1.22,   # temperature_multiplier: annual mean 27.5C, tropical Arrhenius acceleration
        1.18,   # humidity_multiplier: annual mean 72% RH, monsoon peaks at 85%
        2.40,   # chloride_multiplier: coastal 250 mg/m2/day deposition, ~17x Pune
        1.08,   # uv_multiplier: UV index 7.0 annual mean
        1.14,   # mic_multiplier: high MIC risk in warm humid coastal waters
        1.50,   # soil_multiplier: very low resistivity 50 ohm-cm, highly corrosive
        1.35,   # severity_multiplier: combined coastal severity
        1.28,   # rate_multiplier: accelerated coastal corrosion
        0.14,   # uncertainty_sigma: moderate seasonal variation
        0.75,   # confidence_floor: good IMD/CPCB data
    ),
    "sangvi_inland": RegionCalibrationPack(
        "sangvi_inland",
        "Sangvi Inland (Western Pune Suburb - Ghat Foothills)",
        0.98,   # temperature_multiplier: annual mean 24.5C, Ghat cooling
        1.02,   # humidity_multiplier: annual mean 67% RH, higher due to Ghat proximity
        0.95,   # chloride_multiplier: moderate 12 Cl, less industrial than Pune
        1.10,   # uv_multiplier: UV index 7.5 at elevation
        0.90,   # mic_multiplier: low MIC risk
        1.25,   # soil_multiplier: laterite/black cotton 5000 ohm-cm
        1.03,   # severity_multiplier: moderate inland severity
        1.02,   # rate_multiplier
        0.13,   # uncertainty_sigma
        0.76,   # confidence_floor: good IMD data
    ),
    "arid_desert_industrial": RegionCalibrationPack(
        "arid_desert_industrial",
        "Arid Desert Industrial",
        1.16,
        0.82,
        0.95,
        1.20,
        0.88,
        1.00,
        0.98,
        1.02,
        0.14,
        0.78,
    ),
    "arctic_subarctic": RegionCalibrationPack(
        "arctic_subarctic",
        "Arctic Subarctic",
        0.78,
        0.93,
        1.01,
        0.86,
        0.90,
        1.08,
        0.88,
        0.90,
        0.19,
        0.70,
    ),
    "equatorial_humid_urban": RegionCalibrationPack(
        "equatorial_humid_urban",
        "Equatorial Humid Urban",
        1.12,
        1.18,
        1.10,
        1.08,
        1.14,
        1.06,
        1.12,
        1.13,
        0.17,
        0.76,
    ),

    "mangalore_coastal": RegionCalibrationPack(
        "mangalore_coastal",
        "Mangalore Coastal (Karnataka - Arabian Sea)",
        1.18,   # temperature_multiplier: tropical 27C
        1.22,   # humidity_multiplier: very high 82% RH, extreme monsoon
        2.20,   # chloride_multiplier: very high coastal 150 mg/m2/day
        1.08,   # uv_multiplier: UV index 7.0, cloud cover from monsoon
        1.12,   # mic_multiplier: elevated MIC from extreme rainfall >4000mm
        1.40,   # soil_multiplier: lateritic soils, moderate conductivity
        1.30,   # severity_multiplier: combined coastal severity
        1.25,   # rate_multiplier: accelerated coastal corrosion
        0.16,   # uncertainty_sigma: moderate seasonal variation
        0.72,   # confidence_floor: CSIR-CECRI data
    ),
    "ratnagiri_coastal": RegionCalibrationPack(
        "ratnagiri_coastal",
        "Ratnagiri Coastal (Konkan - Arabian Sea)",
        1.16,   # temperature_multiplier: tropical 27C
        1.20,   # humidity_multiplier: very high 78% RH, heavy monsoon >3500mm
        2.10,   # chloride_multiplier: high coastal 140 mg/m2/day
        1.06,   # uv_multiplier: UV index 6.5, heavy monsoon cloud cover
        1.14,   # mic_multiplier: elevated MIC from extreme rainfall
        1.35,   # soil_multiplier: lateritic coastal soils, conductive
        1.28,   # severity_multiplier: very high from extreme humidity + chloride
        1.22,   # rate_multiplier: accelerated by extreme monsoon
        0.17,   # uncertainty_sigma: high seasonal variation
        0.71,   # confidence_floor: CSIR-CECRI Konkan study
    ),
    "chandrapur_industrial": RegionCalibrationPack(
        "chandrapur_industrial",
        "Chandrapur Industrial (Eastern Maharashtra - Coal Mining)",
        1.30,   # temperature_multiplier: hot 30C, extreme summers
        0.92,   # humidity_multiplier: moderate 56% RH
        0.95,   # chloride_multiplier: inland, low 8 mg/m2/day
        1.10,   # uv_multiplier: UV index 7.0
        0.95,   # mic_multiplier: moderate MIC from mining water
        1.05,   # soil_multiplier: mining-affected soils
        1.06,   # severity_multiplier: elevated from industrial emissions
        1.04,   # rate_multiplier: moderate acceleration
        0.18,   # uncertainty_sigma: moderate data confidence
        0.70,   # confidence_floor: MPCB air quality data
    ),
    "jamshedpur_industrial": RegionCalibrationPack(
        "jamshedpur_industrial",
        "Jamshedpur Industrial (Steel City - Jharkhand)",
        1.18,   # temperature_multiplier: warm 27C
        1.00,   # humidity_multiplier: moderate 60% RH
        1.05,   # chloride_multiplier: low-moderate 15 mg/m2/day
        1.10,   # uv_multiplier: UV index 7.0
        1.00,   # mic_multiplier: moderate MIC
        1.08,   # soil_multiplier: industrial-area soils
        1.08,   # severity_multiplier: elevated from steel plant emissions
        1.06,   # rate_multiplier: moderate from industrial SOx
        0.16,   # uncertainty_sigma: good data confidence
        0.72,   # confidence_floor: CSIR-CECRI industrial station
    ),
    "ranchi_plateau": RegionCalibrationPack(
        "ranchi_plateau",
        "Ranchi Plateau (Chota Nagpur - Eastern India)",
        0.96,   # temperature_multiplier: cool 24C, plateau elevation
        0.95,   # humidity_multiplier: moderate 58% RH
        0.92,   # chloride_multiplier: very low 4 mg/m2/day, inland plateau
        1.06,   # uv_multiplier: UV index 6.5, moderate elevation
        0.92,   # mic_multiplier: low MIC
        0.98,   # soil_multiplier: plateau soils, moderate resistivity
        0.90,   # severity_multiplier: low from cool dry conditions
        0.95,   # rate_multiplier: below baseline
        0.14,   # uncertainty_sigma: stable climate
        0.75,   # confidence_floor: good IMD data
    ),
    "siliguri_foothills": RegionCalibrationPack(
        "siliguri_foothills",
        "Siliguri Foothills (Himalayan Gateway - West Bengal)",
        1.02,   # temperature_multiplier: mild 24C
        1.14,   # humidity_multiplier: high 72% RH, heavy rainfall >3000mm
        0.98,   # chloride_multiplier: low 12 mg/m2/day, inland
        0.96,   # uv_multiplier: UV index 5.5, cloud cover from foothills
        1.08,   # mic_multiplier: elevated from extreme rainfall
        1.03,   # soil_multiplier: alluvial soils, moderate conductivity
        1.04,   # severity_multiplier: moderate from high rainfall
        1.02,   # rate_multiplier: slightly elevated
        0.15,   # uncertainty_sigma: moderate
        0.70,   # confidence_floor: IMD West Bengal data
    ),
    "puri_coastal": RegionCalibrationPack(
        "puri_coastal",
        "Puri Coastal (Odisha - Bay of Bengal)",
        1.20,   # temperature_multiplier: warm 28C
        1.20,   # humidity_multiplier: very high 78% RH
        1.80,   # chloride_multiplier: high coastal 120 mg/m2/day
        1.10,   # uv_multiplier: UV index 7.0
        1.12,   # mic_multiplier: elevated MIC from tropical cyclone moisture
        1.30,   # soil_multiplier: coastal sandy soils, conductive
        1.22,   # severity_multiplier: high from marine + cyclone factors
        1.20,   # rate_multiplier: accelerated coastal corrosion
        0.17,   # uncertainty_sigma: cyclone variability
        0.70,   # confidence_floor: Odisha coastal studies
    ),
    "vadodara_industrial": RegionCalibrationPack(
        "vadodara_industrial",
        "Vadodara Industrial (Gujarat - Petrochemical Hub)",
        1.28,   # temperature_multiplier: hot 32C
        0.94,   # humidity_multiplier: moderate 56% RH
        1.04,   # chloride_multiplier: low 18 mg/m2/day
        1.12,   # uv_multiplier: high UV index 7.5
        0.92,   # mic_multiplier: low MIC
        1.00,   # soil_multiplier: moderate resistivity
        1.06,   # severity_multiplier: elevated from industrial emissions
        1.04,   # rate_multiplier: moderate from petrochemical SOx/NOx
        0.16,   # uncertainty_sigma: moderate
        0.72,   # confidence_floor: GPCB air quality monitoring
    ),
    "bengaluru_deccan": RegionCalibrationPack(
        "bengaluru_deccan",
        "Bengaluru Deccan (Karnataka Plateau)",
        0.98,   # temperature_multiplier: mild 24C, plateau elevation 920m
        0.96,   # humidity_multiplier: moderate 58% RH
        0.94,   # chloride_multiplier: very low 6 mg/m2/day, inland
        1.10,   # uv_multiplier: UV index 7.5 at elevation
        0.90,   # mic_multiplier: low MIC
        0.98,   # soil_multiplier: granite-derived soils, high resistivity
        0.95,   # severity_multiplier: low due to moderate climate
        0.96,   # rate_multiplier: slightly below baseline
        0.14,   # uncertainty_sigma: stable climate, good data
        0.78,   # confidence_floor: excellent IMD + CSIR-CECRI data
    ),
    "mysore_plateau": RegionCalibrationPack(
        "mysore_plateau",
        "Mysore Plateau (Southern Karnataka)",
        0.96,   # temperature_multiplier: pleasant 24C, 770m elevation
        0.94,   # humidity_multiplier: moderate 56% RH, gardens moderate microclimate
        0.93,   # chloride_multiplier: very low 5 mg/m2/day
        1.08,   # uv_multiplier: UV index 7.0
        0.88,   # mic_multiplier: low MIC
        0.97,   # soil_multiplier: moderate resistivity
        0.92,   # severity_multiplier: low overall
        0.94,   # rate_multiplier: below baseline
        0.13,   # uncertainty_sigma: stable climate
        0.75,   # confidence_floor: good IMD data
    ),
    "vijayawada_riverine": RegionCalibrationPack(
        "vijayawada_riverine",
        "Vijayawada Riverine (Andhra Pradesh - Krishna Delta)",
        1.24,   # temperature_multiplier: hot 31C
        1.10,   # humidity_multiplier: high 68% RH, riverine moisture
        1.05,   # chloride_multiplier: moderate 25 mg/m2/day, 80km from coast
        1.10,   # uv_multiplier: UV index 7.0
        1.02,   # mic_multiplier: moderate MIC from delta moisture
        1.04,   # soil_multiplier: delta alluvial soils
        1.06,   # severity_multiplier: moderate from heat + humidity + coastal prox
        1.04,   # rate_multiplier: moderately elevated
        0.16,   # uncertainty_sigma: moderate
        0.72,   # confidence_floor: IMD + coastal proxy data
    ),
}


DEFAULT_REGION_KEY = "temperate_industrial"


def _contains_any(text: str, tokens: tuple[str, ...]) -> bool:
    return any(token in text for token in tokens)


def canonicalize_asset_type(asset_type: str | None) -> str:
    normalized = (asset_type or "").strip().lower()

    if "pipeline" in normalized and "submerged" in normalized:
        return "pipeline_submerged"
    if "pipeline" in normalized and "atmospheric" in normalized:
        return "pipeline_atmospheric"
    if "bridge" in normalized and "suspension" in normalized:
        return "bridge_suspension"
    if "bridge" in normalized and "beam" in normalized:
        return "bridge_beam"
    if _contains_any(normalized, ("flyover", "elevated roadway", "interchange", "overpass")):
        return "flyover_elevated_roadway"
    if _contains_any(normalized, ("metro", "viaduct", "station canopy")):
        return "metro_viaduct_station_canopy"
    if _contains_any(normalized, ("industrial shed", "warehouse")):
        return "industrial_shed_warehouse"
    if _contains_any(normalized, ("high-rise", "it tower", "residential tower")):
        return "high_rise_residential_it_tower"
    if _contains_any(normalized, ("water tank", "utility tank")):
        return "rcc_water_tank_utility_tank"
    if _contains_any(normalized, ("vessel", "hull", "ship")):
        return "marine_vessel_hull"
    if _contains_any(normalized, ("tank", "ast", "storage")):
        return "storage_tank_ast"
    if "offshore" in normalized and "fixed" in normalized:
        return "offshore_platform_fixed"
    if "fpso" in normalized:
        return "offshore_platform_fpso"
    if _contains_any(normalized, ("cooling tower",)):
        return "cooling_tower"
    if _contains_any(normalized, ("reinforced concrete", "concrete")):
        return "reinforced_concrete"
    if _contains_any(normalized, ("wind turbine", "turbine tower")):
        return "wind_turbine_tower"

    return "generic_asset"


def get_asset_profile(asset_type: str | None) -> AssetProfile:
    key = canonicalize_asset_type(asset_type)
    return ASSET_PROFILES.get(key, ASSET_PROFILES["generic_asset"])


def canonicalize_material(material_name: str, alloy_group: str) -> str:
    name = (material_name or "").strip().lower()
    group = (alloy_group or "").strip().lower()

    if _contains_any(name, ("carbon steel", "a36", "a516")):
        return "carbon_steel"
    if _contains_any(name, ("304",)) and "stainless" in name:
        return "stainless_304"
    if _contains_any(name, ("316", "316l")) and "stainless" in name:
        return "stainless_316"
    if _contains_any(name, ("duplex", "2205")):
        return "duplex_2205"
    if _contains_any(name, ("6061",)) and _contains_any(name, ("aluminum", "aluminium")):
        return "aluminum_6061"
    if _contains_any(name, ("5083",)) and _contains_any(name, ("aluminum", "aluminium")):
        return "aluminum_5083"
    if _contains_any(name, ("copper-nickel", "90/10", "cu-ni")):
        return "copper_nickel_9010"
    if _contains_any(name, ("inconel", "625", "nickel alloy")):
        return "nickel_inconel_625"
    if _contains_any(name, ("titanium", "grade 2")):
        return "titanium_grade_2"
    if _contains_any(name, ("galvanized", "galvanised")):
        return "galvanized_steel"
    if _contains_any(name, ("weathering", "corten")):
        return "weathering_steel"
    if _contains_any(name, ("cast iron", "ductile")):
        return "cast_iron"

    if "ferrous" in group:
        return "ferrous"
    if "austenitic" in group:
        return "austenitic_stainless"
    if "duplex" in group:
        return "duplex_stainless"
    if "aluminum" in group or "aluminium" in group:
        return "aluminum_alloy"
    if "nickel" in group:
        return "nickel_alloy"
    if "titanium" in group:
        return "titanium"

    return "custom"


def get_material_calibration(material_name: str, alloy_group: str) -> MaterialCalibration:
    key = canonicalize_material(material_name, alloy_group)
    return MATERIAL_CALIBRATIONS.get(key, MATERIAL_CALIBRATIONS["custom"])


def normalize_mic_activity(mic_activity: str | None) -> str:
    normalized = (mic_activity or "low").strip().lower()
    if normalized.startswith("high"):
        return "high"
    if normalized.startswith("med"):
        return "medium"
    return "low"


def normalize_criticality(criticality: str | None) -> str:
    normalized = (criticality or "high").strip().lower()
    if "mission" in normalized:
        return "mission_critical"
    if normalized.startswith("high"):
        return "high"
    if normalized.startswith("med"):
        return "medium"
    return "low"


def canonicalize_region_key(region_hint: str | None) -> str | None:
    normalized = (region_hint or "").strip().lower()
    if not normalized:
        return None

    normalized_key = normalized.replace("-", "_").replace(" ", "_")
    if normalized_key in REGION_CALIBRATION_PACKS:
        return normalized_key

    if _contains_any(normalized, ("solapur", "solapur_inland")):
        return "solapur_inland"

    if _contains_any(normalized, ("malkapur", "malkapur_inland", "buldhana")):
        return "malkapur_inland"

    if _contains_any(normalized, ("amravati", "amravati_inland")):
        return "amravati_inland"

    if _contains_any(normalized, ("aurangabad", "aurangabad_inland", "marathwada")):
        return "aurangabad_inland"

    if _contains_any(normalized, ("kolhapur", "kolhapur_inland")):
        return "kolhapur_inland"

    if _contains_any(normalized, ("nashik", "nashik_inland")):
        return "nashik_inland"

    if _contains_any(normalized, ("nagpur", "vidarbha", "nagpur_inland")):
        return "nagpur_inland"

    if _contains_any(normalized, ("mumbai", "bombay", "arabian sea", "mumbai_coastal")):
        return "mumbai_coastal"

    if _contains_any(normalized, ("auto", "model selection", "auto-detect", "autodetect", "default")):
        return None
    if _contains_any(normalized, ("north sea", "north atlantic", "ukcs", "norway")):
        return "north_sea_offshore"
    if _contains_any(normalized, ("gulf", "arabian", "tropical marine", "persian")):
        return "gulf_tropical_marine"
    if _contains_any(normalized, ("sangvi", "sangvi_inland")):
        return "sangvi_inland"

    if _contains_any(normalized, ("pune", "maharashtra", "deccan", "pune-maharashtra")):
        return "pune_inland"

    if _contains_any(normalized, ("monsoon", "south asia coastal", "bay of bengal")):
        return "monsoon_coastal"
    if _contains_any(normalized, ("arid", "desert", "dry industrial")):
        return "arid_desert_industrial"
    if _contains_any(normalized, ("arctic", "subarctic", "polar")):
        return "arctic_subarctic"
    if _contains_any(normalized, ("equatorial", "humid urban", "tropical urban")):
        return "equatorial_humid_urban"
    if _contains_any(normalized, ("ratnagiri", "konkan")):
        return "ratnagiri_coastal"
    if _contains_any(normalized, ("mangalore", "mangaluru")):
        return "mangalore_coastal"
    if _contains_any(normalized, ("chandrapur", "coal mining")):
        return "chandrapur_industrial"
    if _contains_any(normalized, ("jamshedpur", "tata", "steel city")):
        return "jamshedpur_industrial"
    if _contains_any(normalized, ("ranchi", "chota nagpur")):
        return "ranchi_plateau"
    if _contains_any(normalized, ("siliguri", "himalayan")):
        return "siliguri_foothills"
    if _contains_any(normalized, ("puri", "puri_coastal", "jagannath")):
        return "puri_coastal"
    if _contains_any(normalized, ("vadodara", "baroda", "petrochemical")):
        return "vadodara_industrial"
    if _contains_any(normalized, ("bengaluru", "bangalore", "deccan plateau")):
        return "bengaluru_deccan"
    if _contains_any(normalized, ("mysore", "mysuru")):
        return "mysore_plateau"
    if _contains_any(normalized, ("vijayawada", "amaravati")):
        return "vijayawada_riverine"
    # New North India cities
    if _contains_any(normalized, ("srinagar", "kashmir")):
        return "arctic_subarctic"
    if _contains_any(normalized, ("shimla", "simla")):
        return "arctic_subarctic"
    if _contains_any(normalized, ("udaipur", "lake city")):
        return "bengaluru_deccan"
    if _contains_any(normalized, ("jodhpur", "blue city")):
        return "solapur_inland"
    if _contains_any(normalized, ("kota", "chambal")):
        return "chandrapur_industrial"
    if _contains_any(normalized, ("haridwar", "rishikesh")):
        return "siliguri_foothills"
    if _contains_any(normalized, ("mathura", "vrindavan")):
        return "vadodara_industrial"
    # New South India cities
    if _contains_any(normalized, ("tirupati", "seshachalam")):
        return "bengaluru_deccan"
    if _contains_any(normalized, ("warangal", "kakatiya")):
        return "bengaluru_deccan"
    if _contains_any(normalized, ("nellore",)):
        return "mumbai_coastal"
    if _contains_any(normalized, ("kanyakumari", "cape comorin")):
        return "mumbai_coastal"
    if _contains_any(normalized, ("ooty", "udhagamandalam", "nilgiri")):
        return "arctic_subarctic"
    if _contains_any(normalized, ("pondicherry", "puducherry")):
        return "mumbai_coastal"
    # New Northeast India cities
    if _contains_any(normalized, ("shillong", "meghalaya")):
        return "siliguri_foothills"
    if _contains_any(normalized, ("gangtok", "sikkim")):
        return "siliguri_foothills"
    if _contains_any(normalized, ("imphal", "manipur")):
        return "siliguri_foothills"
    if _contains_any(normalized, ("aizawl", "mizoram")):
        return "siliguri_foothills"
    if _contains_any(normalized, ("agartala", "tripura")):
        return "siliguri_foothills"
    if _contains_any(normalized, ("itanagar", "arunachal")):
        return "siliguri_foothills"
    # New West India cities
    if _contains_any(normalized, ("panaji","goa","panjim")):
        return "mangalore_coastal"
    if _contains_any(normalized, ("bikaner",)):
        return "solapur_inland"
    if _contains_any(normalized, ("ajmer",)):
        return "bengaluru_deccan"
    # New East India cities
    if _contains_any(normalized, ("rourkela",)):
        return "jamshedpur_industrial"
    if _contains_any(normalized, ("sambalpur", "hirakud")):
        return "vijayawada_riverine"
    if _contains_any(normalized, ("bokaro",)):
        return "jamshedpur_industrial"
    if _contains_any(normalized, ("bilaspur",)):
        return "chandrapur_industrial"
    if _contains_any(normalized, ("thane", "navi mumbai", "panvel", "belapur")):
        return "mumbai_coastal"
    if _contains_any(normalized, ("jalgaon", "dhule")):
        return "aurangabad_inland"
    if _contains_any(normalized, ("latur",)):
        return "solapur_inland"
    if _contains_any(normalized, ("hubli", "belagavi", "dharwad")):
        return "mysore_plateau"
    if _contains_any(normalized, ("kozhikode", "calicut", "kannur", "malabar")):
        return "mangalore_coastal"
    if _contains_any(normalized, ("salem", "tiruchirappalli", "trichy")):
        return "mysore_plateau"
    if _contains_any(normalized, ("rajkot", "bhavnagar", "porbandar", "jamnagar")):
        return "vadodara_industrial"
    if _contains_any(normalized, ("gandhinagar",)):
        return "bengaluru_deccan"
    if _contains_any(normalized, ("cuttack", "bhubaneswar")):
        return "vijayawada_riverine"
    if _contains_any(normalized, ("dhanbad", "rourkela")):
        return "chandrapur_industrial"
    if _contains_any(normalized, ("temperate", "industrial", "continental")):
        return "temperate_industrial"

    return None


def auto_select_region_key(
    input_data: EnvironmentInput,
    *,
    asset_profile: AssetProfile,
    uv_index: float | None,
    mic_activity: str | None,
    soil_resistivity_ohm_cm: float | None,
) -> str:
    chloride = input_data.chloride_ppm
    temperature = input_data.temperature_c
    humidity = input_data.relative_humidity_pct
    uv = uv_index or 5.0
    mic = normalize_mic_activity(mic_activity)
    normalized_asset = asset_profile.key

    # More specific coastal rules FIRST (before broader mumbai_coastal)
    # Mangalore: extreme humidity 82%, very high chloride 150
    if humidity >= 80 and temperature >= 25 and chloride >= 140:
        return "mangalore_coastal"
    # Ratnagiri: high humidity 78%, moderate-high chloride 140, temp 27C (lower than Puri 28C)
    if humidity >= 76 and 25 <= temperature <= 27 and chloride >= 120 and chloride < 170:
        return "ratnagiri_coastal"
    # Puri: high humidity 78%, high chloride 120, temp 28C (higher than Ratnagiri 27C)
    if humidity >= 74 and temperature >= 28 and chloride >= 100 and chloride < 165:
        return "puri_coastal"
    # General Mumbai/South Asia coastal
    if humidity >= 70 and temperature >= 25 and chloride >= 100:
        return "mumbai_coastal"

    if temperature >= 27 and humidity <= 45 and chloride <= 20:
        return "solapur_inland"

    if temperature >= 27 and humidity <= 48 and chloride <= 12:
        return "malkapur_inland"

    if temperature >= 27 and humidity <= 52 and chloride <= 15:
        return "amravati_inland"

    if temperature >= 28 and humidity <= 50 and chloride >= 10:
        return "chandrapur_industrial"
    if temperature <= 25 and humidity >= 55 and chloride <= 15:
        return "ranchi_plateau"
    if humidity >= 70 and temperature <= 25 and chloride >= 10:
        return "siliguri_foothills"
    if temperature >= 30 and humidity <= 60 and uv >= 7.0:
        return "vadodara_industrial"
    if 22 <= temperature <= 26 and 50 <= humidity <= 65 and chloride <= 10:
        return "bengaluru_deccan"
    if 22 <= temperature <= 26 and humidity <= 60 and chloride <= 10:
        return "mysore_plateau"
    if temperature >= 28 and humidity >= 65 and 20 <= chloride <= 50:
        return "vijayawada_riverine"

    if 25 <= temperature <= 28 and 46 <= humidity <= 52 and chloride <= 20:
        return "aurangabad_inland"

    if temperature >= 25 and humidity <= 60 and chloride <= 30:
        return "nagpur_inland"

    if chloride >= 22000 and temperature <= 12 and _contains_any(normalized_asset, ("offshore", "marine")):
        return "north_sea_offshore"
    if chloride >= 20000 and temperature >= 24 and humidity >= 72:
        return "gulf_tropical_marine"
    if humidity >= 78 and temperature >= 20 and mic in ("medium", "high"):
        return "monsoon_coastal"
    if temperature <= -5:
        return "arctic_subarctic"
    if humidity <= 35 and temperature >= 30 and uv >= 8:
        return "arid_desert_industrial"
    if (asset_profile.buried and (soil_resistivity_ohm_cm or 5000.0) < 1800) or (
        humidity >= 78 and temperature >= 25 and chloride >= 6000
    ):
        return "equatorial_humid_urban"
    if 23 <= temperature <= 25 and 64 <= humidity <= 70 and chloride <= 13:
        return "sangvi_inland"

    if 22 <= temperature <= 28 and 55 <= humidity <= 75 and 13 <= chloride <= 100:
        return "pune_inland"
    if 25 <= temperature <= 27 and 65 <= humidity <= 72 and chloride <= 15:
        return "kolhapur_inland"

    if 22 <= temperature <= 26 and 55 <= humidity <= 70 and chloride <= 12:
        return "nashik_inland"

    return DEFAULT_REGION_KEY


def get_region_pack(
    input_data: EnvironmentInput,
    *,
    asset_profile: AssetProfile,
    region_hint: str | None,
    uv_index: float | None,
    mic_activity: str | None,
    soil_resistivity_ohm_cm: float | None,
) -> RegionCalibrationPack:
    explicit_region_key = canonicalize_region_key(region_hint)
    selected_region_key = explicit_region_key or auto_select_region_key(
        input_data,
        asset_profile=asset_profile,
        uv_index=uv_index,
        mic_activity=mic_activity,
        soil_resistivity_ohm_cm=soil_resistivity_ohm_cm,
    )
    return REGION_CALIBRATION_PACKS.get(selected_region_key, REGION_CALIBRATION_PACKS["global_default"])


def compliance_factor(compliance_standard: str | None) -> float:
    normalized = (compliance_standard or "").strip().lower()
    if "norsok" in normalized:
        return 0.84
    if "nace" in normalized:
        return 0.86
    if "iso 12944" in normalized:
        return 0.89
    if "astm" in normalized:
        return 0.93
    return 1.00


def criticality_factor(criticality: str | None) -> float:
    level = normalize_criticality(criticality)
    if level == "mission_critical":
        return 1.20
    if level == "high":
        return 1.12
    if level == "medium":
        return 1.05
    return 1.00


def _mic_factor(mic_activity: str | None) -> float:
    level = normalize_mic_activity(mic_activity)
    if level == "high":
        return 1.55
    if level == "medium":
        return 1.25
    return 1.00


def _temperature_factor(temperature_c: float) -> float:
    # Arrhenius-style Q10 scaling around 20 C.
    return clamp(2 ** ((temperature_c - 20.0) / 10.0), 0.35, 5.50)


def _humidity_factor(relative_humidity_pct: float) -> float:
    rh = clamp(relative_humidity_pct, 0.0, 100.0)
    if rh < 40:
        return 0.45
    if rh < 60:
        return 0.45 + ((rh - 40.0) / 20.0) * 0.45
    if rh < 80:
        return 0.90 + ((rh - 60.0) / 20.0) * 0.60
    return 1.50 + ((rh - 80.0) / 20.0) * 1.10


def _chloride_factor(chloride_ppm: float) -> float:
    return clamp(1.0 + (log10(max(chloride_ppm, 0.0) + 1.0) / 2.2), 1.0, 3.2)


def _ph_factor(ph: float) -> float:
    deviation = abs(clamp(ph, 0.0, 14.0) - 7.0)
    return clamp(1.0 + (deviation ** 1.25) * 0.12, 1.0, 2.4)


def _oxygen_factor(dissolved_oxygen_mg_l: float) -> float:
    return clamp(1.0 + (dissolved_oxygen_mg_l - 4.5) * 0.07, 0.75, 1.7)


def _uv_factor(uv_index: float | None) -> float:
    if uv_index is None:
        return 1.0
    normalized = clamp((uv_index - 3.0) / 8.0, 0.0, 1.5)
    return 1.0 + normalized * 0.22


def _soil_factor(soil_resistivity_ohm_cm: float | None, buried: bool) -> float:
    if not buried:
        return 1.0

    resistivity = max(soil_resistivity_ohm_cm or 5000.0, 200.0)
    return clamp((7000.0 / resistivity) ** 0.30, 0.75, 1.9)


def compute_environment_multipliers(
    input_data: EnvironmentInput,
    *,
    uv_index: float | None,
    mic_activity: str | None,
    soil_resistivity_ohm_cm: float | None,
    asset_profile: AssetProfile,
    region_pack: RegionCalibrationPack,
) -> dict[str, float]:
    temperature_multiplier = clamp(
        _temperature_factor(input_data.temperature_c) * region_pack.temperature_multiplier,
        0.30,
        6.00,
    )
    humidity_multiplier = clamp(
        _humidity_factor(input_data.relative_humidity_pct) * region_pack.humidity_multiplier,
        0.35,
        3.20,
    )
    chloride_multiplier = clamp(
        _chloride_factor(input_data.chloride_ppm) * region_pack.chloride_multiplier,
        0.90,
        3.60,
    )
    uv_multiplier = clamp(_uv_factor(uv_index) * region_pack.uv_multiplier, 0.80, 1.80)
    mic_multiplier = clamp(_mic_factor(mic_activity) * region_pack.mic_multiplier, 0.90, 2.10)
    soil_multiplier = clamp(
        _soil_factor(soil_resistivity_ohm_cm, asset_profile.buried) * region_pack.soil_multiplier,
        0.70,
        2.10,
    )

    return {
        "temperature": temperature_multiplier,
        "humidity": humidity_multiplier,
        "chloride": chloride_multiplier,
        "ph": _ph_factor(input_data.ph),
        "oxygen": _oxygen_factor(input_data.dissolved_oxygen_mg_l),
        "uv": uv_multiplier,
        "mic": mic_multiplier,
        "soil": soil_multiplier,
    }


def classify_environment_band(severity_score: float) -> str:
    if severity_score >= 80:
        return "critical"
    if severity_score >= 60:
        return "high"
    if severity_score >= 35:
        return "moderate"
    return "low"


def calculate_environmental_severity(
    input_data: EnvironmentInput,
    *,
    uv_index: float | None = None,
    mic_activity: str | None = None,
    soil_resistivity_ohm_cm: float | None = None,
    asset_type: str | None = None,
    region_hint: str | None = None,
) -> tuple[float, str, dict[str, float], RegionCalibrationPack]:
    asset_profile = get_asset_profile(asset_type)
    region_pack = get_region_pack(
        input_data,
        asset_profile=asset_profile,
        region_hint=region_hint,
        uv_index=uv_index,
        mic_activity=mic_activity,
        soil_resistivity_ohm_cm=soil_resistivity_ohm_cm,
    )
    multipliers = compute_environment_multipliers(
        input_data,
        uv_index=uv_index,
        mic_activity=mic_activity,
        soil_resistivity_ohm_cm=soil_resistivity_ohm_cm,
        asset_profile=asset_profile,
        region_pack=region_pack,
    )

    temperature_score = clamp((input_data.temperature_c + 20.0) / 80.0 * 100.0, 0.0, 100.0)
    humidity_score = clamp(input_data.relative_humidity_pct, 0.0, 100.0)
    chloride_score = clamp(log10(input_data.chloride_ppm + 1.0) * 25.0, 0.0, 100.0)
    ph_score = clamp(abs(input_data.ph - 7.0) * 16.0, 0.0, 100.0)
    oxygen_score = clamp(input_data.dissolved_oxygen_mg_l * 10.0, 0.0, 100.0)
    uv_score = clamp((uv_index or 0.0) * 9.0, 0.0, 100.0)
    mic_score = {"low": 20.0, "medium": 55.0, "high": 85.0}[normalize_mic_activity(mic_activity)]
    soil_score = clamp((6000.0 - (soil_resistivity_ohm_cm or 5000.0)) / 60.0, 0.0, 100.0)

    if asset_profile.buried:
        severity = (
            0.16 * temperature_score
            + 0.18 * humidity_score
            + 0.25 * chloride_score
            + 0.12 * ph_score
            + 0.09 * oxygen_score
            + 0.02 * uv_score
            + 0.08 * mic_score
            + 0.10 * soil_score
        )
    else:
        severity = (
            0.18 * temperature_score
            + 0.20 * humidity_score
            + 0.28 * chloride_score
            + 0.14 * ph_score
            + 0.10 * oxygen_score
            + 0.05 * uv_score
            + 0.05 * mic_score
        )

    severity *= region_pack.severity_multiplier

    bounded = clamp(severity, 0.0, 100.0)

    from app.algorithms.reasoning_engine import generate_severity_rationale
    rationale = generate_severity_rationale(
        severity_score=bounded,
        multipliers=multipliers,
        region_label=region_pack.label,
        region_key=region_pack.key,
        asset_key=asset_type or "generic_asset",
        input_data=input_data,
    )
    return bounded, rationale, multipliers, region_pack


def compute_corrosion_rates(
    *,
    material: MaterialCalibration,
    multipliers: dict[str, float],
    asset_profile: AssetProfile,
    region_pack: RegionCalibrationPack,
    compliance_standard: str | None,
    criticality: str | None,
    input_data: EnvironmentInput | None = None,
    construction_material_key: str | None = None,
) -> tuple[float, float]:
    environment_multiplier = (
        0.22 * multipliers["temperature"]
        + 0.18 * multipliers["humidity"]
        + 0.25 * multipliers["chloride"]
        + 0.15 * multipliers["ph"]
        + 0.08 * multipliers["oxygen"]
        + 0.04 * multipliers["uv"]
        + 0.05 * multipliers["mic"]
        + 0.03 * multipliers["soil"]
    )

    base_rate_for_comparison = (
        material.base_uniform_rate_mm_per_year
        * environment_multiplier
        * asset_profile.exposure_factor
        * region_pack.rate_multiplier
        * compliance_factor(compliance_standard)
    )
    uniform_rate = base_rate_for_comparison
    # Apply construction-material-specific corrosion rate adjustment
    if construction_material_key and construction_material_key in MATERIAL_CATALOG:
        cons_mat = MATERIAL_CATALOG[construction_material_key]
        # Use actual environmental data if available, otherwise derive from multipliers
        _temp = input_data.temperature_c if input_data else (uniform_rate * 30.0 / 0.12 if uniform_rate > 0 else 25.0)
        _rh = input_data.relative_humidity_pct if input_data else ((multipliers.get("humidity", 1.0) - 1.0) * 100.0 + 60.0)
        _uv = multipliers.get("uv", 1.0)
        _ph = input_data.ph if input_data else 7.0
        _cl = input_data.chloride_ppm if input_data else 15.0
        # Use fixed base rate 0.12 for material formula (not uniform_rate which already has environmental factors)
        material_rate_adj = compute_material_corrosion_rate(
            cons_mat,
            base_environmental_rate_mm_year=0.12,
            chloride_exposure=_cl,
            temperature_c=_temp,
            relative_humidity_pct=_rh,
            uv_index=(_uv - 1.0) * 10.0 + 5.0,
            ph=_ph,
        )
        # Use material-specific rate as a multiplier on the environmental rate
        rate_ratio = material_rate_adj / max(base_rate_for_comparison, 0.001) if uniform_rate > 0 else 1.0
        uniform_rate *= max(0.3, min(3.0, rate_ratio))
    uniform_rate = clamp(uniform_rate, 0.0005, 1.5)

    localized_factor = 1.0 + (multipliers["chloride"] - 1.0) * 0.45
    localized_factor += (multipliers["mic"] - 1.0) * 0.35
    localized_factor += (multipliers["ph"] - 1.0) * 0.25
    localized_factor += material.localized_sensitivity * 0.10
    localized_factor = clamp(localized_factor, 1.0, 2.6)

    design_rate = uniform_rate * localized_factor * criticality_factor(criticality)
    design_rate = clamp(design_rate, uniform_rate, 2.2)

    return uniform_rate, design_rate


def estimate_lifespan_years(asset_profile: AssetProfile, design_corrosion_rate_mm_per_year: float) -> float:
    consumable_thickness_mm = max(
        asset_profile.initial_thickness_mm - asset_profile.minimum_safe_thickness_mm,
        0.1,
    )
    if design_corrosion_rate_mm_per_year <= 0:
        return 120.0

    lifespan = consumable_thickness_mm / design_corrosion_rate_mm_per_year
    return clamp(lifespan, 0.3, 120.0)


def compute_calibration_confidence(
    *,
    region_pack: RegionCalibrationPack,
    material: MaterialCalibration,
    severity_score: float,
    criticality: str | None,
) -> float:
    material_bonus = 0.06 if material.key != "custom" else 0.02
    severity_penalty = max(0.0, severity_score - 70.0) * 0.0017
    criticality_penalty = {
        "low": 0.0,
        "medium": 0.01,
        "high": 0.022,
        "mission_critical": 0.04,
    }[normalize_criticality(criticality)]

    confidence = region_pack.confidence_floor + material_bonus - severity_penalty - criticality_penalty
    return clamp(confidence, 0.62, 0.96)


def compute_uncertainty_bands(
    *,
    uniform_corrosion_rate_mm_per_year: float,
    design_corrosion_rate_mm_per_year: float,
    lifespan_years: float,
    risk_score: float,
    calibration_confidence: float,
    region_pack: RegionCalibrationPack,
    severity_score: float,
    asset_profile: AssetProfile,
) -> dict[str, tuple[float, float, float]]:
    relative_spread = (
        region_pack.uncertainty_sigma
        + (severity_score / 100.0) * 0.08
        + (1.0 - calibration_confidence) * 0.22
    )
    relative_spread = clamp(relative_spread, 0.08, 0.45)

    uniform_lower = clamp(uniform_corrosion_rate_mm_per_year * (1.0 - relative_spread), 0.0001, 3.0)
    uniform_upper = clamp(uniform_corrosion_rate_mm_per_year * (1.0 + relative_spread), uniform_lower, 3.0)

    design_lower = clamp(design_corrosion_rate_mm_per_year * (1.0 - relative_spread), uniform_lower, 3.2)
    design_upper = clamp(design_corrosion_rate_mm_per_year * (1.0 + relative_spread), design_lower, 3.2)

    consumable_thickness_mm = max(
        asset_profile.initial_thickness_mm - asset_profile.minimum_safe_thickness_mm,
        0.1,
    )
    lifespan_lower = clamp(consumable_thickness_mm / max(design_upper, 0.0001), 0.3, 120.0)
    lifespan_upper = clamp(consumable_thickness_mm / max(design_lower, 0.0001), lifespan_lower, 120.0)

    risk_delta = relative_spread * 35.0
    risk_lower = clamp(risk_score - risk_delta, 0.0, 100.0)
    risk_upper = clamp(risk_score + risk_delta, risk_lower, 100.0)

    return {
        "corrosion_rate_mm_per_year": (uniform_lower, uniform_upper, UNCERTAINTY_CONFIDENCE_LEVEL),
        "design_corrosion_rate_mm_per_year": (design_lower, design_upper, UNCERTAINTY_CONFIDENCE_LEVEL),
        "estimated_lifespan_years": (lifespan_lower, lifespan_upper, UNCERTAINTY_CONFIDENCE_LEVEL),
        "composite_risk_score": (risk_lower, risk_upper, UNCERTAINTY_CONFIDENCE_LEVEL),
    }


def compute_risk_score(
    *,
    environment_severity_score: float,
    uniform_corrosion_rate_mm_per_year: float,
    lifespan_years: float,
    criticality: str | None,
) -> float:
    rate_score = clamp((uniform_corrosion_rate_mm_per_year / 0.40) * 100.0, 0.0, 100.0)
    life_score = clamp((1.0 - min(lifespan_years, 80.0) / 80.0) * 100.0, 0.0, 100.0)

    criticality_boost = {
        "low": 0.0,
        "medium": 4.0,
        "high": 8.0,
        "mission_critical": 14.0,
    }[normalize_criticality(criticality)]

    composite = (
        0.40 * environment_severity_score
        + 0.35 * rate_score
        + 0.25 * life_score
        + criticality_boost
    )
    return clamp(composite, 0.0, 100.0)


def classify_failure_risk_from_score(risk_score: float) -> str:
    if risk_score >= 85:
        return "critical"
    if risk_score >= 65:
        return "high"
    if risk_score >= 40:
        return "moderate"
    return "low"
