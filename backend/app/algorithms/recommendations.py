
from app.algorithms.reasoning_engine import generate_prevention_recommendation as _gen_recommendation


def _asset_guidance(asset_key: str | None) -> list[str]:
    key = (asset_key or "").strip().lower()

    if key.startswith("pipeline"):
        return [
            "Verify coating condition, cathodic protection output, and wall-thickness readings along high-risk spans.",
            "Prioritize elbows, welds, supports, and low-drain points for close inspection.",
        ]
    if key.startswith("bridge"):
        return [
            "Check connection details, drainage, and coating breakdown at joints and splash-exposed locations.",
            "Inspect gusset plates, bearings, and fatigue-prone members before the next service window.",
        ]
    if key.startswith("marine_vessel") or key.startswith("offshore"):
        return [
            "Inspect the splash zone, seawater-facing surfaces, anodes, and coating holidays.",
            "Schedule close visual inspection of weld seams, penetrations, and repair history.",
        ]
    if key.startswith("storage_tank"):
        return [
            "Check shell courses, nozzle regions, bottom plates, and water-draw points for active corrosion.",
            "Confirm coating integrity and corrosion allowance against the current service interval.",
        ]
    if key == "flyover_elevated_roadway":
        return [
            "Inspect expansion joints, drainage paths, bearings, and splash-prone surfaces for chloride ingress.",
            "Prioritize pier caps, deck undersides, and rebar cover loss after monsoon exposure and traffic vibration.",
        ]
    if key == "metro_viaduct_station_canopy":
        return [
            "Inspect pier heads, bracket welds, canopy fixings, and water-collection zones for corrosion initiation.",
            "Validate protective coating continuity in accessible zones after repeated rain and pollution loading.",
        ]
    if key == "industrial_shed_warehouse":
        return [
            "Check roof trusses, purlins, fasteners, gutter lines, and lower wall cladding for coating breakdown.",
            "Review condensation control, ventilation, and drainage around metal joints and support frames.",
        ]
    if key == "high_rise_residential_it_tower":
        return [
            "Inspect facade anchors, terrace edges, service steelwork, and parking-level splash zones for deterioration.",
            "Review sealants, drainage detail, and chloride-laden runoff paths from the monsoon season.",
        ]
    if key == "rcc_water_tank_utility_tank":
        return [
            "Inspect concrete cover, leakage paths, slab joints, and internal damp zones for reinforcement corrosion.",
            "Validate waterproofing condition and prior repair patches against the current water-retention cycle.",
        ]
    if key == "cooling_tower":
        return [
            "Inspect fill, drift-exposed surfaces, fasteners, and basin areas for chemical attack or scaling.",
            "Review water chemistry control and cleaning frequency before the next operating cycle.",
        ]
    if key == "reinforced_concrete":
        return [
            "Inspect for cracking, spalling, rebar exposure, and chloride ingress at wet or sheltered zones.",
            "Validate cover depth, drainage, and any prior patch repairs against the current condition rating.",
        ]
    if key.startswith("wind_turbine"):
        return [
            "Inspect the tower base, flange joints, internal humidity, and anchor bolts for early deterioration.",
            "Review access logs and maintenance history before scheduling the next shutdown window.",
        ]

    return [
        "Review the predicted hotspots against site inspection notes, maintenance history, and asset geometry.",
        "Schedule a targeted field inspection before the next service interval using the asset-specific profile.",
    ]


def prevention_recommendation(
    risk_level: str,
    asset_key: str | None = None,
    corrosion_rate_mm_per_year: float | None = None,
    composite_risk_score: float | None = None,
    estimated_lifespan_years: float | None = None,
) -> str:
    return _gen_recommendation(
        risk_level=risk_level,
        asset_key=asset_key,
        corrosion_rate_mm_per_year=corrosion_rate_mm_per_year or 0.05,
        composite_risk_score=composite_risk_score or 50.0,
        estimated_lifespan_years=estimated_lifespan_years or 15.0,
    )
def operational_guidance(risk_level: str, asset_key: str | None = None, fallback_applied: bool = False) -> list[str]:
    guidance = _asset_guidance(asset_key)

    if risk_level.lower() in {"critical", "high"}:
        guidance.insert(0, "Escalate to an engineer-of-record review before the next operating decision.")
    elif risk_level.lower() == "moderate" and guidance:
        guidance.insert(0, "Maintain normal service but bring forward the next inspection interval.")

    if fallback_applied:
        guidance.append("Confidence was low, so use the conservative output for planning until recalibration completes.")

    return guidance[:4]
