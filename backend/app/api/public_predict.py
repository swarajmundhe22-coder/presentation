"""
Public multi-material prediction endpoint for the homepage demo.
No authentication required. No database dependency.
Directly uses the physics-based simulation engine.
"""

from uuid import uuid4, UUID
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.models.simulation import SimulationRequest, SimulationResult
from app.models.material import MaterialRead
from app.models.environment import EnvironmentInput
from app.models.common import AuditMetadata
from app.services.simulation_service import SimulationService
from app.algorithms.global_corrosion_model import classify_failure_risk_from_score

router = APIRouter(prefix="/simulation", tags=["simulation-public"])


# ─── Request / Response Models ───


class PerMaterialResult(BaseModel):
    material_name: str
    corrosion_rate_mm_per_year: float
    design_corrosion_rate_mm_per_year: float | None = None
    estimated_lifespan_years: float
    risk_score: float
    risk_classification: str


class PublicPredictRequest(BaseModel):
    city_name: str = Field(min_length=1, max_length=100)
    asset_name: str = Field(min_length=1, max_length=200)
    material_names: list[str] = Field(min_length=1)
    exposed_area_m2: float = Field(default=1.0, gt=0)
    exposure_time_hours: float = Field(default=87600, gt=0)  # 10 years default
    # Phase 3.4 — Loading and fatigue
    loading_stress_mpa: float | None = Field(default=None, ge=0)
    fatigue_cycles_per_year: float | None = Field(default=None, ge=0)
    # Phase 3.5 — Coating parameters
    coating_type: str | None = Field(default=None, max_length=100)
    coating_age_years: float | None = Field(default=None, ge=0)
    coating_dft_um: float | None = Field(default=None, ge=0)
    # Phase 3.3 — Galvanic toggle
    enable_galvanic_assessment: bool = Field(default=False)


class PublicPredictResponse(BaseModel):
    per_material: list[PerMaterialResult]
    composite_corrosion_rate_mm_per_year: float
    composite_estimated_lifespan_years: float
    composite_risk_score: float
    risk_classification: str
    region_key: str
    region_name: str
    city_name: str
    asset_name: str
    model_version: str
    generated_at: datetime
    # Phase 3.4 — Corrosion-Fatigue Interaction
    corrosion_fatigue_assessment: dict[str, object] | None = None
    # Phase 3.5 — Coating Assessment (overall composite)
    coating_assessment: dict[str, object] | None = None
    # Phase 3.3 — Galvanic Assessment (overall composite)
    galvanic_assessment: dict[str, object] | None = None


# ─── Material Name → Backend Key Mapping ───
# Maps frontend material names (from modelData.ts) to backend construction material keys.

