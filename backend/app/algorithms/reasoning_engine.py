"""
Deterministic reasoning engine for corrosion severity and prevention recommendations.

Replaces external AI (CopilotService) calls with context-aware rule-based
explanations that use the actual computed simulation values  --  no API key
or network dependency required.

Every function returns informative, multi-sentence narrative text that
explains *why* the model produced its result, grounded in the real
numerical outputs of the corrosion algorithms.
"""

from __future__ import annotations

from app.models.environment import EnvironmentInput
from app.algorithms.construction_materials import MATERIAL_CATALOG, STRUCTURE_MATERIALS


def _describe_dominant_multiplier(
    multipliers: dict[str, float],
    input_data: EnvironmentInput,
) -> str:
    """Return a sentence about the single most influential multiplier."""
    ranked = sorted(multipliers.items(), key=lambda kv: kv[1], reverse=True)
    top_name, top_val = ranked[0]
    second_name, second_val = ranked[1]

    descriptions: dict[str, str] = {
        "temperature": "Elevated temperature accelerates electrochemical reaction kinetics (Arrhenius-type Q10 scaling), increasing the baseline corrosion rate.",
        "humidity": "High relative humidity sustains a continuous electrolyte film on the metal surface, a prerequisite for atmospheric corrosion under ISO 9223.",
        "chloride": "Chloride ions (Cl-) break down passive oxide films and promote pitting; elevated chloride deposition is the dominant driver of coastal and marine corrosivity.",
        "ph": "pH deviation from neutral (pH 7) alters cathodic and anodic half-cell reactions  --  acidic conditions accelerate hydrogen evolution, alkaline conditions can promote passivity breakdown.",
        "oxygen": "Dissolved oxygen is the primary cathodic reactant in neutral aqueous corrosion; higher DO concentrations increase the limiting current density for oxygen reduction.",
        "uv": "Ultraviolet radiation degrades organic coatings and increases surface oxide photo-activity, which can accelerate localized attack on exposed metals.",
        "mic": "Microbially influenced corrosion (MIC) from sulfate-reducing bacteria creates localized aggressive microenvironments, often under deposits or biofilms.",
        "soil": "Low soil resistivity facilitates ionic current flow between anodic and cathodic sites, directly accelerating galvanic and stray-current corrosion on buried assets.",
    }

    top_desc = descriptions.get(top_name, f"The {top_name} factor (x{top_val:.2f}) is the dominant environmental multiplier.")
    second_extra = (
        f" The {second_name} multiplier (x{second_val:.2f}) further compounds the aggressive profile."
        if second_val >= 1.15
        else ""
    )

    if top_val >= 2.0:
        severity = "strongly amplified by"
    elif top_val >= 1.4:
        severity = "notably elevated by"
    else:
        severity = "moderately influenced by"

    return f"The environmental severity is {severity} {top_name} (multiplier x{top_val:.2f}). {top_desc}{second_extra}"


def _severity_band_label(score: float) -> str:
    if score >= 80:
        return "critical  --  immediate concern"
    if score >= 60:
        return "high  --  requires active monitoring"
    if score >= 35:
        return "moderate  --  warrants scheduled inspection"
    return "low  --  routine observation sufficient"


def _chloride_severity(ppm: float) -> str:
    if ppm >= 20000:
        return f"extremely high chloride deposition ({ppm:,.0f} ppm) consistent with aggressive marine or de-icing salt exposure (ISO 9223 C5-X or CX category)"
    if ppm >= 10000:
        return f"very high chloride concentration ({ppm:,.0f} ppm), typical of coastal industrial zones with strong electrolyte film persistence"
    if ppm >= 2000:
        return f"elevated chloride loading ({ppm:,.0f} ppm) consistent with moderate marine influence or industrial atmospheric emissions (ISO 9223 C4-C5)"
    if ppm >= 300:
        return f"moderate chloride deposition ({ppm:,.0f} ppm), indicative of inland urban or light industrial environments with intermittent marine incursion"
    return f"low chloride background ({ppm:,.0f} ppm), typical of rural or inland environments with minimal airborne salinity"


