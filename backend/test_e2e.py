import sys
import traceback
import asyncio
import uuid

sys.stdout.reconfigure(encoding='utf-8')

print('=' * 60)
print('END-TO-END INTEGRATION TEST (Final v4)')
print('=' * 60)

passed = 0
failed = 0

# TEST 1: Core Corrosion Rate
print('')
print('=== Test 1: Core Corrosion Rate ===')
try:
    from app.algorithms.global_corrosion_model import (
        calculate_environmental_severity, compute_corrosion_rates,
        get_asset_profile, get_material_calibration, get_region_pack)
    from app.models.environment import EnvironmentInput
    env = EnvironmentInput(temperature_c=28.0, relative_humidity_pct=78.0, chloride_ppm=120.0, ph=6.8, dissolved_oxygen_mg_l=5.0)
    asset = get_asset_profile('bridge')
    mat_cal = get_material_calibration('M30 Concrete', 'cementitious')
    rp = get_region_pack(env, asset_profile=asset, region_hint='mumbai', uv_index=None, mic_activity=None, soil_resistivity_ohm_cm=None)
    severity, band, factors, _ = calculate_environmental_severity(env, uv_index=6.0, asset_type='bridge', region_hint='mumbai')
    print('  Severity: %.2f, Band: %s' % (severity, band))
    rate, unc = compute_corrosion_rates(material=mat_cal, multipliers=factors, asset_profile=asset, region_pack=rp, compliance_standard=None, criticality='high', input_data=env)
    print('  Rate: %.6f mm/yr, Uncertainty: %.4f' % (rate, unc))
    assert 0.001 < rate < 5.0, 'Rate out of physical range'
    print('  PASS'); passed += 1
except Exception as e:
    print('  FAIL: %s' % e); traceback.print_exc(); failed += 1

# TEST 2: SCC/HIC Screening
print('')
print('=== Test 2: SCC/HIC Screening ===')
try:
    from app.algorithms.scc_hic_screening import (
        screen_stress_corrosion, screen_sour_service_ssc,
        screen_chloride_scc, screen_hydrogen_embrittlement,
        SCC_SUSCEPTIBILITY_DB)
    r1 = screen_stress_corrosion('Carbon Steel A106', 28.0, 120.0, 6.8)
    print('  SCC stress: severity=%s, results=%d' % (r1.severity, len(r1.results)))
    # Look up profile from database
    profile = SCC_SUSCEPTIBILITY_DB.get('carbon_steel')
    if profile:
        r2 = screen_sour_service_ssc(profile, 0.01, 28.0)
        print('  SSC sour: severity=%s, results=%d' % (r2.overall_severity, len(r2.results)))
    else:
        print('  SSC sour: SKIPPED (no profile for carbon_steel)')
    r3 = screen_chloride_scc('Austenitic Stainless 304', 28.0, 120.0, 6.8)
    print('  Cl-SCC: severity=%s, results=%d' % (r3.severity, len(r3.results)))
    r4 = screen_hydrogen_embrittlement('Carbon Steel A106', 0.01, 28.0)
    print('  HE: severity=%s, results=%d' % (r4.severity, len(r4.results)))
    print('  PASS'); passed += 1
except Exception as e:
    print('  FAIL: %s' % e); traceback.print_exc(); failed += 1

# TEST 3: CO2/H2S Corrosion
print('')
print('=== Test 3: CO2/H2S Corrosion ===')
try:
    from app.algorithms.co2_h2s_corrosion import assess_sweet_sour_corrosion
    result = assess_sweet_sour_corrosion(
        temperature_c=28.0,
        co2_partial_pressure_bar=0.5,
        h2s_partial_pressure_bar=0.01,
        ph=6.8,
        velocity_ms=2.5,
        pipe_diameter_mm=200,
    )
    print('  CO2 rate: %.4f mm/yr (method: %s)' % (result.co2_result.corrosion_rate_mm_per_year, result.co2_result.method) if result.co2_result else '  CO2 rate: N/A')
    print('  H2S rate: %.4f mm/yr' % (result.h2s_result.corrosion_rate_mm_per_year) if result.h2s_result else '  H2S rate: N/A')
    print('  Combined rate: %.4f mm/yr' % result.combined_rate_mm_per_year)
    print('  Dominant mechanism: %s' % result.dominant_mechanism)
    print('  Warnings: %d' % len(result.warnings))
    for w in result.warnings:
        print('    - %s' % w)
    assert 0.0 <= result.combined_rate_mm_per_year <= 50.0, 'Rate out of physical range'
    print('  PASS'); passed += 1
except Exception as e:
    print('  FAIL: %s' % e); traceback.print_exc(); failed += 1

# TEST 4: Soil Corrosivity
print('')
print('=== Test 4: Soil Corrosivity ===')
try:
    from app.algorithms.soil_corrosivity import assess_soil_corrosivity, SoilCorrosivityInput
    inp = SoilCorrosivityInput(resistivity_ohm_cm=3000, ph=7.2, moisture_pct=25, chloride_ppm=50, sulfate_ppm=100)
    soil = assess_soil_corrosivity(inp)
    print('  Category: %s' % soil.category)
    print('  Est. rate: %.6f mm/yr' % soil.estimated_corrosion_rate_mm_per_year)
    print('  Dominant factor: %s' % soil.dominant_factor)
    print('  Recommendations: %d' % len(soil.recommendations))
    for r in soil.recommendations[:3]:
        print('    - %s' % r)
    print('  PASS'); passed += 1