MATERIAL_NAME_MAP: dict[str, dict[str, Any]] = {
    # Cementitious
    "M15 Concrete": {"key": "m15_concrete", "alloy_group": "cementitious", "density": 2350, "potential": -0.50},
    "M20 Concrete": {"key": "m20_concrete", "alloy_group": "cementitious", "density": 2400, "potential": -0.50},
    "M25 Concrete": {"key": "m25_concrete", "alloy_group": "cementitious", "density": 2420, "potential": -0.50},
    "M30 Concrete": {"key": "m30_concrete", "alloy_group": "cementitious", "density": 2450, "potential": -0.50},
    "M35 Concrete": {"key": "m35_concrete", "alloy_group": "cementitious", "density": 2470, "potential": -0.50},
    "M40 Concrete": {"key": "m40_concrete", "alloy_group": "cementitious", "density": 2480, "potential": -0.50},
    "M45 Concrete": {"key": "m40_concrete", "alloy_group": "cementitious", "density": 2490, "potential": -0.50},
    "M50 Concrete": {"key": "m50_concrete", "alloy_group": "cementitious", "density": 2500, "potential": -0.50},
    "M55 Concrete": {"key": "m50_concrete", "alloy_group": "cementitious", "density": 2510, "potential": -0.50},
    "M60 Concrete": {"key": "m60_concrete", "alloy_group": "cementitious", "density": 2520, "potential": -0.50},
    "OPC 43 Grade": {"key": "opc_43_cement", "alloy_group": "cementitious", "density": 1440, "potential": -0.55},
    "OPC 53 Grade": {"key": "opc_53_cement", "alloy_group": "cementitious", "density": 1440, "potential": -0.55},
    "PPC": {"key": "ppc_cement", "alloy_group": "cementitious", "density": 1380, "potential": -0.55},
    "PSC": {"key": "psc_cement", "alloy_group": "cementitious", "density": 1400, "potential": -0.55},
    "Sulphate Resisting": {"key": "marine_concrete", "alloy_group": "cementitious", "density": 2480, "potential": -0.50},
    "White Cement": {"key": "opc_43_cement", "alloy_group": "cementitious", "density": 1440, "potential": -0.55},
    "Lime Mortar": {"key": "lime_mortar", "alloy_group": "cementitious", "density": 1800, "potential": -0.55},
    "Cement Mortar (1:3)": {"key": "cement_mortar", "alloy_group": "cementitious", "density": 2100, "potential": -0.55},
    "Cement Plaster": {"key": "plaster_putty", "alloy_group": "cementitious", "density": 1900, "potential": -0.55},
    # Metallic
    "Fe250 (Mild Steel)": {"key": "fe250_mild_steel", "alloy_group": "ferrous", "density": 7850, "potential": -0.44},
    "Fe415 (Tor Steel)": {"key": "reinforced_steel", "alloy_group": "ferrous", "density": 7850, "potential": -0.44},
    "Fe500D": {"key": "fe500d_rebars", "alloy_group": "ferrous", "density": 7850, "potential": -0.44},
    "Fe550": {"key": "fe500d_rebars", "alloy_group": "ferrous", "density": 7850, "potential": -0.44},
    "Fe600": {"key": "fe500d_rebars", "alloy_group": "ferrous", "density": 7850, "potential": -0.44},
    "Structural Steel (IS2062)": {"key": "structural_steel", "alloy_group": "ferrous", "density": 7850, "potential": -0.44},
    "Stainless Steel 304": {"key": "stainless_304", "alloy_group": "austenitic_stainless", "density": 8000, "potential": -0.12},
    "Stainless Steel 316": {"key": "stainless_316", "alloy_group": "austenitic_stainless", "density": 8000, "potential": -0.10},
    "Duplex SS 2205": {"key": "stainless_316", "alloy_group": "duplex_stainless", "density": 8000, "potential": -0.08},
    "Galvanized Steel": {"key": "galvanized_steel", "alloy_group": "ferrous", "density": 7850, "potential": -0.60},
    "Weathering Steel (Corten)": {"key": "weathering_steel", "alloy_group": "ferrous", "density": 7850, "potential": -0.45},
    "Cast Iron (Ductile)": {"key": "cast_iron", "alloy_group": "ferrous", "density": 7200, "potential": -0.50},
    "Copper": {"key": "copper", "alloy_group": "copper", "density": 8960, "potential": 0.34},
    "Brass": {"key": "brass", "alloy_group": "copper", "density": 8500, "potential": 0.25},
    "Zinc": {"key": "zinc", "alloy_group": "zinc", "density": 7135, "potential": -0.76},
    "Wrought Iron": {"key": "wrought_iron", "alloy_group": "ferrous", "density": 7750, "potential": -0.45},
    "Aluminum 6061-T6": {"key": "aluminum_cladding", "alloy_group": "aluminum_alloy", "density": 2700, "potential": -0.83},
    # Stone
    "Basalt": {"key": "basalt_stone", "alloy_group": "stone", "density": 2900, "potential": -0.30},
    "Granite": {"key": "granite", "alloy_group": "stone", "density": 2700, "potential": -0.30},
    "Sandstone": {"key": "sandstone", "alloy_group": "stone", "density": 2200, "potential": -0.30},
    "Marble": {"key": "marble", "alloy_group": "stone", "density": 2700, "potential": -0.30},
    "Limestone": {"key": "limestone", "alloy_group": "stone", "density": 2400, "potential": -0.30},
    "Slate": {"key": "slate", "alloy_group": "stone", "density": 2750, "potential": -0.30},
    "Quartzite": {"key": "quartzite", "alloy_group": "stone", "density": 2650, "potential": -0.30},
    "Laterite": {"key": "sandstone", "alloy_group": "stone", "density": 2100, "potential": -0.30},
    # Polymer
    "Epoxy (Bisphenol-A)": {"key": "epoxy_coating", "alloy_group": "polymer", "density": 1600, "potential": -0.10},
    "Polyurethane Coating": {"key": "polyurethane_paint", "alloy_group": "polymer", "density": 1100, "potential": -0.10},
    "Bitumen": {"key": "waterproof_bitumen", "alloy_group": "polymer", "density": 1100, "potential": -0.10},
    "EPS (Expanded Polystyrene)": {"key": "eps_foam", "alloy_group": "polymer", "density": 22, "potential": -0.10},
    "XPS (Extruded Polystyrene)": {"key": "xps_foam", "alloy_group": "polymer", "density": 30, "potential": -0.10},
    "Silicone Sealant": {"key": "silicone_sealant", "alloy_group": "polymer", "density": 1100, "potential": -0.10},
    "Rubber (EPDM)": {"key": "rubber_gasket", "alloy_group": "polymer", "density": 1200, "potential": -0.10},
    "Acrylic Coating": {"key": "epoxy_coating", "alloy_group": "polymer", "density": 1200, "potential": -0.10},
    # Timber
    "Teak": {"key": "timber_teak", "alloy_group": "timber", "density": 660, "potential": -0.20},
    "Sal": {"key": "timber_sal", "alloy_group": "timber", "density": 720, "potential": -0.20},
    "Deodar (Cedar)": {"key": "deodar_wood", "alloy_group": "timber", "density": 560, "potential": -0.20},
    "Pine": {"key": "pine_wood", "alloy_group": "timber", "density": 500, "potential": -0.20},
    "Bamboo": {"key": "bamboo", "alloy_group": "timber", "density": 700, "potential": -0.20},
    "Plywood": {"key": "plywood", "alloy_group": "timber", "density": 650, "potential": -0.20},
    # Masonry
    "Red Brick (Burnt Clay)": {"key": "red_brick", "alloy_group": "masonry", "density": 1920, "potential": -0.40},
    "Fly Ash Brick": {"key": "fly_ash_brick", "alloy_group": "masonry", "density": 1850, "potential": -0.40},
    "Concrete Block (Solid)": {"key": "concrete_block", "alloy_group": "masonry", "density": 2000, "potential": -0.40},
    "AAC Block (Autoclaved)": {"key": "aac_block", "alloy_group": "masonry", "density": 650, "potential": -0.40},
    "Engineering Brick (Class A)": {"key": "engineering_brick", "alloy_group": "masonry", "density": 2200, "potential": -0.40},
    # Composite
    "GFRP (Glass Fiber Reinforced Polymer)": {"key": "gfrp_frp", "alloy_group": "composite", "density": 1900, "potential": -0.05},
    "Carbon Fiber (CFRP)": {"key": "carbon_fiber", "alloy_group": "composite", "density": 1600, "potential": -0.05},
    "Glass Panel (Laminated)": {"key": "glass_panel", "alloy_group": "composite", "density": 2500, "potential": -0.05},
    "Mineral Wool": {"key": "mineral_wool", "alloy_group": "composite", "density": 100, "potential": -0.05},
    # Ceramic
    "Vitrified Tile": {"key": "vitrified_tile", "alloy_group": "ceramic", "density": 2300, "potential": -0.30},
    "Ceramic Tile": {"key": "ceramic_tile", "alloy_group": "ceramic", "density": 2000, "potential": -0.30},
}

