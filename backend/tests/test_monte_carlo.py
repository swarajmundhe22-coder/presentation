"""Unit tests for Monte Carlo uncertainty quantification."""
import math
import pytest
from app.services.uncertainty_quantification import run_monte_carlo, compute_pitting_rate, compute_crevice_rate
from app.services.mqtt_sensor_service import compute_corrosion_rate, classify_iso_category
from app.database.material_library import get_material, list_all_materials, MATERIAL_DATABASE


class TestCorrosionRate:
    def test_carbon_steel_c4(self):
        rate = compute_corrosion_rate(28.5, 78.0, 85.0, "carbon_steel")
        assert 0.01 < rate < 0.2

    def test_stainless_low(self):
        rate = compute_corrosion_rate(28.5, 78.0, 85.0, "stainless")
        assert rate < 0.01

    def test_humidity_effect(self):
        low_h = compute_corrosion_rate(28.5, 50.0, 85.0, "carbon_steel")
        high_h = compute_corrosion_rate(28.5, 90.0, 85.0, "carbon_steel")
        assert high_h > low_h

    def test_chloride_effect(self):
        low_cl = compute_corrosion_rate(28.5, 78.0, 10.0, "carbon_steel")
        high_cl = compute_corrosion_rate(28.5, 78.0, 200.0, "carbon_steel")
        assert high_cl > low_cl

    def test_iso_categories(self):
        assert classify_iso_category(0.0005) == "C1"
        assert classify_iso_category(0.010) == "C2"
        assert classify_iso_category(0.030) == "C3"
        assert classify_iso_category(0.060) == "C4"
        assert classify_iso_category(0.150) == "C5"
        assert classify_iso_category(0.300) == "CX"


class TestMonteCarlo:
    def test_reproducibility(self):
        r1 = run_monte_carlo(28.5, 78.0, 85.0, "carbon_steel", random_seed=42, n_sensitivity=10)
        r2 = run_monte_carlo(28.5, 78.0, 85.0, "carbon_steel", random_seed=42, n_sensitivity=10)
        assert abs(r1.mean_rate_mm_yr - r2.mean_rate_mm_yr) < 1e-8

    def test_positive_rates(self):
        r = run_monte_carlo(28.5, 78.0, 85.0, "carbon_steel", n_simulations=100, n_sensitivity=10, random_seed=42)
        assert r.nominal_rate_mm_yr > 0
        assert r.mean_rate_mm_yr > 0
        assert r.std_dev_rate_mm_yr >= 0

    def test_pitting_rate(self):
        result = compute_pitting_rate(0.0625, 85.0, 28.5, "carbon_steel")
        assert result["pitting_rate_mm_yr"] > 0.0625
        assert result["pitting_factor"] > 1.0

    def test_crevice_rate(self):
        result = compute_crevice_rate(0.0625, 28.5, 85.0, "carbon_steel")
        assert result["crevice_rate_mm_yr"] > 0.0625
        assert result["crevice_ratio"] > 1.0

    def test_different_materials(self):
        r_carbon = run_monte_carlo(28.5, 78.0, 85.0, "carbon_steel", n_simulations=50, n_sensitivity=10, random_seed=42)
        r_stainless = run_monte_carlo(28.5, 78.0, 85.0, "stainless", n_simulations=50, n_sensitivity=10, random_seed=42)
        assert r_carbon.mean_rate_mm_yr > r_stainless.mean_rate_mm_yr


class TestMaterialLibrary:
    def test_material_count(self):
        assert len(MATERIAL_DATABASE) >= 80

    def test_get_material(self):
        mat = get_material("Stainless Steel 316")
        assert mat is not None
        assert mat.alloy_family == "stainless"

    def test_fuzzy_search(self):
        mat = get_material("316L")
        assert mat is not None

    def test_not_found(self):
        mat = get_material("Unobtainium")
        assert mat is None

    def test_arrhenius(self):
        for name, mat in MATERIAL_DATABASE.items():
            if mat.material_type == "metal":
                assert mat.arrhenius_A > 0
                assert mat.arrhenius_Ea_kj_mol > 0

    def test_list_all(self):
        all_mats = list_all_materials()
        assert len(all_mats) >= 80