except Exception as e:
    print('  FAIL: %s' % e); traceback.print_exc(); failed += 1

# TEST 5: Concrete Chloride Ingress
print('')
print('=== Test 5: Concrete Chloride Ingress ===')
try:
    from app.algorithms.concrete_chloride import assess_chloride_ingress, ChlorideIngressInput, ExposureClass
    inp = ChlorideIngressInput(
        concrete_grade='M30',
        w_c_ratio=0.40,
        cement_type='OPC',
        cover_depth_mm=40,
        exposure_class=ExposureClass.XS2,
        surface_chloride_pct=0.3,
        critical_chloride_pct=0.05,
        temperature_c=28.0,
        relative_humidity_pct=78,
        structure_age_years=10,
        design_life_years=50,
    )
    conc = assess_chloride_ingress(inp)
    print('  Cl@rebar: %.4f%%, T_init: %.1f yr' % (conc.chloride_at_rebar_pct, conc.time_to_initiation_years))
    print('  Passes design life: %s' % conc.passes_design_life)
    assert conc.time_to_initiation_years > 0, 'Initiation time must be positive'
    print('  PASS'); passed += 1
except Exception as e:
    print('  FAIL: %s' % e); traceback.print_exc(); failed += 1

# TEST 6: Cathodic Protection
print('')
print('=== Test 6: Cathodic Protection ===')
try:
    from app.algorithms.cathodic_protection import design_impressed_current_cp, design_sacrificial_anode_cp, CPDesignInput, StructureType
    inp = CPDesignInput(structure_type=StructureType.PIPELINE, steel_surface_area_m2=50.0)
    ic = design_impressed_current_cp(inp)
    print('  IC current required: %.2f A' % ic.total_current_required_a)
    print('  Rectifier voltage: %.2f V' % ic.rectifier_voltage_v)
    sa = design_sacrificial_anode_cp(inp)
    print('  SAC anode mass: %.2f kg' % sa.total_anode_mass_kg)
    print('  SAC anode life: %.1f yr' % sa.anode_life_years)
    assert ic.total_current_required_a > 0, 'Current must be positive'
    assert sa.total_anode_mass_kg > 0, 'Anode mass must be positive'
    print('  PASS'); passed += 1
except Exception as e:
    print('  FAIL: %s' % e); traceback.print_exc(); failed += 1

# TEST 7: Erosion-Corrosion
print('')
print('=== Test 7: Erosion-Corrosion ===')
try:
    from app.algorithms.erosion_corrosion import assess_erosion_corrosion, ErosionCorrosionInput
    inp = ErosionCorrosionInput(
        velocity_ms=2.5, pipe_id_mm=200,
        temperature_c=28.0, ph=6.8, dissolved_oxygen_ppb=5000,
        co2_partial_pressure_bar=0.5)
    ec = assess_erosion_corrosion(inp)
    print('  Flow: %s, Rate: %.6f mm/yr' % (ec.flow_regime, ec.combined_rate_mm_per_year))
    assert 0.0 <= ec.combined_rate_mm_per_year <= 50.0, 'Rate out of physical range'
    print('  PASS'); passed += 1
except Exception as e:
    print('  FAIL: %s' % e); traceback.print_exc(); failed += 1

# TEST 8: Full SimulationService Pipeline
print('')
print('=== Test 8: Full SimulationService Pipeline ===')
try:
    from app.models.simulation import SimulationRequest
    from app.models.material import MaterialRead
    from app.services.simulation_service import SimulationService
    test_id = uuid.uuid4()
    user_id = uuid.uuid4()
    mat = MaterialRead(
        id=test_id,
        name='M30 Concrete',
        alloy_group='cementitious',
        density_kg_m3=2400,
        electrochemical_potential_v=-0.5,
        user_id=user_id,
    )
    req = SimulationRequest(
        material=mat,
        environment={'temperature_c': 28.0, 'relative_humidity_pct': 78.0, 'chloride_ppm': 120.0, 'ph': 6.8, 'dissolved_oxygen_mg_l': 5.0},
        exposed_area_m2=100.0,
        exposure_time_hours=87600,
        asset_type='bridge',
        region='Mumbai',
        coating_type='epoxy',
        coating_age_years=3,
        coating_dft_um=250,
        co2_partial_pressure_bar=0.5,
        h2s_partial_pressure_bar=0.01,
        flow_velocity_ms=2.5,
        pipe_id_mm=200,
        initial_wall_thickness_mm=10.0,
    )
    svc = SimulationService()
    result = asyncio.run(svc.run_simulation(req))
    print('  Risk: %.2f, Band: %s' % (result.overall_risk_score, result.environment_band))
    print('  Rate: %.6f mm/yr, Life: %.1f yr' % (result.estimated_corrosion_rate_mm_yr, result.estimated_remaining_life_years))
    assessments = ['scc_hic_screening','soil_corrosivity','concrete_chloride','cathodic_protection','erosion_corrosion','reliability_assessment','co2_h2s_corrosion','pitting_assessment','crevice_susceptibility','climate_adaptive_degradation']
    for name in assessments:
        val = getattr(result, name, None)
        print('  Has %s: %s' % (name, val is not None))
    print('  PASS'); passed += 1
except Exception as e:
    print('  FAIL: %s' % e); traceback.print_exc(); failed += 1

print('')
print('=' * 60)
print('RESULTS: %d PASSED, %d FAILED out of %d' % (passed, failed, passed + failed))
print('=' * 60)