# ─── Asset Name → Asset Type Key Mapping ───

ASSET_NAME_MAP: dict[str, str] = {
    "Beam Bridge": "bridge_beam",
    "Suspension Bridge": "bridge_suspension",
    "Cooling Tower": "cooling_tower",
    "Flyover": "flyover_elevated_roadway",
    "High-Rise Tower": "high_rise_residential_it_tower",
    "Industrial Shed": "industrial_shed_warehouse",
    "Marine Vessel": "marine_vessel_hull",
    "Metro Viaduct": "metro_viaduct_station_canopy",
    "Fixed Offshore Platform": "offshore_platform_fixed",
    "FPSO Offshore Platform": "offshore_platform_fpso",
    "Water Tank": "rcc_water_tank_utility_tank",
    "RCC Structure": "reinforced_concrete",
    "Storage Tank": "storage_tank_ast",
    "Wind Turbine": "wind_turbine_tower",
    "Generic Infrastructure": "generic_asset",
    # Mumbai
    "Mumbai RCC Building": "mumbai_rcc_building",
    "Mumbai High-Rise Tower": "mumbai_highrise_tower",
    "Mumbai Coastal Bridge": "mumbai_coastal_bridge",
    "Mumbai Metro Viaduct": "mumbai_metro_viaduct",
    "Mumbai Seawall": "mumbai_seawall",
    "Mumbai Port Structure": "mumbai_port_structure",
    # Pune
    "Pune RCC Building": "pune_rcc_building",
    "Pune High-Rise / IT Tower": "pune_it_park_tower",
    "Pune Flyover": "pune_flyover",
    "Pune Water Treatment": "pune_water_treatment",
    "Pune Industrial Shed": "pune_flyover",
    # Kolhapur
    "Kolhapur RCC Building": "kolhapur_rcc_building",
    "Kolhapur Heritage Structure": "kolhapur_heritage_structure",
    "Kolhapur Flyover": "kolhapur_flyover",
    "Kolhapur Water Treatment": "kolhapur_water_treatment",
    "Kolhapur Industrial Shed": "kolhapur_flyover",
    # Sangvi
    "Sangvi RCC Building": "sangvi_rcc_building",
    "Sangvi High-Rise / IT Tower": "sangvi_highrise_tower",
    "Sangvi Water Tank": "sangvi_water_treatment",
    "Sangvi Industrial Shed": "sangvi_flyover",
    "Sangvi Flyover": "sangvi_flyover",
    # Nashik
    "Nashik RCC Building": "nashik_rcc_building",
    "Nashik Flyover": "nashik_flyover",
    "Nashik Water Treatment": "nashik_water_treatment",
    "Nashik Industrial Shed": "nashik_flyover",
    "Nashik High-Rise / IT Tower": "nashik_it_park_tower",
    # Aurangabad
    "Aurangabad RCC Building": "aurangabad_rcc_building",
    "Aurangabad Heritage Structure": "kolhapur_heritage_structure",
    "Aurangabad Flyover": "aurangabad_flyover",
    "Aurangabad Water Tank": "aurangabad_water_treatment",
    "Aurangabad High-Rise / IT Tower": "aurangabad_it_park",
    # Nagpur
    "Nagpur RCC Building": "nagpur_rcc_building",
    "Nagpur High-Rise / IT Tower": "nagpur_it_park_tower",
    "Nagpur Flyover": "nagpur_flyover",
    "Nagpur Water Treatment": "nagpur_water_treatment",
    "Nagpur Industrial Shed": "nagpur_flyover",
    # Amravati
    "Amravati RCC Building": "amravati_rcc_building",
    "Amravati Flyover": "amravati_flyover",
    "Amravati Water Tank": "amravati_water_treatment",
    "Amravati Industrial Shed": "amravati_flyover",
    "Amravati High-Rise / IT Tower": "amravati_highrise_tower",
    # Malkapur
    "Malkapur RCC Building": "malkapur_rcc_building",
    "Malkapur Water Tank": "malkapur_water_treatment",
    "Malkapur Flyover": "malkapur_flyover",
    "Malkapur Industrial Shed": "malkapur_flyover",
    "Malkapur High-Rise / IT Tower": "malkapur_highrise_tower",
    # Solapur
    "Solapur RCC Building": "solapur_rcc_building",
    "Solapur Water Tank": "solapur_water_treatment",
    "Solapur Flyover": "solapur_flyover",
    "Solapur Industrial Shed": "solapur_flyover",
    "Solapur High-Rise / IT Tower": "solapur_highrise_tower",
    # Global city assets — mapped to canonical asset type keys (NOT region keys)
    # Global city assets — mapped to city-specific asset profile keys (new in ASSET_PROFILES)
    # These provide calibrated thickness and exposure factors per city
    "Houston High-Rise Tower": "houston_highrise_tower",
    "Houston Pipeline Network": "houston_pipeline_network",
    "Houston Refinery Structure": "houston_refinery_structure",
    "Houston Port Structure": "houston_port_structure",
    "Houston Storage Tank": "houston_storage_tank",
    "Rotterdam Port Structure": "rotterdam_port_structure",
    "Rotterdam Seawall": "rotterdam_seawall",
    "Rotterdam Pipeline Network": "rotterdam_pipeline_network",
    "Rotterdam High-Rise Tower": "rotterdam_highrise_tower",
    "Rotterdam Water Treatment Facility": "rotterdam_water_treatment",
    "Tokyo High-Rise Tower": "tokyo_highrise_tower",
    "Tokyo Underground Metro": "tokyo_underground_metro",
    "Tokyo Coastal Bridge": "tokyo_coastal_bridge",
    "Tokyo Water Treatment Facility": "tokyo_water_treatment",
    "Los Angeles High-Rise Tower": "losangeles_highrise_tower",
    "Los Angeles Port Structure": "losangeles_port_structure",
    "Los Angeles Flyover": "losangeles_flyover",
    "Los Angeles Water Treatment": "losangeles_water_treatment",
    "Los Angeles Storage Tank": "losangeles_storage_tank",
    "Sydney High-Rise Tower": "sydney_highrise_tower",
    "Sydney Coastal Bridge": "sydney_coastal_bridge",
    "Sydney Port Structure": "sydney_port_structure",
    "Sydney Water Treatment": "sydney_water_treatment",
    "Sydney Seawall": "sydney_seawall",
    "Rio de Janeiro High-Rise Tower": "rio_highrise_tower",
    "Rio de Janeiro Coastal Bridge": "rio_coastal_bridge",
    "Rio de Janeiro Port Structure": "rio_port_structure",
    "Rio de Janeiro Seawall": "rio_seawall",
    "Rio de Janeiro Water Treatment": "rio_water_treatment",
    "Cape Town Port Structure": "capetown_port_structure",
    "Cape Town Seawall": "capetown_seawall",
    "Cape Town High-Rise Tower": "capetown_highrise_tower",
    "Cape Town Water Treatment": "capetown_water_treatment",
    "Cape Town Coastal Bridge": "capetown_coastal_bridge",
    "Singapore Port Structure": "singapore_port_structure",
    "Singapore High-Rise Tower": "singapore_highrise_tower",
    "Singapore Seawall": "singapore_seawall",
    "Singapore Underground Metro": "singapore_underground_metro",
    "Singapore Desalination Plant": "singapore_desalination_plant",
    "Dubai High-Rise Tower": "dubai_highrise_tower",
    "Dubai Port Structure": "dubai_port_structure",
    "Dubai Seawall": "dubai_seawall",
    "Dubai Desalination Plant": "dubai_desalination_plant",
    "Dubai Flyover": "dubai_flyover",
    "Shanghai High-Rise Tower": "shanghai_highrise_tower",
    "Shanghai Port Structure": "shanghai_port_structure",
    "Shanghai Coastal Bridge": "shanghai_coastal_bridge",
    "Shanghai Underground Metro": "shanghai_underground_metro",
    "Shanghai Airport Terminal": "shanghai_airport_terminal",
    "London Heritage Structure": "london_heritage_structure",
    "London Underground Metro": "london_underground_metro",
    "London Bridge": "london_bridge",
    "London Government Building": "london_government_building",
    "London Water Treatment": "london_water_treatment",
    "New York High-Rise Tower": "newyork_highrise_tower",
    "New York Coastal Bridge": "newyork_coastal_bridge",
    "New York Underground Metro": "newyork_underground_metro",
    "New York Port Structure": "newyork_port_structure",
    "New York Seawall": "newyork_seawall",
    # ─── Oslo (Norway) ───
    "Oslo Fjord Bridge": "oslo_fjord_bridge",
    "Oslo Port Structure": "oslo_port_structure",
    "Oslo Heritage Structure": "oslo_heritage_structure",
    # ─── Moscow (Russia) ───
    "Moscow High-Rise Tower": "moscow_highrise_tower",
    "Moscow Underground Metro": "moscow_underground_metro",
    "Moscow Industrial Plant": "moscow_industrial_plant",
    # ─── Beijing (China) ───
    "Beijing High-Rise Tower": "beijing_highrise_tower",
    "Beijing Bridge": "beijing_bridge",
    "Beijing Airport Terminal": "beijing_airport_terminal",
    "Beijing Underground Metro": "beijing_underground_metro",
    # ─── Jakarta (Indonesia) ───
    "Jakarta Coastal Bridge": "jakarta_coastal_bridge",
    "Jakarta High-Rise Tower": "jakarta_highrise_tower",
    "Jakarta Port Structure": "jakarta_port_structure",
    # ─── Lagos (Nigeria) ───
    "Lagos Coastal Bridge": "lagos_coastal_bridge",
    "Lagos Port Structure": "lagos_port_structure",
    "Lagos High-Rise Tower": "lagos_highrise_tower",
    # ─── Mexico City (Mexico) ───
    "Mexico City High-Rise Tower": "mexicocity_highrise_tower",
    "Mexico City Bridge": "mexicocity_bridge",
    "Mexico City Underground Metro": "mexicocity_underground_metro",
}

