from __future__ import annotations
from dataclasses import dataclass
from math import log, exp


def compute_material_corrosion_rate(
    material: ConstructionMaterial,
    base_environmental_rate_mm_year: float = 0.12,
    chloride_exposure: float = 0.0,
    temperature_c: float = 25.0,
    relative_humidity_pct: float = 65.0,
    uv_index: float = 5.0,
    ph: float = 7.0,
) -> float:
    """
    Compute material-specific corrosion/degradation rate based on material type.
    Dispatch to the appropriate formula for each material category.
    Returns rate in mm/year (or equivalent for non-metallic materials).
    """
    material_type = material.material_type
    base_rate = base_environmental_rate_mm_year

    if material_type == "metallic":
        # ISO 9223-inspired model: rate adjusted by chloride resistance and yield strength
        # Higher chloride_resistance = more resistant to Cl- attack
        # Higher yield_strength generally means better corrosion performance
        cl_factor = max(0.3, 1.0 - (material.chloride_resistance - 1.0) * 0.08)
        yield_factor = 1.0
        if material.yield_strength_mpa_max > 0:
            yield_factor = max(0.4, 1.0 - (material.yield_strength_mpa_max - 200.0) / 2000.0)
        temp_factor = 1.0 + (temperature_c - 20.0) * 0.015
        rh_factor = 1.0 + max(0, relative_humidity_pct - 60.0) * 0.01
        cl_exposure_factor = 1.0 + chloride_exposure * 0.02
        return base_rate * cl_factor * yield_factor * temp_factor * rh_factor * cl_exposure_factor

    elif material_type == "cementitious":
        # Carbonation-driven model for concrete/cement
        # Lower porosity = slower carbonation (Fick's 2nd law approximation)
        por_factor = material.porosity_pct / 15.0
        # Higher density = better durability
        dens_factor = max(0.3, 2400.0 / max(material.density_kg_m3, 1))
        co2_factor = 1.0 + (relative_humidity_pct - 50.0) * 0.005 if relative_humidity_pct > 50 else 0.8
        # Chloride ingress for marine environments
        cl_ingress = 1.0 + chloride_exposure * 0.015 * (10.0 / max(material.chloride_resistance, 1))
        return base_rate * 0.3 * por_factor * dens_factor * co2_factor * cl_ingress

    elif material_type == "timber":
        # Decay model: moisture content driven
        # Higher porosity/water_abs = more susceptible to decay
        moist_factor = material.water_absorption_pct / 15.0
        temp_decay = 1.0 + max(0, temperature_c - 15.0) * 0.02
        rh_decay = 1.0 + max(0, relative_humidity_pct - 70.0) * 0.015
        return base_rate * 0.15 * moist_factor * temp_decay * rh_decay

    elif material_type in ("stone", "masonry", "ceramic"):
        # Salt crystallization + freeze-thaw weathering
        por_factor = material.porosity_pct / 10.0
        wa_factor = material.water_absorption_pct / 8.0
        wet_cycles = 1.0 + max(0, relative_humidity_pct - 60.0) * 0.01
        # Higher compressive strength = more durable
        strength_factor = max(0.2, 40.0 / max(material.compressive_strength_mpa_max, 1))
        return base_rate * 0.08 * por_factor * wa_factor * wet_cycles * strength_factor

    elif material_type == "composite":
        # UV + moisture degradation for composites (GFRP, carbon fiber)
        uv_factor = 1.0 + uv_index * 0.02
        moist_factor = material.water_absorption_pct / 5.0
        temp_factor = 1.0 + max(0, temperature_c - 25.0) * 0.01
        # High chloride resistance means good matrix integrity
        cl_protection = max(0.2, 1.0 - (material.chloride_resistance - 1.0) * 0.05)
        return base_rate * 0.05 * uv_factor * moist_factor * temp_factor * cl_protection

    elif material_type == "polymer":
        # UV degradation + chemical attack for polymers
        uv_factor = 1.0 + uv_index * 0.03
        temp_factor = 1.0 + max(0, temperature_c - 20.0) * 0.025
        chem_factor = 1.0 + max(0, chloride_exposure - 5.0) * 0.01
        ph_factor = 1.0 + abs(ph - 7.0) * 0.02
        return base_rate * 0.04 * uv_factor * temp_factor * chem_factor * ph_factor

    else:
        # Default fallback
        return base_rate * 0.5



