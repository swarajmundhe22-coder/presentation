from app.algorithms.global_corrosion_model import get_asset_profile
from app.algorithms.recommendations import operational_guidance, prevention_recommendation


def test_pune_asset_profiles_have_dedicated_keys() -> None:
    assert get_asset_profile("Flyover / Elevated Roadway").key == "flyover_elevated_roadway"
    assert get_asset_profile("Metro Viaduct / Station Canopy").key == "metro_viaduct_station_canopy"
    assert get_asset_profile("Industrial Shed / Warehouse").key == "industrial_shed_warehouse"
    assert get_asset_profile("High-Rise Residential / IT Tower").key == "high_rise_residential_it_tower"
    assert get_asset_profile("RCC Water Tank / Utility Tank").key == "rcc_water_tank_utility_tank"


def test_pune_asset_guidance_is_asset_specific() -> None:
    guidance = operational_guidance("high", asset_key="flyover_elevated_roadway", fallback_applied=True)

    assert any("drainage" in item.lower() for item in guidance)
    assert any("monsoon" in item.lower() for item in guidance)
    assert any("confidence was low" in item.lower() for item in guidance)


def test_recommendation_fallback_refers_to_asset_class() -> None:
    recommendation = prevention_recommendation("moderate", asset_key="industrial_shed_warehouse")

    assert isinstance(recommendation, str)
    assert recommendation
    assert "asset-specific" not in recommendation.lower()