# ─── City Name → Environment Data ───

CITY_ENV_MAP: dict[str, dict[str, Any]] = {
    # Coastal marine (ISO C5-CX)
    "Mumbai": {
        "temperature_c": 30.0,
        "relative_humidity_pct": 82.0,
        "chloride_ppm": 8.5,
        "ph": 6.8,
        "dissolved_oxygen_mg_l": 6.5,
        "region_key": "mumbai_coastal",
        "region_name": "Mumbai Coastal (Arabian Sea)",
    },
    "Singapore": {
        "temperature_c": 29.0,
        "relative_humidity_pct": 85.0,
        "chloride_ppm": 12.0,
        "ph": 6.5,
        "dissolved_oxygen_mg_l": 6.2,
        "region_key": "equatorial_humid_urban",
        "region_name": "Equatorial Humid Urban",
    },
    "Dubai": {
        "temperature_c": 33.0,
        "relative_humidity_pct": 62.0,
        "chloride_ppm": 15.0,
        "ph": 7.5,
        "dissolved_oxygen_mg_l": 7.0,
        "region_key": "arid_desert_industrial",
        "region_name": "Arid Desert Industrial",
    },
    "Shanghai": {
        "temperature_c": 27.0,
        "relative_humidity_pct": 74.0,
        "chloride_ppm": 10.0,
        "ph": 6.8,
        "dissolved_oxygen_mg_l": 6.8,
        "region_key": "temperate_industrial",
        "region_name": "Temperate Industrial",
    },
    "London": {
        "temperature_c": 13.0,
        "relative_humidity_pct": 78.0,
        "chloride_ppm": 5.0,
        "ph": 7.0,
        "dissolved_oxygen_mg_l": 7.5,
        "region_key": "temperate_industrial",
        "region_name": "Temperate Industrial",
    },
    "New York": {
        "temperature_c": 16.0,
        "relative_humidity_pct": 70.0,
        "chloride_ppm": 8.0,
        "ph": 7.0,
        "dissolved_oxygen_mg_l": 7.2,
        "region_key": "temperate_industrial",
        "region_name": "Temperate Industrial",
    },
    # Global cities (7 new)
    "Houston": {
        "temperature_c": 21.0,
        "relative_humidity_pct": 75.0,
        "chloride_ppm": 6.0,
        "ph": 7.0,
        "dissolved_oxygen_mg_l": 6.8,
        "region_key": "houston_gulf_coastal",
        "region_name": "Houston Gulf Coastal (Texas - Humid Subtropical)",
    },
    "Rotterdam": {
        "temperature_c": 11.0,
        "relative_humidity_pct": 78.0,
        "chloride_ppm": 8.0,
        "ph": 7.2,
        "dissolved_oxygen_mg_l": 7.5,
        "region_key": "rotterdam_marine_port",
        "region_name": "Rotterdam Marine Port (Netherlands - North Sea)",
    },
    "Tokyo": {
        "temperature_c": 17.0,
        "relative_humidity_pct": 72.0,
        "chloride_ppm": 5.0,
        "ph": 7.0,
        "dissolved_oxygen_mg_l": 7.0,
        "region_key": "tokyo_subtropical_urban",
        "region_name": "Tokyo Subtropical Urban (Kanto Plain - Japan)",
    },
    "Los Angeles": {
        "temperature_c": 19.0,
        "relative_humidity_pct": 65.0,
        "chloride_ppm": 5.0,
        "ph": 7.1,
        "dissolved_oxygen_mg_l": 7.2,
        "region_key": "los_angeles_coastal_basin",
        "region_name": "Los Angeles Coastal Basin (California - Mediterranean)",
    },
    "Sydney": {
        "temperature_c": 18.0,
        "relative_humidity_pct": 68.0,
        "chloride_ppm": 6.0,
        "ph": 7.1,
        "dissolved_oxygen_mg_l": 7.1,
        "region_key": "sydney_temperate_coastal",
        "region_name": "Sydney Temperate Coastal (New South Wales - Australia)",
    },
    "Rio de Janeiro": {
        "temperature_c": 25.0,
        "relative_humidity_pct": 76.0,
        "chloride_ppm": 10.0,
        "ph": 6.8,
        "dissolved_oxygen_mg_l": 6.5,
        "region_key": "rio_tropical_maritime",
        "region_name": "Rio de Janeiro Tropical Maritime (Brazil - Atlantic Coast)",
    },
    "Cape Town": {
        "temperature_c": 17.0,
        "relative_humidity_pct": 70.0,
        "chloride_ppm": 6.5,
        "ph": 7.2,
        "dissolved_oxygen_mg_l": 7.3,
        "region_key": "cape_town_mediterranean_coastal",
        "region_name": "Cape Town Mediterranean Coastal (Western Cape - South Africa)",
    },
    "Pune": {
        "temperature_c": 28.0,
        "relative_humidity_pct": 68.0,
        "chloride_ppm": 2.1,
        "ph": 7.2,
        "dissolved_oxygen_mg_l": 7.0,
        "region_key": "pune_inland",
        "region_name": "Pune Inland (Deccan Plateau)",
    },
    "Kolhapur": {
        "temperature_c": 27.0,
        "relative_humidity_pct": 72.0,
        "chloride_ppm": 1.8,
        "ph": 7.0,
        "dissolved_oxygen_mg_l": 7.2,
        "region_key": "kolhapur_inland",
        "region_name": "Kolhapur Inland (Southern Maharashtra - Western Ghats)",
    },
    "Sangvi": {
        "temperature_c": 29.0,
        "relative_humidity_pct": 65.0,
        "chloride_ppm": 1.5,
        "ph": 7.1,
        "dissolved_oxygen_mg_l": 6.8,
        "region_key": "sangvi_inland",
        "region_name": "Sangvi Inland (Western Pune Suburb - Ghat Foothills)",
    },
    "Nashik": {
        "temperature_c": 29.0,
        "relative_humidity_pct": 60.0,
        "chloride_ppm": 1.2,
        "ph": 7.3,
        "dissolved_oxygen_mg_l": 7.1,
        "region_key": "nashik_inland",
        "region_name": "Nashik Inland (Northern Maharashtra - Moderate)",
    },
    "Aurangabad": {
        "temperature_c": 31.0,
        "relative_humidity_pct": 55.0,
        "chloride_ppm": 1.0,
        "ph": 7.4,
        "dissolved_oxygen_mg_l": 7.3,
        "region_key": "aurangabad_inland",
        "region_name": "Aurangabad Inland (Marathwada - Dry)",
    },
    "Nagpur": {
        "temperature_c": 32.0,
        "relative_humidity_pct": 58.0,
        "chloride_ppm": 0.8,
        "ph": 7.5,
        "dissolved_oxygen_mg_l": 7.4,
        "region_key": "nagpur_inland",
        "region_name": "Nagpur Inland (Vidarbha - Semi-Arid)",
    },
    "Amravati": {
        "temperature_c": 33.0,
        "relative_humidity_pct": 52.0,
        "chloride_ppm": 0.6,
        "ph": 7.4,
        "dissolved_oxygen_mg_l": 7.5,
        "region_key": "amravati_inland",
        "region_name": "Amravati Inland (Northern Vidarbha - Hot Semi-Arid)",
    },
    "Malkapur": {
        "temperature_c": 31.0,
        "relative_humidity_pct": 50.0,
        "chloride_ppm": 0.5,
        "ph": 7.5,
        "dissolved_oxygen_mg_l": 7.5,
        "region_key": "malkapur_inland",
        "region_name": "Malkapur Inland (Buldhana - Northern Vidarbha)",
    },
    "Solapur": {
        "temperature_c": 35.0,
        "relative_humidity_pct": 45.0,
        "chloride_ppm": 0.4,
        "ph": 7.6,
        "dissolved_oxygen_mg_l": 7.6,
        "region_key": "solapur_inland",
        "region_name": "Solapur Inland (South-Central Dry)",
    },
    # ─── Global Cities (Patent Submission Coverage) ───
    "Chennai": {
        "temperature_c": 30.5,
        "relative_humidity_pct": 75.0,
        "chloride_ppm": 9.5,
        "ph": 7.8,
        "dissolved_oxygen_mg_l": 6.0,
        "region_key": "chennai_tropical_coastal",
        "region_name": "Chennai Tropical Coastal (Bay of Bengal - Coromandel Coast, India)",
    },
    "Oslo": {
        "temperature_c": 6.5,
        "relative_humidity_pct": 73.0,
        "chloride_ppm": 4.0,
        "ph": 7.2,
        "dissolved_oxygen_mg_l": 8.5,
        "region_key": "oslo_fjord_cold",
        "region_name": "Oslo Fjord Cold Maritime (Scandinavia - Oslofjord, Norway)",
    },
    "Moscow": {
        "temperature_c": 5.8,
        "relative_humidity_pct": 73.0,
        "chloride_ppm": 1.5,
        "ph": 7.3,
        "dissolved_oxygen_mg_l": 8.8,
        "region_key": "moscow_continental_cold",
        "region_name": "Moscow Continental Cold (Central Russia - Extreme Continental)",
    },
    "Beijing": {
        "temperature_c": 13.0,
        "relative_humidity_pct": 55.0,
        "chloride_ppm": 1.8,
        "ph": 7.1,
        "dissolved_oxygen_mg_l": 7.5,
        "region_key": "beijing_continental_industrial",
        "region_name": "Beijing Continental Industrial (North China - Heavy Industrial)",
    },
    "Jakarta": {
        "temperature_c": 28.5,
        "relative_humidity_pct": 82.0,
        "chloride_ppm": 8.0,
        "ph": 6.8,
        "dissolved_oxygen_mg_l": 5.8,
        "region_key": "jakarta_tropical_humid",
        "region_name": "Jakarta Tropical Humid (Java - Equatorial Monsoon)",
    },
    "Lagos": {
        "temperature_c": 27.0,
        "relative_humidity_pct": 82.0,
        "chloride_ppm": 10.5,
        "ph": 7.0,
        "dissolved_oxygen_mg_l": 5.5,
        "region_key": "lagos_tropical_maritime",
        "region_name": "Lagos Tropical Maritime (Nigeria - Gulf of Guinea)",
    },
    "Mexico City": {
        "temperature_c": 17.0,
        "relative_humidity_pct": 55.0,
        "chloride_ppm": 0.5,
        "ph": 7.2,
        "dissolved_oxygen_mg_l": 6.5,  # Reduced for 2240m altitude (75% sea-level O₂ partial pressure)
        "region_key": "mexico_city_highland",
        "region_name": "Mexico City Highland (Valley of Mexico - 2240m Altitude)",
    },
}