@dataclass(frozen=True)
class ConstructionMaterial:
    key: str
    material_type: str
    density_kg_m3: float
    porosity_pct: float
    water_absorption_pct: float
    compressive_strength_mpa_min: float
    compressive_strength_mpa_max: float
    tensile_strength_mpa_min: float
    tensile_strength_mpa_max: float
    yield_strength_mpa_min: float
    yield_strength_mpa_max: float
    modulus_of_elasticity_gpa: float
    thermal_conductivity_w_mk: float
    chloride_resistance: float
    corrosion_susceptibility: float
    description: str = ""

MATERIAL_CATALOG = {
    "m15_concrete": ConstructionMaterial("m15_concrete","cementitious",2350,15,7,15,20,2,3,0,0,25,1.0,4,5,"M15 lean concrete base"),
    "m20_concrete": ConstructionMaterial("m20_concrete","cementitious",2400,12,5,20,25,2.5,3.5,0,0,27,1.2,5,4,"M20 concrete standard RCC"),
    "m25_concrete": ConstructionMaterial("m25_concrete","cementitious",2420,10,4,25,30,3,4,0,0,28,1.3,6,3.5,"M25 concrete bridges slabs"),
    "m30_concrete": ConstructionMaterial("m30_concrete","cementitious",2450,8,3.5,30,35,3.5,4.5,0,0,30,1.4,7,3,"M30 concrete high-strength"),
    "m35_concrete": ConstructionMaterial("m35_concrete","cementitious",2470,6,3,35,40,4,5,0,0,31,1.5,7,2.5,"M35 concrete prestressed"),
    "m40_concrete": ConstructionMaterial("m40_concrete","cementitious",2480,5,2.5,40,45,4.5,5.5,0,0,32,1.6,8,2.5,"M40 concrete high-perf"),
    "m50_concrete": ConstructionMaterial("m50_concrete","cementitious",2500,4,2,50,55,5,6,0,0,33,1.7,8,2,"M50 concrete ultra-high"),
    "m60_concrete": ConstructionMaterial("m60_concrete","cementitious",2520,3,1.5,60,65,5.5,6.5,0,0,35,1.8,9,2,"M60 concrete HPC"),
    "prestressed_concrete": ConstructionMaterial("prestressed_concrete","cementitious",2500,6,2.5,40,60,4,6,0,0,35,1.5,8,2.5,"PSC precast bridges"),
    "marine_concrete": ConstructionMaterial("marine_concrete","cementitious",2480,6,2,35,45,4,5,0,0,32,1.3,9,2,"Marine grade concrete"),
    "opc_33_cement": ConstructionMaterial("opc_33_cement","cementitious",1440,25,22,33,40,1.5,2.5,0,0,14,0.3,4,6,"OPC 33 grade cement"),
    "opc_43_cement": ConstructionMaterial("opc_43_cement","cementitious",1440,22,18,43,50,2,3,0,0,17,0.3,5,5.5,"OPC 43 grade cement"),
    "opc_53_cement": ConstructionMaterial("opc_53_cement","cementitious",1440,20,15,53,60,2.5,3.5,0,0,20,0.3,6,5,"OPC 53 grade cement"),
    "ppc_cement": ConstructionMaterial("ppc_cement","cementitious",1380,28,25,33,43,1.5,2.5,0,0,15,0.25,7,4.5,"PPC fly ash cement"),
    "psc_cement": ConstructionMaterial("psc_cement","cementitious",1400,26,23,33,43,1.5,2.5,0,0,16,0.28,8,4,"PSC slag cement marine"),
    "lime_mortar": ConstructionMaterial("lime_mortar","cementitious",1800,25,20,2,5,0.3,0.8,0,0,5,0.7,3,6,"Lime mortar heritage"),
    "cement_mortar": ConstructionMaterial("cement_mortar","cementitious",2100,15,10,10,20,1,2,0,0,15,0.8,4,5,"Cement mortar 1:4"),
    "plaster_putty": ConstructionMaterial("plaster_putty","cementitious",1900,18,14,6,12,0.5,1.0,0,0,10,0.5,4,5,"Wall plaster putty"),
    "terrazzo": ConstructionMaterial("terrazzo","cementitious",2400,3,2,30,50,3,6,0,0,25,1.2,6,3,"Terrazzo flooring composite"),
    "reinforced_steel": ConstructionMaterial("reinforced_steel","metallic",7850,0.1,0.01,415,550,550,650,415,550,200,50,2,8,"Fe415/Fe550 TMT rebars"),
    "fe500d_rebars": ConstructionMaterial("fe500d_rebars","metallic",7850,0.1,0.01,500,550,565,650,500,550,200,50,2,8.5,"Fe500D ductile steel"),
    "fe250_mild_steel": ConstructionMaterial("fe250_mild_steel","metallic",7850,0.1,0.01,250,300,410,450,250,300,200,50,2,8,"Fe250 mild steel"),
    "structural_steel": ConstructionMaterial("structural_steel","metallic",7850,0.1,0.01,250,350,410,550,250,350,200,50,2,7,"MS sections frames"),
    "steel_sheet_pile": ConstructionMaterial("steel_sheet_pile","metallic",7850,0.1,0.01,350,450,450,550,350,450,200,50,1,9,"Steel sheet pile seawalls"),
    "galvanized_steel": ConstructionMaterial("galvanized_steel","metallic",7850,0.1,0.01,250,350,410,550,250,350,200,50,4,5,"Galvanized steel coated"),
    "weathering_steel": ConstructionMaterial("weathering_steel","metallic",7850,0.1,0.01,350,450,480,600,350,450,200,50,3,4,"Weathering steel COR-TEN"),
    "stainless_304": ConstructionMaterial("stainless_304","metallic",8000,0.1,0.01,205,300,515,620,205,300,193,16,8,2.5,"SS 304 general purpose"),
    "stainless_316": ConstructionMaterial("stainless_316","metallic",8000,0.1,0.01,210,310,520,630,210,310,193,16,10,2,"SS 316 marine grade"),
    "cast_iron": ConstructionMaterial("cast_iron","metallic",7200,0.5,0.05,400,600,150,200,150,200,110,50,1,8,"Cast iron pipes fittings"),
    "wrought_iron": ConstructionMaterial("wrought_iron","metallic",7750,0.2,0.02,230,280,340,380,230,280,190,50,2,6,"Wrought iron heritage"),
    "copper": ConstructionMaterial("copper","metallic",8960,0.1,0.01,200,300,220,280,200,280,117,385,8,2,"Copper sheet plumbing"),
    "brass": ConstructionMaterial("brass","metallic",8500,0.1,0.01,200,400,200,350,150,300,100,120,7,3,"Brass alloy fittings"),
    "bronze": ConstructionMaterial("bronze","metallic",8800,0.1,0.01,250,500,250,400,180,350,110,70,7,3,"Bronze architectural"),
    "zinc": ConstructionMaterial("zinc","metallic",7135,0.5,0.1,80,120,80,120,60,100,96,116,6,5,"Zinc sheet roofing"),
    "lead": ConstructionMaterial("lead","metallic",11340,0.5,0.05,10,20,15,25,10,20,14,35,5,3,"Lead flashing waterproof"),
    "aluminum_cladding": ConstructionMaterial("aluminum_cladding","metallic",2700,0.1,0.01,100,150,130,180,100,150,69,205,8,3,"Aluminum cladding panels"),
    "red_brick": ConstructionMaterial("red_brick","masonry",1920,18,15,7.5,12.5,1.5,2.5,0,0,12,0.7,3,5,"Burnt clay brick"),
    "fly_ash_brick": ConstructionMaterial("fly_ash_brick","masonry",1850,14,10,10,15,1.5,2.5,0,0,14,0.6,4,4,"Fly ash brick"),
    "concrete_block": ConstructionMaterial("concrete_block","masonry",2000,12,8,5,15,1,2,0,0,10,1.0,3,4,"Hollow concrete block"),
    "aac_block": ConstructionMaterial("aac_block","masonry",650,40,25,3,7,0.5,1,0,0,2,0.2,3,3.5,"AAC autoclaved block"),
    "engineering_brick": ConstructionMaterial("engineering_brick","masonry",2200,8,5,15,25,2,3,0,0,16,1.0,4,4.5,"Engineering brick class A"),
    "basalt_stone": ConstructionMaterial("basalt_stone","stone",2900,1.5,0.5,150,300,15,30,0,0,60,2.0,8,2,"Deccan basalt stone"),
    "granite": ConstructionMaterial("granite","stone",2700,1,0.3,150,250,12,20,0,0,50,2.8,9,1.5,"Granite stone"),
    "sandstone": ConstructionMaterial("sandstone","stone",2200,8,6,40,80,5,10,0,0,20,1.8,5,4,"Sandstone"),
    "marble": ConstructionMaterial("marble","stone",2700,1,0.4,60,100,6,12,0,0,30,2.7,6,3,"Marble stone flooring"),
    "limestone": ConstructionMaterial("limestone","stone",2400,5,3,40,80,5,10,0,0,25,1.5,5,3.5,"Limestone"),
    "slate": ConstructionMaterial("slate","stone",2750,1,0.5,100,200,10,20,0,0,50,2.0,7,2.5,"Slate stone roofing"),
    "quartzite": ConstructionMaterial("quartzite","stone",2650,1,0.3,200,350,15,25,0,0,70,3.0,9,1.5,"Quartzite hard stone"),
    "cast_stone": ConstructionMaterial("cast_stone","stone",2300,3,2,30,50,4,8,0,0,25,1.0,5,3.5,"Cast stone reconstituted"),
    "timber_teak": ConstructionMaterial("timber_teak","timber",660,35,30,50,60,80,100,0,0,12,0.15,6,3,"Teak wood"),
    "timber_sal": ConstructionMaterial("timber_sal","timber",720,40,35,45,55,70,90,0,0,13,0.17,5,3.5,"Sal wood"),
    "deodar_wood": ConstructionMaterial("deodar_wood","timber",560,45,40,40,50,60,80,0,0,10,0.12,5,3.5,"Deodar wood Himalayan cedar"),
    "pine_wood": ConstructionMaterial("pine_wood","timber",500,50,45,35,45,50,70,0,0,9,0.14,4,4,"Pine wood softwood"),
    "bamboo": ConstructionMaterial("bamboo","timber",700,30,25,40,80,100,200,0,0,18,0.25,5,3,"Bamboo engineered"),
    "plywood": ConstructionMaterial("plywood","timber",650,25,20,10,30,15,30,0,0,10,0.13,4,4,"Plywood board"),
    "vitrified_tile": ConstructionMaterial("vitrified_tile","ceramic",2300,0.3,0.3,100,150,5,10,0,0,40,1.2,10,1,"Vitrified tile flooring"),
    "ceramic_tile": ConstructionMaterial("ceramic_tile","ceramic",2000,5,5,30,60,3,8,0,0,25,1.0,6,2.5,"Ceramic tile wall"),
    "glass_panel": ConstructionMaterial("glass_panel","composite",2500,0,0.1,30,50,30,50,0,0,70,1.0,10,1,"Tempered glass panel"),
    "gfrp_frp": ConstructionMaterial("gfrp_frp","composite",1900,0.5,0.3,150,300,300,600,0,0,30,0.35,9,2,"GFRP fiber reinforced polymer"),
    "carbon_fiber": ConstructionMaterial("carbon_fiber","composite",1600,0.1,0.1,200,500,1500,3000,0,0,150,8,10,1,"Carbon fiber composite"),
    "mineral_wool": ConstructionMaterial("mineral_wool","composite",100,90,5,0.02,0.1,0.05,0.2,0,0,0.01,0.04,3,7,"Mineral wool insulation"),
    "waterproof_bitumen": ConstructionMaterial("waterproof_bitumen","polymer",1100,0.5,0.5,1,3,2,5,0,0,0.5,0.16,8,2.5,"Bitumen waterproof membrane"),
    "waterproof_polymer": ConstructionMaterial("waterproof_polymer","polymer",1200,0.3,0.3,5,15,10,25,0,0,2,0.2,9,2,"Polymer waterproof membrane"),
    "epoxy_coating": ConstructionMaterial("epoxy_coating","polymer",1600,0.1,0.1,50,80,30,50,0,0,5,0.25,10,1.5,"Epoxy resin coating"),
    "polyurethane_paint": ConstructionMaterial("polyurethane_paint","polymer",1100,0.5,0.5,10,20,10,20,0,0,2,0.3,8,2,"Polyurethane paint coating"),
    "eps_foam": ConstructionMaterial("eps_foam","polymer",22,95,2,0.05,0.2,0.1,0.3,0,0,0.01,0.035,3,8,"EPS expanded polystyrene"),
    "xps_foam": ConstructionMaterial("xps_foam","polymer",30,92,1.5,0.1,0.3,0.2,0.5,0,0,0.02,0.03,3,8,"XPS extruded polystyrene"),
    "silicone_sealant": ConstructionMaterial("silicone_sealant","polymer",1100,0.5,0.5,2,5,2,5,0,0,0.01,0.3,7,2,"Silicone sealant"),
    "rubber_gasket": ConstructionMaterial("rubber_gasket","polymer",1200,1,0.5,5,15,5,15,0,0,0.01,0.15,6,2,"Rubber gasket sealing"),
}