def _humidity_severity(rh: float) -> str:
    if rh >= 85:
        return f"very high humidity ({rh:.0f}% RH) sustains near-continuous electrolyte coverage, greatly exceeding the critical 60% RH threshold for atmospheric corrosion initiation"
    if rh >= 70:
        return f"elevated humidity ({rh:.0f}% RH) supports frequent electrolyte film formation, particularly during diurnal condensation cycles"
    if rh >= 50:
        return f"moderate humidity ({rh:.0f}% RH) enables periodic electrolyte film formation when combined with hygroscopic salt deposition"
    return f"low humidity ({rh:.0f}% RH) limits electrolyte availability, reducing the time of wetness and atmospheric corrosion rates"


def _temperature_severity(temp: float) -> str:
    if temp >= 35:
        return f"high temperature ({temp:.1f} degC) exponentially accelerates reaction kinetics and raises the diffusion-limited current density for oxygen reduction"
    if temp >= 25:
        return f"elevated temperature ({temp:.1f} degC) increases the corrosion rate via Arrhenius-type thermal activation (Q10 ~2)"
    return f"moderate temperature ({temp:.1f} degC) maintains corrosion within standard activation regimes"


def generate_severity_rationale(
    severity_score: float,
    multipliers: dict[str, float],
    region_label: str,
    region_key: str,
    asset_key: str,
    input_data: EnvironmentInput,
) -> str:
    """
    Produce a deterministic, multi-sentence rationale explaining the
    environmental severity score using the actual computed values.
    """
    band_label = _severity_band_label(severity_score)

    dominant = _describe_dominant_multiplier(multipliers, input_data)
    chloride = _chloride_severity(input_data.chloride_ppm)
    humidity = _humidity_severity(input_data.relative_humidity_pct)
    temperature = _temperature_severity(input_data.temperature_c)

    asset_display = asset_key.replace("_", " ").title()

    paragraphs = [
        f"Severity assessment: {severity_score:.1f}/100  --  {band_label}.",
        dominant,
        f"Key drivers: {chloride}.",
        f" {humidity}.",
        f" {temperature}.",
        f"Regional calibration pack '{region_label}' ({region_key}) applied with severity multiplier accounting for local climatological and soil conditions.",
        f"Asset class: {asset_display} (general corrosion and localized attack mechanisms considered in the composite severity model).",
    ]

    material_keys = STRUCTURE_MATERIALS.get(asset_key, ())
    if material_keys:
        material_names = []
        for mk in material_keys:
            if mk in MATERIAL_CATALOG:
                m = MATERIAL_CATALOG[mk]
                material_names.append(f"{m.description} (strength: {m.compressive_strength_mpa_min}-{m.compressive_strength_mpa_max} MPa)")
        if material_names:
            paragraphs.append("Construction materials: " + "; ".join(material_names))

    if input_data.ph < 6.0:
        paragraphs.append(f"Acidic pH ({input_data.ph:.1f}) amplifies the hydrogen cathodic reaction, increasing both general corrosion and hydrogen embrittlement risk.")
    elif input_data.ph > 8.5:
        paragraphs.append(f"Alkaline pH ({input_data.ph:.1f}) may stabilize passive films on some alloys but also increases the risk of caustic cracking in susceptible micro-structures.")

    if "sangvi" in region_key.lower():
        paragraphs.append(
            "Sangvi-specific factors: located in western Pune suburb at 580m elevation in the Western Ghats "
            "foothills, Sangvi experiences a moderate climate (24.5C annual mean) with higher humidity (67% "
            "annual mean RH) than central Pune due to Ghat proximity. The laterite and black cotton soils "
            "(5,000 ohm-cm resistivity) create moderate underground corrosion conditions with seasonal "
            "wet-dry cycling. Moderate UV index (7.5) and lower industrial activity limit atmospheric "
            "corrosion compared to central Pune. Chloride deposition at 12 mg/m2/day is moderate for "
            "inland Maharashtra. The 900mm annual rainfall supports periodic electrolyte film formation."
        )
        paragraphs.append("")
        paragraphs.append("The Pune metropolitan region's urban growth has increased PM10 (85 ug/m3) levels, "
            "contributing to deposit-assisted corrosion in sheltered areas."
        )
        return " ".join(paragraphs)

    if "pune" in region_key.lower() or "deccan" in region_label.lower():
        paragraphs.append(
            "Pune-specific factors: the Deccan Plateau inland climate features pronounced wet-dry cycling "
            "(4 months monsoon at 78% RH vs. dry summer at 38% RH), which accelerates fatigue crack growth "
            "in welded structures and promotes coating blistering. Black cotton soil (expansive clay) around "
            "4500 ohm-cm increases corrosion risk for buried foundations and utilities. High UV index (7.5) "
            "degrades exposed coatings on facades and bridge components. Industrial PM10 (98 ug/m3) and "
            "SO2 (14.5 ug/m3) from vehicular and industrial emissions contribute to atmospheric aggressiveness."
        )
        return " ".join(paragraphs)

    if "mumbai" in region_key.lower() or "arabian" in region_label.lower():
        paragraphs.append(
            "Mumbai-specific factors: the Arabian Sea coastal location exposes structures to aggressive saline "
            "conditions with chloride deposition rates of 250 mg/m2/day, approximately 17 times higher than inland "
            "Pune. The tropical maritime climate (27.5C annual mean, 72% RH) sustains long time-of-wetness "
            "(5,500 hours/year) and heavy monsoon rainfall (2,200 mm/year). Low soil resistivity (50 ohm-cm) "
            "accelerates underground corrosion. Structures within 1-2 km of the coastline face ISO 9223 C4-C5 "
            "corrosivity levels, requiring enhanced protective measures, thicker concrete cover, or corrosion-resistant "
            "materials."
        )
        return " ".join(paragraphs)


    if "nagpur" in region_key.lower() or "vidarbha" in region_label.lower():
        paragraphs.append(
            "Nagpur-specific factors: the Vidarbha region experiences extreme seasonal temperature variation "
            "(summer peaks exceeding 42C, winter lows near 10C), which accelerates thermal fatigue in exposed "
            "structures. The semi-arid climate (55% annual mean RH, 2,200 hours/year time-of-wetness) reduces "
            "electrolyte film persistence compared to coastal regions, but high UV index (8.0) degrades exposed "
            "coatings and polymers. Black cotton soil (expansive clay, ~5,000 ohm-cm) around Nagpur causes "
            "differential settlement and stress on buried foundations. Low chloride deposition (8 mg/m2/day) "
            "limits pitting risk but industrial PM10 (90 ug/m3) contributes to deposit-assisted corrosion."
        )
        return " ".join(paragraphs)

    
    if "malkapur" in region_key.lower():
        paragraphs.append(
            "Malkapur-specific factors: located in Buldhana district of northern Vidarbha at 290m elevation, "
            "Malkapur experiences a hot semi-arid climate (27.2C annual mean, 43C+ summer peaks) similar "
            "to Amravati but with slightly lower humidity (48% annual mean RH) and reduced rainfall "
            "(780mm/year). The Vidarbha black cotton soils (Deccan trap basalt, approximately 3,500 ohm-cm "
            "resistivity) create significant risks for buried infrastructure through expansive wet-dry cycling. "
            "High UV index (7.5) accelerates coating degradation, while the semi-arid conditions limit "
            "general atmospheric corrosion rates compared to humid coastal regions."
        )
        paragraphs.append("")
        paragraphs.append("The extreme thermal cycling (12C winter lows to 43C+ summer highs) creates fatigue "
            "loading in restrained structures. Low chloride deposition (6.5 mg/m2/day) limits pitting risk."
        )
        return " ".join(paragraphs)

    if "amravati" in region_key.lower():
        paragraphs.append(
            "Amravati-specific factors: located in northern Vidarbha at 350m elevation, Amravati "
            "experiences one of the hottest semi-arid climates in Maharashtra (27.5C annual mean, "
            "43C+ summer peaks). The relatively low humidity (50% annual mean RH) and limited "
            "rainfall (850mm/year) create moderate atmospheric corrosion conditions, though less "
            "severe than coastal regions. Black cotton soils (Deccan trap basalt, approximately "
            "3,500 ohm-cm resistivity) with high expansive clay content pose significant risks "
            "for buried infrastructure through differential settlement and seasonal wet-dry cycling. "
            "High UV index (7.5) accelerates surface coating degradation on exposed structures."
        )
        paragraphs.append("")
        paragraphs.append("The Vidarbha region's extreme thermal cycling (10C winter lows to 45C+ summer highs) "
            "drives fatigue loading in restrained structures and coating systems."
        )
        return " ".join(paragraphs)

    if "solapur" in region_key.lower():
        paragraphs.append(
            "Solapur-specific factors: located in the rain-shadow region of the Western Ghats, Solapur "
            "is one of the driest cities in Maharashtra (42% annual mean RH, ~550mm rainfall/year, "
            "~1,800 hours/year time-of-wetness). The extremely low humidity and sparse rainfall create "
            "the least corrosive atmospheric conditions among major Maharashtra cities, with minimal "
            "electrolyte film persistence on exposed surfaces. However, extreme summer heat (42C+) "
            "drives thermal expansion and contraction cycles in structures. High UV index (8.0) with "
            "clear skies accelerates coating and polymer degradation. Black cotton soil (4,000 ohm-cm) "
            "and elevated PM10 (95 ug/m3) from dust and industrial activity are the primary corrosion "
            "concerns. Low chloride deposition (10 mg/m2/day) limits pitting corrosion risk."
        )
        return " ".join(paragraphs)
    if "aurangabad" in region_key.lower() or "marathwada" in region_label.lower():
        paragraphs.append(
            "Aurangabad-specific factors: the Marathwada region's semi-arid climate (50% annual mean RH, "
            "~2,800 hours/year time-of-wetness) limits electrolyte film persistence, reducing general corrosion "
            "rates compared to coastal or monsoon-dominated regions. However, Deccan Trap basalt with expansive "
            "black cotton soil cover (approximately 3,000 ohm-cm resistivity) creates aggressive underground "
            "environments through seasonal wet-dry cycling and differential settlement. High UV index (7.5) and "
            "clear skies accelerate coating degradation, while PM10 levels (85 ug/m3) contribute to deposit-"
            "assisted corrosion on exposed steelwork. Hot summers (40C+) drive thermal expansion in structures."
        )
        return " ".join(paragraphs)

    if "kolhapur" in region_key.lower():
        paragraphs.append(
            "Kolhapur-specific factors: located at the foothills of the Western Ghats at 570m elevation, "
            "Kolhapur experiences a moderate tropical climate (26C annual mean) with exceptionally high "
            "monsoon rainfall (1,200mm/year), the highest among Maharashtra cities in this system. The "
            "sustained high humidity (68% annual mean, peaking at 82% during monsoon) and extended "
            "time-of-wetness (3,800 hours/year) create persistent electrolyte films on exposed surfaces. "
            "Lateritic soils derived from the Western Ghats basalt (approximately 2,500 ohm-cm resistivity) "
            "are more conductive than the Deccan Trap black cotton soils of northern Maharashtra, increasing "
            "underground corrosion risk. Moderate UV index (6.5) and lower PM10 (70 ug/m3) characterize the "
            "relatively clean regional atmosphere. High rainfall drives leaching and coating degradation."
        )
        return " ".join(paragraphs)

    if "nashik" in region_key.lower():
        paragraphs.append(
            "Nashik-specific factors: located on the Deccan Plateau at 600m elevation, Nashik experiences a "
            "moderate climate (25C annual mean) with cooler nights and distinct wet-dry monsoon cycling. "
            "The lower annual temperature compared to other Maharashtra cities reduces the Arrhenius-driven "
            "corrosion acceleration. However, the Godavari river valley and surrounding agricultural activity "
            "create localized humidity pockets. Moderate UV index (7.0) and moderate soil resistivity "
            "(4,000 ohm-cm, mixed black cotton and basaltic soils) result in a balanced corrosivity profile "
            "with urban PM10 (80 ug/m3) from industrialization being the primary atmospheric concern."
        )
        return " ".join(paragraphs)

    if "mangalore" in region_key.lower() or "mangaluru" in region_key.lower():
        paragraphs.append(
            "Mangalore-specific factors: the Arabian Sea coastal location at Karnataka's southern coast "
            "generates extreme atmospheric corrosivity with chloride deposition rates of 150 mg/m2/day. "
            "The New Mangalore Port and nearby chemical industries amplify the saline-industrial mixed "
            "environment. The region experiences extreme monsoon rainfall exceeding 4,000 mm annually, "
            "the highest among major Indian ports, creating year-round elevated humidity (82% annual mean RH) "
            "that sustains near-continuous electrolyte film on exposed metal surfaces. Lateritic soils with "
            "moderate conductivity (~1,500 ohm-cm) increase underground corrosion risk for buried utilities. "
            "Structures within 3km of the coastline require ISO 9223 C5-CX protective measures including "
            "epoxy-coated rebar, increased concrete cover (60-75mm), and duplex stainless steel for critical "
            "components. High-rainfall leaching accelerates coating degradation on exposed steelwork."
        )
        return " ".join(paragraphs)

    if "ratnagiri" in region_key.lower():
        paragraphs.append(
            "Ratnagiri-specific factors: the Konkan coastal town experiences extreme monsoon conditions "
            "(78% annual mean RH, >3,500 mm/year rainfall) along the Arabian Sea coast, creating an "
            "extended time-of-wetness exceeding 5,000 hours/year. Chloride deposition at 140 mg/m2/day "
            "from saline sea winds drives aggressive pitting corrosion in exposed steel members. The "
            "Konkan region's lateritic and coastal alluvial soils (approximately 1,800 ohm-cm resistivity) "
            "are highly conductive, significantly elevating underground corrosion rates for buried "
            "pipelines and foundations. The agricultural infrastructure (mango and cashew plantations) "
            "relies on extensive water distribution systems where corrosion management is critical. "
            "Moderate UV index (6.5) due to heavy cloud cover during monsoon provides some respite for "
            "exposed coatings."
        )
        return " ".join(paragraphs)

    if "chandrapur" in region_key.lower():
        paragraphs.append(
            "Chandrapur-specific factors: the coal mining capital of Maharashtra presents a unique "
            "corrosion environment combining elevated SOx/NOx emissions from thermal power plants and "
            "opencast mines with moderate regional humidity (56% annual mean RH). The Erai river valley "
            "creates localized moisture pockets, while mining operations generate significant PM10 and "
            "suspended particulate matter that deposits on exposed surfaces, creating deposit-assisted "
            "corrosion cells. The combined effect of acidic emissions (SO2 at 22 mg/m2/day) and moderate "
            "humidity creates aggressive conditions for uncoated steel comparable to C3-C4 industrial "
            "environments. Black cotton and mining-affected soils (approximately 3,200 ohm-cm) require "
            "enhanced corrosion protection for buried infrastructure. High UV index (7.0) in non-monsoon "
            "months accelerates coating degradation."
        )
        return " ".join(paragraphs)

    if "jamshedpur" in region_key.lower():
        paragraphs.append(
            "Jamshedpur-specific factors: India's first planned industrial city houses Tata Steel's "
            "integrated steel plant, generating significant SOx, NOx, and particulate emissions that "
            "drive elevated atmospheric corrosivity (C3 with C4 hotspots near the steel plant). "
            "The Subarnarekha River valley maintains moderate humidity (60% annual mean RH) that "
            "supports electrolyte film formation during monsoon months. The steel city's industrial "
            "heritage means extensive legacy infrastructure requires ongoing corrosion management. "
            "Moderate UV index (7.0) and moderate soil resistivity (3,000 ohm-cm) combine with the "
            "industrial emission loading to create an environment where ISO 12944 C4-class protective "
            "coating systems are recommended for all exposed structural steel within 2km of the "
            "steel plant and coke oven areas."
        )
        return " ".join(paragraphs)

    if "ranchi" in region_key.lower() or "chota nagpur" in region_label.lower():
        paragraphs.append(
            "Ranchi-specific factors: situated on the Chota Nagpur Plateau at 650m elevation, Ranchi "
            "experiences a notably cooler climate (24C annual mean, 4-6C cooler than surrounding plains) "
            "that reduces Arrhenius-driven corrosion acceleration compared to nearby Jamshedpur and "
            "Dhanbad. The moderate humidity (58% annual mean RH) and lower temperatures limit "
            "electrolyte film persistence, resulting in ISO 9223 C2 corrosivity classification. "
            "The plateau's well-drained lateritic and red soils (4,000-5,000 ohm-cm) provide moderate "
            "protection for buried infrastructure. Numerous waterfalls (Hundru, Jonha, Dassam) create "
            "localized high-humidity microclimates in the surrounding ghat areas. Low chloride "
            "deposition (4 mg/m2/day) eliminates pitting risk for atmospheric structures."
        )
        return " ".join(paragraphs)

    if "siliguri" in region_key.lower():
        paragraphs.append(
            "Siliguri-specific factors: located at the Himalayan foothills (120m elevation) as the "
            "gateway to Northeast India, Siliguri experiences extremely high rainfall (>3,000 mm/year) "
            "and sustained high humidity (72% annual mean RH) during the monsoon season. The unique "
            "microclimate at the base of the Himalayas creates condensation patterns distinct from "
            "nearby plain areas, with morning fog and dew extending time-of-wetness beyond standard "
            "ISO 9223 estimates. The tea garden region's acidic soils (pH 5.5-6.0) from tea cultivation "
            "increase corrosion aggressiveness for buried agricultural infrastructure. Alluvial soils "
            "(approximately 2,500 ohm-cm resistivity) provide moderate-to-high conductivity. The "
            "Mahananda River corridor and numerous streams create localized high-humidity zones. "
            "Chloride deposition remains low (12 mg/m2/day) as the city is ~150km from the Bay of Bengal."
        )
        return " ".join(paragraphs)

    if "puri" in region_key.lower():
        paragraphs.append(
            "Puri-specific factors: the coastal temple city on the Bay of Bengal experiences direct "
            "sea spray exposure with high chloride deposition (120 mg/m2/day) and sustained humidity "
            "(78% annual mean RH). The tropical cyclone risk (annual cyclone season May-November) "
            "creates episodic extreme wind-driven salt spray events that deposit chlorides far inland. "
            "The world-famous Jagannath Temple, constructed of laterite and sandstone, shows centuries "
            "of weathering from saline coastal air — the 12th-century structure's corrosion patterns "
            "provide a unique long-term dataset on coastal stone deterioration. Coastal sandy soils "
            "(~1,500 ohm-cm) are highly conductive, requiring cathodic protection for buried steel. "
            "The Puri-Konark coastal belt requires ISO 9223 C5 protective measures for all "
            "infrastructure within 5km of the coastline."
        )
        return " ".join(paragraphs)

    if "vadodara" in region_key.lower():
        paragraphs.append(
            "Vadodara-specific factors: the industrial hub of Gujarat hosts major petrochemical and "
            "pharmaceutical complexes within GIDC (Gujarat Industrial Development Corporation) estates. "
            "Significant SOx and NOx emissions from chemical processing, combined with hot summers "
            "(32C annual mean, 42C+ summer peaks) and moderate humidity (56% annual mean RH), create "
            "a moderately aggressive C3 environment with C4 hotspots near industrial zones. The "
            "Vishwamitri River and surrounding water bodies provide localized moisture. High UV index "
            "(7.5) with clear skies for most of the year accelerates coating degradation on exposed "
            "industrial structures and pipelines. Moderate soil resistivity (3,000 ohm-cm) from "
            "alluvial-cum-black soils requires standard CP system design for buried pipelines. "
            "GPCB monitoring indicates PM10 levels of 90 ug/m3 in industrial zones."
        )
        return " ".join(paragraphs)

    if "bengaluru" in region_key.lower() or "bangalore" in region_key.lower():
        paragraphs.append(
            "Bengaluru-specific factors: the Silicon Valley of India sits on the Deccan Plateau at 920m "
            "elevation, providing a moderate year-round climate (24C annual mean) that inherently "
            "limits atmospheric corrosion. The moderate humidity (58% annual mean RH) and low chloride "
            "deposition (6 mg/m2/day) result in ISO 9223 C2 classification — among the lowest in major "
            "Indian cities. The granite-based geology provides excellent soil resistivity (5,000+ "
            "ohm-cm), reducing underground corrosion risk. High UV index (7.5) at elevation is the "
            "primary environmental concern, accelerating degradation of exterior coatings and polymers. "
            "The unique 'tank' system (historic rainwater-fed lakes across the city) creates localized "
            "high-humidity microclimates around water bodies. Rapid urbanization with extensive "
            "glass-facade IT buildings reduces overall metal exposure but requires attention to "
            "fixing and anchorage corrosion."
        )
        return " ".join(paragraphs)

    if "mysore" in region_key.lower() or "mysuru" in region_key.lower():
        paragraphs.append(
            "Mysore-specific factors: the cultural capital of Karnataka at 770m elevation enjoys a "
            "pleasant year-round climate (24C annual mean) with moderate humidity (56% annual mean RH). "
            "The city's extensive gardens and tree cover (including the Brindavan Gardens and "
            "Chamaraja Reservoir) moderate local microclimate conditions. Low chloride deposition "
            "(5 mg/m2/day) eliminates pitting corrosion risk. The granite and gneiss bedrock geology "
            "provides high soil resistivity, reducing underground corrosion. The historic Mysore Palace "
            "and surrounding heritage structures benefit from the low corrosivity environment. "
            "Moderate UV index (7.0) and cleaner air than Bengaluru (PM10 ~60 ug/m3) make Mysore "
            "one of the least corrosive urban environments in South India. The Chamundi Hill area's "
            "slightly elevated humidity from forest cover may increase local corrosivity."
        )
        return " ".join(paragraphs)

    if "vijayawada" in region_key.lower():
        paragraphs.append(
            "Vijayawada-specific factors: the commercial hub of Andhra Pradesh on the Krishna River "
            "banks experiences a hot climate (31C annual mean) with sustained high humidity (68% "
            "annual mean RH) — notably higher than inland Deccan Plateau cities. Located 80km from "
            "the Bay of Bengal coast, moderate marine influence raises chloride deposition to "
            "25 mg/m2/day, contributing to C3 classification with seasonal C4 spikes during monsoon. "
            "The riverine alluvial delta soils (approximately 2,000 ohm-cm) with high water table "
            "create aggressive conditions for buried and semi-buried foundation elements. The "
            "Prakasam Barrage and surrounding canal system create localized humidity pockets. "
            "High UV index (7.0) combined with heat accelerates both coating degradation and "
            "thermal expansion cycling in exposed steelwork. Rapid infrastructure growth in the "
            "Amaravati capital region requires corrosion-management-ready design."
        )
        return " ".join(paragraphs)

    # Default fallback — always return a string
    return " ".join(paragraphs)