# System-level user_id for public predict (no auth required)
_SYSTEM_USER_ID = UUID("00000000-0000-0000-0000-000000000001")


def _build_material_read(mat_name: str, mat_info: dict) -> MaterialRead:
    """Build a MaterialRead Pydantic model from the mapping info."""
    now = datetime.now(timezone.utc)
    return MaterialRead(
        id=uuid4(),
        user_id=_SYSTEM_USER_ID,
        name=mat_name,
        alloy_group=mat_info["alloy_group"],
        density_kg_m3=mat_info["density"],
        electrochemical_potential_v=mat_info["potential"],
        created_at=now,
        updated_at=now,
    )


@router.post("/public-predict", response_model=PublicPredictResponse)
async def public_predict(payload: PublicPredictRequest) -> PublicPredictResponse:
    """
    Public multi-material prediction endpoint.
    Accepts a city name, asset name, and list of material names.
    Runs the physics-based simulation engine for each material.
    Returns per-material breakdown and composite aggregated results.
    """
    # Look up city environment data
    city_data = CITY_ENV_MAP.get(payload.city_name)
    if not city_data:
        available = ", ".join(CITY_ENV_MAP.keys())
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"City '{payload.city_name}' not found. Available: {available}")

    # Look up asset type key
    asset_type_key = ASSET_NAME_MAP.get(payload.asset_name, "generic_asset")

    # Build environment input
    env_input = EnvironmentInput(
        temperature_c=city_data["temperature_c"],
        relative_humidity_pct=city_data["relative_humidity_pct"],
        chloride_ppm=city_data["chloride_ppm"],
        ph=city_data["ph"],
        dissolved_oxygen_mg_l=city_data["dissolved_oxygen_mg_l"],
    )

    service = SimulationService()
    per_material_results: list[PerMaterialResult] = []
    last_result: SimulationResult | None = None

    for mat_name in payload.material_names:
        # Look up material info from map
        mat_info = MATERIAL_NAME_MAP.get(mat_name)
        if mat_info is None:
            # Fallback: use custom material with reasonable defaults
            mat_info = {"key": "custom", "alloy_group": "custom", "density": 2400, "potential": -0.40}

        material_read = _build_material_read(mat_name, mat_info)

        sim_request = SimulationRequest(
            material=material_read,
            environment=env_input,
            exposed_area_m2=payload.exposed_area_m2,
            exposure_time_hours=payload.exposure_time_hours,
            asset_type=asset_type_key,
            region=city_data["region_key"],
            uv_index=7.0,
            mic_activity="low",
            soil_resistivity_ohm_cm=4500.0,
            criticality="high",
            loading_stress_mpa=payload.loading_stress_mpa,
            fatigue_cycles_per_year=payload.fatigue_cycles_per_year,
            coating_type=payload.coating_type,
            coating_age_years=payload.coating_age_years,
            coating_dft_um=payload.coating_dft_um,
            enable_galvanic_assessment=payload.enable_galvanic_assessment,
            co2_partial_pressure_bar=getattr(payload, 'co2_partial_pressure_bar', 0.0),
            h2s_partial_pressure_bar=getattr(payload, 'h2s_partial_pressure_bar', 0.0),
            flow_velocity_ms=getattr(payload, 'flow_velocity_ms', None),
            pipe_id_mm=getattr(payload, 'pipe_id_mm', None),
            dissolved_oxygen_ppb=getattr(payload, 'dissolved_oxygen_ppb', None),
            initial_wall_thickness_mm=getattr(payload, 'initial_wall_thickness_mm', None),
        )

        result: SimulationResult = service.run_simulation(sim_request, construction_material_key=mat_info["key"])
        last_result = result  # capture the last iteration for coating/galvanic/fatigue data

        per_material_results.append(
            PerMaterialResult(
                material_name=mat_name,
                corrosion_rate_mm_per_year=round(result.corrosion_rate_mm_per_year, 6),
                design_corrosion_rate_mm_per_year=round(result.design_corrosion_rate_mm_per_year, 6) if result.design_corrosion_rate_mm_per_year else None,
                estimated_lifespan_years=round(result.estimated_lifespan_years, 2),
                risk_score=round(result.composite_risk_score or 0, 1),
                risk_classification=result.risk_classification.capitalize(),
            )
        )

    # Compute composite results
    rates = [r.corrosion_rate_mm_per_year for r in per_material_results]
    lifespans = [r.estimated_lifespan_years for r in per_material_results]
    risk_scores = [r.risk_score for r in per_material_results]

    composite_rate = sum(rates) / len(rates) if rates else 0.0
    composite_lifespan = min(lifespans) if lifespans else 0.0  # Worst-case lifespan
    composite_risk = max(risk_scores) if risk_scores else 0.0  # Worst-case risk

    return PublicPredictResponse(
        per_material=per_material_results,
        composite_corrosion_rate_mm_per_year=round(composite_rate, 6),
        composite_estimated_lifespan_years=round(composite_lifespan, 2),
        composite_risk_score=round(composite_risk, 1),
        risk_classification=classify_failure_risk_from_score(composite_risk).capitalize(),
        region_key=city_data["region_key"],
        region_name=city_data["region_name"],
        city_name=payload.city_name,
        asset_name=payload.asset_name,
        model_version="global-calibrated-v1.1.0",
        generated_at=datetime.now(timezone.utc),
        coating_assessment=last_result.coating_assessment.model_dump() if last_result and last_result.coating_assessment else None,
        galvanic_assessment=last_result.galvanic_assessment.model_dump() if last_result and last_result.galvanic_assessment else None,
        corrosion_fatigue_assessment=last_result.corrosion_fatigue_assessment.model_dump() if last_result and last_result.corrosion_fatigue_assessment else None,
    )