STRUCTURE_MATERIALS: dict[str, tuple[str, ...]] = {
    "bridge_beam": ("prestressed_concrete", "structural_steel", "reinforced_steel",),
    "bridge_suspension": ("structural_steel", "prestressed_concrete", "reinforced_steel", "stainless_304",),
    "cooling_tower": ("m25_concrete", "reinforced_steel", "cement_mortar", "epoxy_coating",),
    "flyover_elevated_roadway": ("prestressed_concrete", "structural_steel", "m35_concrete", "reinforced_steel",),
    "generic_asset": ("structural_steel", "m20_concrete", "reinforced_steel",),
    "high_rise_residential_it_tower": ("structural_steel", "reinforced_steel", "m40_concrete", "glass_panel", "aluminum_cladding", "epoxy_coating",),
    "industrial_shed_warehouse": ("structural_steel", "fe250_mild_steel", "m20_concrete", "cement_mortar", "fly_ash_brick", "galvanized_steel",),
    "marine_vessel_hull": ("weathering_steel", "aluminum_cladding", "stainless_316", "epoxy_coating",),
    "metro_viaduct_station_canopy": ("prestressed_concrete", "structural_steel", "m35_concrete", "glass_panel",),
    "offshore_platform_fixed": ("structural_steel", "stainless_316", "marine_concrete", "epoxy_coating",),
    "offshore_platform_fpso": ("weathering_steel", "stainless_316", "aluminum_cladding", "epoxy_coating",),
    "rcc_water_tank_utility_tank": ("m25_concrete", "reinforced_steel", "cement_mortar", "waterproof_polymer",),
    "reinforced_concrete": ("m20_concrete", "reinforced_steel",),
    "storage_tank_ast": ("structural_steel", "galvanized_steel", "epoxy_coating",),
    "wind_turbine_tower": ("structural_steel", "fe500d_rebars", "m40_concrete", "galvanized_steel",),
    "pune_it_park_tower": ("structural_steel", "fe500d_rebars", "m35_concrete", "glass_panel", "aluminum_cladding",),
    "pune_metro_viaduct": ("prestressed_concrete", "structural_steel", "m35_concrete", "epoxy_coating",),
    "pune_flyover": ("prestressed_concrete", "structural_steel", "m30_concrete", "waterproof_bitumen",),
    "pune_rcc_building": ("m25_concrete", "reinforced_steel", "red_brick", "cement_mortar", "plaster_putty",),
    "pune_water_treatment": ("m25_concrete", "reinforced_steel", "structural_steel", "epoxy_coating",),
    "mumbai_rcc_building": ("m30_concrete", "fe500d_rebars", "fly_ash_brick", "cement_mortar", "plaster_putty",),
    "mumbai_highrise_tower": ("structural_steel", "fe500d_rebars", "m40_concrete", "glass_panel", "epoxy_coating",),
    "mumbai_coastal_bridge": ("marine_concrete", "prestressed_concrete", "structural_steel", "stainless_316",),
    "mumbai_metro_viaduct": ("prestressed_concrete", "structural_steel", "m35_concrete", "stainless_304",),
    "mumbai_seawall": ("marine_concrete", "steel_sheet_pile", "basalt_stone", "epoxy_coating",),
    "mumbai_port_structure": ("steel_sheet_pile", "marine_concrete", "structural_steel", "weathering_steel",),
    "nagpur_rcc_building": ("m20_concrete", "reinforced_steel", "red_brick", "cement_mortar", "plaster_putty",),
    "nagpur_metro_viaduct": ("prestressed_concrete", "structural_steel", "m30_concrete",),
    "nagpur_flyover": ("prestressed_concrete", "structural_steel", "m30_concrete", "waterproof_bitumen",),
    "nagpur_it_park_tower": ("structural_steel", "fe500d_rebars", "m30_concrete", "glass_panel",),
    "nagpur_water_treatment": ("m20_concrete", "reinforced_steel", "structural_steel", "epoxy_coating",),
    "nashik_rcc_building": ("m20_concrete", "reinforced_steel", "red_brick", "cement_mortar", "plaster_putty",),
    "nashik_metro_viaduct": ("prestressed_concrete", "structural_steel", "m30_concrete",),
    "nashik_flyover": ("prestressed_concrete", "structural_steel", "m30_concrete", "waterproof_bitumen",),
    "nashik_it_park_tower": ("structural_steel", "fe500d_rebars", "m30_concrete", "glass_panel",),
    "nashik_water_treatment": ("m20_concrete", "reinforced_steel", "structural_steel",),
    "aurangabad_rcc_building": ("m20_concrete", "reinforced_steel", "red_brick", "cement_mortar",),
    "aurangabad_highrise_tower": ("structural_steel", "reinforced_steel", "m30_concrete", "glass_panel",),
    "aurangabad_flyover": ("prestressed_concrete", "structural_steel", "m30_concrete",),
    "aurangabad_it_park": ("structural_steel", "fe500d_rebars", "m30_concrete", "glass_panel", "aluminum_cladding",),
    "aurangabad_water_treatment": ("m20_concrete", "reinforced_steel", "structural_steel",),
    "kolhapur_rcc_building": ("m20_concrete", "reinforced_steel", "red_brick", "cement_mortar",),
    "kolhapur_highrise_tower": ("structural_steel", "reinforced_steel", "m30_concrete", "glass_panel",),
    "kolhapur_bridge": ("prestressed_concrete", "structural_steel", "basalt_stone", "granite",),
    "kolhapur_heritage_structure": ("basalt_stone", "sandstone", "lime_mortar", "timber_teak", "wrought_iron",),
    "kolhapur_water_treatment": ("m20_concrete", "reinforced_steel", "structural_steel",),
    "solapur_rcc_building": ("m20_concrete", "reinforced_steel", "red_brick", "cement_mortar",),
    "solapur_highrise_tower": ("structural_steel", "reinforced_steel", "m25_concrete",),
    "solapur_flyover": ("prestressed_concrete", "structural_steel", "m25_concrete",),
    "solapur_water_treatment": ("m20_concrete", "reinforced_steel", "structural_steel",),
    "solapur_industrial_shed": ("structural_steel", "galvanized_steel", "fly_ash_brick", "cement_mortar",),
    "amravati_rcc_building": ("m20_concrete", "reinforced_steel", "red_brick", "cement_mortar",),
    "amravati_highrise_tower": ("structural_steel", "reinforced_steel", "m25_concrete",),
    "amravati_flyover": ("prestressed_concrete", "structural_steel", "m25_concrete",),
    "amravati_water_treatment": ("m20_concrete", "reinforced_steel", "structural_steel",),
    "amravati_industrial_shed": ("structural_steel", "galvanized_steel", "fly_ash_brick", "cement_mortar",),
    "malkapur_rcc_building": ("m20_concrete", "reinforced_steel", "red_brick", "cement_mortar",),
    "malkapur_highrise_tower": ("structural_steel", "reinforced_steel", "m25_concrete",),
    "malkapur_flyover": ("prestressed_concrete", "structural_steel", "m25_concrete",),
    "malkapur_water_treatment": ("m20_concrete", "reinforced_steel", "structural_steel",),
    "malkapur_industrial_shed": ("structural_steel", "galvanized_steel", "fly_ash_brick", "cement_mortar",),
    "sangvi_rcc_building": ("m20_concrete", "reinforced_steel", "fly_ash_brick", "cement_mortar", "plaster_putty",),
    "sangvi_highrise_tower": ("structural_steel", "fe500d_rebars", "m30_concrete", "glass_panel",),
    "sangvi_flyover": ("prestressed_concrete", "structural_steel", "m30_concrete",),
    "sangvi_water_treatment": ("m20_concrete", "reinforced_steel", "structural_steel",),
    "sangvi_it_park_tower": ("structural_steel", "fe500d_rebars", "m30_concrete", "glass_panel", "aluminum_cladding",),
}