def generate_prevention_recommendation(
    risk_level: str,
    asset_key: str | None,
    corrosion_rate_mm_per_year: float,
    composite_risk_score: float,
    estimated_lifespan_years: float,
) -> str:
    """
    Produce an actionable, context-rich prevention recommendation using
    computed risk metrics and asset type.
    """
    asset_display = (asset_key or "industrial structure").replace("_", " ").title()
    rate_mm = corrosion_rate_mm_per_year
    lifespan = estimated_lifespan_years
    risk = composite_risk_score

    if risk_level.lower() == "critical":
        severity = "IMMEDIATE ACTION REQUIRED"
        urgency = "within the next 7 days"
        action = (
            f"Initiate an emergency engineering review of the {asset_display}. "
            f"The computed corrosion rate of {rate_mm:.4f} mm/year and composite risk score of {risk:.1f}/100 indicate "
            f"a high probability of functional failure before the next scheduled inspection cycle."
        )
        if lifespan < 2:
            action += f" With only {lifespan:.1f} years of estimated remaining life, immediate wall-thickness verification and load-rerating are necessary."
    elif risk_level.lower() == "high":
        severity = "ELEVATED RISK - SCHEDULE INTERVENTION"
        urgency = "within the next 30 days"
        action = (
            f"Advance the inspection cadence for the {asset_display}. "
            f"A corrosion rate of {rate_mm:.4f} mm/year (risk score {risk:.1f}/100) exceeds the nominal design corrosion allowance for standard service intervals."
        )
        if lifespan < 5:
            action += f" With only {lifespan:.1f} years of remaining life, targeted thickness measurements at high-risk locations (elbows, supports, welds) should be prioritised."
    elif risk_level.lower() == "moderate":
        severity = "MODERATE RISK - NEAR-TERM MAINTENANCE"
        urgency = "within the next quarter"
        action = (
            f"Schedule preventive maintenance for the {asset_display} in the upcoming service window. "
            f"The corrosion rate ({rate_mm:.4f} mm/year, risk {risk:.1f}/100) is within the design envelope but warrants attention at known susceptible locations."
        )
        if lifespan < 10:
            action += f" The estimated remaining life of {lifespan:.1f} years supports bringing forward the next detailed inspection."
    else:
        severity = "LOW RISK - ROUTINE MONITORING"
        urgency = "during the next annual cycle"
        action = (
            f"Continue standard condition monitoring for the {asset_display}. "
            f"The low corrosion rate ({rate_mm:.4f} mm/year) and composite risk score ({risk:.1f}/100) indicate no immediate intervention is required."
        )

    return f"[{severity}] {action} Please action {urgency}."

