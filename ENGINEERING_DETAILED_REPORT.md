# PREDICTIVE CORROSION MODELING — COMPREHENSIVE ENGINEERING REPORT
## Patent-Ready Technical Documentation | Production Specification v3.2

---

**Document Classification:** CONFIDENTIAL — Patent Pending  
**Report Version:** 3.2.0  
**Engine:** GIFIP ENGINE V3.2 (Global Infrastructure Failure Intelligence Platform)  
**Date:** 23 July 2026  
**Author:** Predictive Corrosion Modeling Engineering Team  

---

## TABLE OF CONTENTS

1. Executive Summary
2. System Architecture Overview
3. Corrosion Science & Methodology
4. Algorithm Library — Complete Reference
5. Material Database — 205 Engineering Alloys
6. Regional Calibration & Environmental Intelligence
7. Monte Carlo Uncertainty Quantification
8. Pitting & Crevice Corrosion Models
9. API 579 / ASME B31G Fitness-For-Service
10. Galvanic Corrosion Assessment
11. Cathodic Protection Design
12. Coating Life Prediction
13. SCC/HIC Screening
14. Electrochemistry Engine
15. Concrete Chloride Ingress
16. CO2/H2S Corrosion (Sweet/Sour)
17. Erosion-Corrosion Synergy
18. Soil Corrosivity Assessment
19. Reliability & Risk Classification
20. Fatigue Engine
21. Frontend Architecture & UI/UX
22. Backend API Reference
23. PDF Report Generation System
24. Security Architecture
25. Deployment & Infrastructure
26. Testing & Quality Assurance
27. Performance Metrics & Benchmarks
28. Compliance & Standards Reference
29. Patent Claims Summary
30. Appendices

---

## 1. EXECUTIVE SUMMARY

The **Predictive Corrosion Modeling (PCM)** platform is a full-stack, patent-pending deterministic engineering system that predicts infrastructure corrosion risk, remaining useful life (RUL), and maintenance recommendations using ISO-standardized methodology combined with advanced physics models.

### Key Capabilities

| Metric | Value |
|--------|-------|
| Materials in Database | **205 engineering alloys** across 22 families |
| Algorithm Modules | **43 specialized modules** |
| API Endpoints | **24+ route files**, 100+ endpoints |
| Frontend Pages | **30+ pages**, 50+ interactive components |
| Regional Calibrations | **20+ Indian microclimate regions** |
| Industry Standards | ISO 9223, ISO 9224, ISO 12944, API 579, ASME B31G, DNV-RP-F101 |
| Security Features | JWT, RBAC, rate limiting, CSP, CORS, audit logging |
| Report Output | Patent-ready 8-page PDF with watermark, document hash, provenance |

### What It Calculates

The system produces deterministic, reproducible predictions for:

1. **Corrosion penetration rate** (mm/year) — uniform, pitting, crevice, galvanic
2. **ISO 9223 corrosivity classification** (C1–CX) from environmental dose
3. **Remaining Useful Life** (RUL) in years
4. **Composite risk score** (0–100) with severity classification
5. **Monte Carlo confidence intervals** (50%, 90%, 99% credible intervals)
6. **Pitting factor and perforation probability** (Gumbel extreme value)
7. **Fitness-For-Service** remaining strength (API 579 Level 1)
8. **Pipeline burst pressure** (ASME B31G Modified)
9. **Galvanic acceleration factors** for dissimilar metal junctions
10. **Cathodic protection design parameters**
11. **Coating service life prediction** with degradation curves
12. **SCC/HIC susceptibility screening** for sour service
13. **Concrete chloride ingress** depth and initiation time
14. **CO2/H2S sweet/sour corrosion** rates
15. **Erosion-corrosion** synergy factor
16. **Soil corrosivity classification** (ASTM G57)
17. **Fatigue life** under cyclic loading (S-N curves)

---

## 2. SYSTEM ARCHITECTURE OVERVIEW

### 2.1 High-Level Architecture

```
+-----------------------------------------------------------+
|                     PRESENTATION LAYER                      |
|  Next.js 14 + React 18 + TypeScript + Tailwind + Framer   |
|  30+ pages | 50+ components | Dark/Light theme | Mobile    |
+------------------------------+----------------------------+
                               | REST API + WebSocket
+------------------------------v----------------------------+
|                     APPLICATION LAYER                       |
|  FastAPI (Python 3.12) | 24+ route modules | 30 services  |
|  JWT Auth | RBAC | Rate Limiting | Audit Logging           |
+------------------------------+----------------------------+
                               |
+------------------------------v----------------------------+
|                     ENGINEERING CORE                        |
|  43 Algorithm Modules | ISO Standards | Material Library   |
|  Global Corrosion Model | Physics Engine | Risk Classifier |
+------------------------------+----------------------------+
                               |
+------------------------------v----------------------------+
|                     DATA & PERSISTENCE                      |
|  SQLite / PostgreSQL | Material DB | Audit Log | PDF Cache |
+-----------------------------------------------------------+
```

### 2.2 Technology Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| Frontend | Next.js | 14.x | SSR/SSG framework |
| UI Library | React | 18.x | Component rendering |
| Language | TypeScript | 5.x | Type safety |
| Styling | Tailwind CSS | 3.x | Utility-first CSS |
| Animation | Framer Motion | 11.x | Micro-interactions |
| 3D Engine | Babylon.js | 6.x | Digital twin visualization |
| Backend | FastAPI | 0.111+ | Async API framework |
| Language | Python | 3.12+ | Engineering computation |
| Auth | PyJWT + bcrypt | Latest | JWT + password hashing |
| Database | SQLite / PostgreSQL | 3.x / 16.x | Persistence |
| PDF | ReportLab | 4.x | PDF generation |
| PDF Client | jsPDF | 2.x | Client-side PDF |
| Testing | pytest + Jest | Latest | Unit/integration tests |
| Linting | Ruff + ESLint | Latest | Code quality |
| Type Check | mypy + tsc | Latest | Static analysis |


---

## 3. CORROSION SCIENCE & METHODOLOGY

### 3.1 Fundamental Corrosion Mechanism

Corrosion is an electrochemical process where metal returns to its thermodynamically stable state (oxide/hydroxide). The system models this as:

**Anodic reaction (oxidation):**
```
M -> M^n+ + ne^-
```

**Cathodic reaction (reduction, in neutral/aerated conditions):**
```
O2 + 2H2O + 4e^- -> 4OH^-
```

**Overall:**
```
2M + 1/2 O2 + H2O -> 2M(OH)n/2
```

### 3.2 Faraday's Law (Electrochemical Corrosion Rate)

```python
# backend/app/algorithms/electrochemistry.py

def faraday_mass_loss(
    current_a: float,           # Corrosion current (A)
    duration_s: float,          # Exposure time (seconds)
    molar_mass_g_mol: float,    # Atomic weight of metal (g/mol)
    electrons_exchanged: int,    # Valence (n)
    faraday_constant_c_mol: float = 96485.33212,  # F (C/mol)
) -> float:
    """
    Faraday's Law mass loss estimate:
        m = (I x t x M) / (n x F)

    Returns mass loss in grams.
    """
    return (current_a * duration_s * molar_mass_g_mol) / (
        electrons_exchanged * faraday_constant_c_mol
    )
```

### 3.3 Nernst Equation (Electrode Potential)

```python
def nernst_potential(
    standard_potential_v: float,     # E degree (V)
    temperature_k: float,            # T (K)
    reaction_quotient: float,        # Q = [products]/[reactants]
    electrons_exchanged: int,        # n
) -> float:
    """
    Nernst equation:
        E = E degree - (R x T / (n x F)) x ln(Q)

    Returns electrode potential in Volts.
    """
    R = 8.314462618   # Gas constant (J/mol K)
    F = 96485.33212   # Faraday constant (C/mol)
    return standard_potential_v - (R * temperature_k / (electrons_exchanged * F)) * math.log(reaction_quotient)
```

### 3.4 Uniform Corrosion Penetration Rate

```python
# backend/app/algorithms/degradation.py

def corrosion_rate_mm_per_year(
    mass_loss_g: float,         # Measured mass loss (g)
    density_g_cm3: float,       # Material density (g/cm3)
    area_cm2: float,            # Exposed surface area (cm2)
    exposure_time_h: float,     # Exposure time (hours)
    conversion_constant: float = 87600.0,  # hours/year x 10 (mm/cm)
) -> float:
    """
    Uniform corrosion penetration rate:
        CR (mm/year) = K x W / (rho x A x t)

    Where:
        K = 87,600 (conversion factor: hours->years, cm->mm)
        W = mass loss (g)
        rho = density (g/cm3)
        A = exposed area (cm2)
        t = exposure time (hours)
    """
    if exposure_time_h <= 0 or density_g_cm3 <= 0 or area_cm2 <= 0:
        return 0.0
    return (conversion_constant * mass_loss_g) / (density_g_cm3 * area_cm2 * exposure_time_h)
```

### 3.5 ISO 9223:2012 — Corrosivity Classification

The system classifies environments per ISO 9223:2012 based on three environmental dose parameters:

| Parameter | Symbol | Unit | ISO Input |
|-----------|--------|------|-----------|
| Time of Wetness | tau | hours/year | Primary dose driver |
| SO2 deposition | p_S | ug/m2/day | Urban/industrial pollutant |
| Chloride deposition | p_S | mg/m2/day | Coastal/marine pollutant |

**ISO 9223 Classification Table (Carbon Steel):**

| Category | Corrosivity | First-Year Rate (um/yr) | First-Year Rate (mm/yr) |
|----------|-------------|--------------------------|-------------------------|
| C1 | Very Low | <= 1.3 | <= 0.0013 |
| C2 | Low | 1.3 - 25 | 0.0013 - 0.025 |
| C3 | Medium | 25 - 50 | 0.025 - 0.050 |
| **C4** | **High** | **50 - 80** | **0.050 - 0.080** |
| C5 | Very High | 80 - 200 | 0.080 - 0.200 |
| CX | Extreme | 200 - 700 | 0.200 - 0.700 |

### 3.6 ISO 9224:2015 — Long-Term Corrosion Rate

For service life prediction beyond the first year, the system uses ISO 9224 bi-linear progression:

```
CR(t) = CR1 x t^(-alpha)
```

Where:
- `CR1` = first-year corrosion rate (from ISO 9223)
- `t` = time in years
- `alpha` = time exponent (typically 0.3-0.5 for carbon steel)

### 3.7 Time of Wetness (ToW) Computation

```python
# backend/app/algorithms/advanced_physics.py

def compute_time_of_wetness(
    temperature_c: float,
    relative_humidity_pct: float,
    annual_rainfall_mm: float = 1200.0,
    hours_above_rh_threshold: float | None = None,
) -> TimeOfWetnessResult:
    """
    Compute Time of Wetness (ToW) hours/year per ISO 9223:2012 Annex C.

    When T > 0 C and RH > 80%, the surface is considered wet.
    Rainfall contributes additional wetness proportional to log(rainfall).
    """
```

---

## 4. ALGORITHM LIBRARY — COMPLETE REFERENCE

### 4.1 Algorithm Module Inventory

The backend contains **43 specialized algorithm modules** in `backend/app/algorithms/`:

| # | Module | Purpose | ISO/Standard |
|---|--------|---------|-------------|
| 1 | `advanced_physics.py` | ToW, Bayesian uncertainty, pitting, crevice | ISO 9223 Annex C |
| 2 | `api579_ffs.py` | Fitness-For-Service Level 1 | API 579-1/ASME FFS-1 |
| 3 | `asme_b31g.py` | Pipeline remaining strength | ASME B31G-2012 |
| 4 | `cathodic_protection.py` | CP design (ICCP + sacrificial) | NACE SP0169 |
| 5 | `climate_adaptive_iso9224.py` | Long-term climate-adjusted rates | ISO 9224:2015 |
| 6 | `co2_h2s_corrosion.py` | Sweet/sour service corrosion | NACE MR0175/ISO 15156 |
| 7 | `coating.py` | Coating life prediction | ISO 12944 |
| 8 | `concrete_chloride.py` | Chloride ingress in concrete | ASTM C1556, Fick's 2nd law |
| 9 | `construction_materials.py` | Construction-specific material data | EN 1992, EN 1993 |
| 10 | `degradation.py` | Uniform corrosion rate calculation | ASTM G1 |
| 11 | `dnv_rp_f101.py` | Pipeline corrosion assessment | DNV-RP-F101 |
| 12 | `electrochemistry.py` | Faraday's law, Nernst equation | Electrochemical theory |
| 13 | `engineering_verification.py` | Standards compliance verification | Multiple |
| 14 | `environmental_risk.py` | Environmental risk scoring | Proprietary |
| 15 | `erosion_corrosion.py` | Erosion-corrosion synergy | ASTM G119 |
| 16 | `fatigue_engine.py` | S-N curve fatigue life | ASTM E647, BS 7608 |
| 17 | `galvanic.py` | Galvanic corrosion assessment | ASTM G82, NACE TM0169 |
| 18 | `global_corrosion_model.py` | Master simulation orchestrator | ISO 9223 + calibration |
| 19 | `iso9223.py` | ISO 9223 classification engine | ISO 9223:2012 |
| 20 | `lifespan.py` | Remaining useful life estimation | ISO 19901-9 |
| 21 | `microclimate_engine.py` | Local microclimate modelling | Proprietary |
| 22 | `reasoning_engine.py` | AI-like reasoning for findings | Proprietary |
| 23 | `recommendations.py` | Maintenance recommendation engine | ISO 18436, NACE |
| 24 | `reliability_assessment.py` | Probabilistic reliability | IEC 61508 |
| 25 | `risk_classification.py` | Risk scoring & severity | ISO 17776 |
| 26 | `safe_math.py` | Numerical safety utilities | -- |
| 27 | `scc_hic_screening.py` | SCC/HIC susceptibility | NACE MR0175/ISO 15156 |
| 28 | `soil_corrosivity.py` | Soil corrosivity index | ASTM G57 |
| 29 | `structural_validation_engine.py` | Structural integrity checks | Eurocode 3 |
| 30 | `validation_framework.py` | Input validation & constraints | -- |
| 31-43 | `*_climate_data.py` (x13) | Regional climate datasets | IMD, CPCB, CSIR-CECRI |

### 4.2 Global Corrosion Model — Master Orchestrator

The `global_corrosion_model.py` module is the central simulation engine:

```
SimulationRequest
    |
    +--> Environmental Dose Quantification (TDD, SO2, Cl-)
    |       +--> compute_time_of_wetness()
    |
    +--> ISO 9223 Category Mapping (C1-CX)
    |       +--> iso9223.classify_corrosivity()
    |
    +--> Material-Susceptibility Weighting
    |       +--> material_library.lookup()
    |
    +--> Regional Calibration (20+ packs)
    |       +--> Bayesian adjustment per region
    |
    +--> Specialized Sub-Models (parallel)
    |       +--> galvanic.assess_galvanic()
    |       +--> coating.predict_coating_life()
    |       +--> advanced_physics.assess_pitting_corrosion()
    |       +--> advanced_physics.compute_crevice_susceptibility()
    |       +--> api579_ffs.assess_general_metal_loss()
    |       +--> asme_b31g.assess_pipeline_remaining_strength()
    |       +--> scc_hic_screening.screen_scc_hic()
    |       +--> co2_h2s_corrosion.compute_co2_rate()
    |       +--> erosion_corrosion.compute_erosion_corrosion()
    |       +--> concrete_chloride.compute_chloride_ingress()
    |       +--> soil_corrosivity.compute_soil_corrosivity_index()
    |       +--> cathodic_protection.design_cp_system()
    |
    +--> Monte Carlo Uncertainty Quantification (N=1000)
    |
    +--> Risk Classification (0-100 composite score)
    |       +--> classify_failure_risk_from_score()
    |
    +--> RUL Estimation
    |       +--> (Wall thickness - Min safe) / Corrosion rate
    |
    +--> Recommendations Generation
            +--> reasoning_engine + recommendations engine
```

---

## 5. MATERIAL DATABASE — 205 ENGINEERING ALLOYS

### 5.1 Database Statistics

| Metric | Count |
|--------|-------|
| **Total Materials** | **205** |
| Material Type: Metal | 204 |
| Material Type: Composite | 1 |
| Alloy Families | 22 |

### 5.2 Breakdown by Alloy Family

| Alloy Family | Count | Typical Applications |
|-------------|-------|---------------------|
| Nickel Alloys | 41 | Chemical processing, marine, aerospace |
| Carbon Steels | 36 | Structural, pipelines, pressure vessels |
| Stainless Steels | 25 | Food processing, pharmaceutical, architectural |
| Copper Alloys | 19 | Electrical, plumbing, heat exchangers |
| Aluminum Alloys | 11 | Aerospace, automotive, marine |
| Titanium Alloys | 11 | Aerospace, medical, chemical |
| Alloy Steels | 10 | High-strength structural, tooling |
| Duplex Stainless | 8 | Offshore, chemical, pulp & paper |
| Weathering Steels | 7 | Bridges, facades, outdoor structures |
| Pure Nickel | 6 | Chemical, electronics |
| Cobalt Alloys | 5 | Medical implants, turbine blades |
| Cast Irons | 4 | Pipes, pumps, engine blocks |
| Zirconium Alloys | 4 | Nuclear, chemical |
| Magnesium Alloys | 3 | Aerospace, automotive |
| Martensitic Stainless | 3 | Cutlery, valves, shafts |
| Rebar Steel | 3 | Reinforced concrete |
| Super Austenitic | 3 | Seawater, chemical |
| Precipitation Hardened | 2 | Aerospace, springs |
| Super Duplex | 1 | Offshore, subsea |
| Ferritic Stainless | 1 | Automotive exhaust |
| Galvanized Steel | 1 | Construction, roofing |
| Concrete (Composite) | 1 | Civil infrastructure |

### 5.3 Material Record Schema

```python
@dataclass(frozen=True)
class MaterialRecord:
    name: str                    # e.g., "316L Stainless Steel"
    material_type: str           # "metal" | "composite"
    alloy_family: str            # "stainless" | "nickel_alloy" | ...
    density_kg_m3: float         # 7900.0
    youngs_modulus_gpa: float    # 193.0
    uts_mpa: float               # 515.0 (Ultimate Tensile Strength)
    yield_mpa: float             # 205.0 (0.2% Yield Strength)
    corrosion_resistance: str    # "excellent" | "good" | "moderate" | "poor"
    base_corrosion_rate_mm_yr: float  # Reference rate
    galvanic_group: str          # For galvanic coupling assessment
    min_temp_c: float            # Minimum service temperature
    max_temp_c: float            # Maximum service temperature
    activation_energy: float     # Arrhenius activation energy
    iso_category_default: str    # Default ISO 9223 category
    chloride_threshold_ppm: float  # Cl- threshold for localized attack
    max_chloride_ppm: float      # Maximum tolerable chloride
    description: str             # Technical description
```

### 5.4 Material Lookup API

```python
# backend/app/database/material_library.py

def get_material(name: str) -> MaterialRecord | None:
    """Exact match, then fuzzy match on name."""
    
def get_materials_by_type(material_type: str) -> list[MaterialRecord]:
    """Filter by type: metal, composite."""
    
def get_materials_by_family(alloy_family: str) -> list[MaterialRecord]:
    """Filter by alloy family."""

def list_all_materials() -> list[dict[str, Any]]:
    """Export all 205 materials as dicts (for API endpoint)."""
```

The frontend fetches materials dynamically via `GET /api/materials/library` (public endpoint, no auth required), with module-level caching to avoid redundant API calls.

---

## 6. REGIONAL CALIBRATION & ENVIRONMENTAL INTELLIGENCE

### 6.1 Regional Calibration Packs

The system includes **20+ region-specific calibration packs** sourced from published environmental data:

| Region | Type | Uncertainty (sigma) | Data Confidence |
|--------|------|---------------------

---

## 7. MONTE CARLO UNCERTAINTY QUANTIFICATION

### 7.1 Methodology

The system performs **N=1000 Monte Carlo simulations** with parameter perturbation:

1. **Identify input parameters** with uncertainty (temperature, humidity, Cl-, material properties)
2. **Assign probability distributions** (normal, log-normal, uniform)
3. **Sample N times** using Latin Hypercube or simple random sampling
4. **Run simulation** for each sample
5. **Extract percentiles** for confidence intervals

### 7.2 Bayesian Credible Intervals

```python
def compute_bayesian_uncertainty(
    metric_name: str,
    observed_value: float,
    prior_mean: float,
    prior_std: float,
    observation_noise_std: float,
    effective_n: int = 10,
) -> BayesianCredibleInterval:
    """
    Conjugate normal-normal Bayesian model:
    
    Prior:      mu ~ N(prior_mean, prior_std^2)
    Likelihood: y_i ~ N(mu, noise^2)
    Posterior:  mu | y ~ N(mu_n, sigma_n^2)
    
    mu_n = (prior_mean / prior_std^2 + n * y_bar / noise^2) / (1/prior_std^2 + n/noise^2)
    sigma_n^2 = 1 / (1/prior_std^2 + n/noise^2)
    
    Returns 50%, 90%, 99% credible intervals.
    """
```

### 7.3 Output Structure

```python
@dataclass(frozen=True)
class BayesianCredibleInterval:
    metric_name: str
    posterior_mean: float
    posterior_std: float
    credible_interval_50pct: tuple[float, float]  # (lower, upper)
    credible_interval_90pct: tuple[float, float]
    credible_interval_99pct: tuple[float, float]
    prior_mean: float
    effective_sample_size: int
```

---

## 8. PITTING & CREVICE CORROSION MODELS

### 8.1 Pitting Corrosion Assessment

```python
def assess_pitting_corrosion(
    uniform_rate_mm_per_year: float,
    chloride_ppm: float,
    material_type: str = "carbon_steel",
    exposure_years: float = 1.0,
    surface_area_m2: float = 1.0,
) -> PittingResult:
    """
    Pitting assessment using Gumbel extreme value distribution.
    
    Key outputs:
    - Pitting factor (max pit depth / uniform depth ratio)
    - Expected maximum pit depth
    - Pit density (pits/m2)
    - Probability of exceeding 1mm and 3mm thresholds
    - Severity classification (Low/Moderate/High/Severe)
    """
```

### 8.2 Gumbel Extreme Value Model

The maximum pit depth follows a Gumbel (Type I extreme value) distribution:

```
F(x) = exp(-exp(-(x - mu) / beta))
```

Where:
- `mu` = location parameter (mode of pit depths)
- `beta` = scale parameter (dispersion)

### 8.3 Crevice Corrosion Susceptibility

```python
def compute_crevice_susceptibility(
    material_a: str,
    material_b: str,
    gap_width_mm: float = 0.1,
    chloride_ppm: float = 10.0,
) -> dict[str, object]:
    """
    Crevice corrosion scoring based on:
    - Material pair susceptibility (from matrix)
    - Gap width: 0.025-0.5mm is worst range
    - Chloride concentration: higher Cl- is more aggressive
    """
```

### 8.4 Severity Classification

| Pitting Factor | Severity | Description |
|---------------|----------|-------------|
| > 10 | **Severe** | Extreme localized attack — perforation risk |
| > 5 | **High** | Significant pitting — annual NDE inspection |
| > 3 | **Moderate** | Moderate pitting — standard interval adequate |
| <= 3 | **Low** | General corrosion dominant |

---

## 9. API 579 / ASME B31G FITNESS-FOR-SERVICE

### 9.1 API 579-1 Part 4 — General Metal Loss

```python
def assess_general_metal_loss(
    material: str,
    design_pressure_mpa: float,
    design_temp_c: float,
    current_min_wall_mm: float,
    original_wall_mm: float,
    corrosion_allowance_mm: float = 2.0,
    weld_quality: str = "seamless",
) -> GeneralMetalLossResult:
    """
    API 579-1 Part 4 Level 1 Assessment:
    
    Required thickness (cylindrical shell):
        t = P x R / (S x E - 0.6 x P) + CA
    
    Remaining life:
        RL = (current_t - min_safe_t) / corrosion_rate
    
    Pass/Fail: current_t >= t_required
    """
```

### 9.2 ASME B31G — Pipeline Remaining Strength

```python
def assess_pipeline_remaining_strength(
    pipe_od_mm: float,
    wall_thickness_mm: float,
    smys_mpa: float,                    # Specified Minimum Yield Strength
    defect_length_mm: float,
    defect_depth_mm: float,
    method: B31GMethod = B31GMethod.MODIFIED,
) -> B31GResult:
    """
    ASME B31G-2012 (R2017) assessment:
    
    Flow stress: sigma_f = 1.1 x SMYS (Original)
                 sigma_f = SMYS + 69 MPa (Modified)
    
    Folias factor (bulging):
        M = sqrt(1 + 0.627(d^2/L^2) - 0.0034(d^4/L^4))    [Original]
        M = sqrt(1 + 0.627(d^2/L^2))                       [Modified]
    
    Burst pressure:
        P_burst = (2 x t x sigma_f x M^-1) / D
    
    Safe operating pressure:
        P_safe = P_burst / Safety Factor (typically 1.39 for MAOP)
    """
```

### 9.3 API 579 Part 6 — Pitting Assessment

```python
def assess_pitting_corrosion_ffs(
    wall_thickness_mm: float,
    max_pit_depth_mm: float,
    avg_pit_depth_mm: float,
    pit_density_pct: float,
) -> PittingFFSResult:
    """
    API 579-1 Part 6 Level 1 Pitting Assessment:
    
    Acceptance criteria (Table 6.2):
    - rt >= 0.9 AND rs <= 0.10 -> PASS
    - rt >= 0.8 AND rs <= 0.05 -> PASS
    - Otherwise -> FAIL (Level 2 required)
    
    where rt = (wall - max_depth) / wall
          rs = pit_density / 100
    """
```

---

## 10. GALVANIC CORROSION ASSESSMENT

### 10.1 Galvanic Series

The system implements a comprehensive galvanic series for seawater and freshwater:

```python
@dataclass(frozen=True)
class GalvanicSeriesEntry:
    material_key: str
    material_name: str
    potential_vs_sce_v: float    # Potential vs SCE reference (V)
    environment: str             # "seawater" | "freshwater"
    anodic_rank: int             # 1 = most anodic (active)
```

### 10.2 Galvanic Pair Assessment

```python
def assess_galvanic_pair(
    anode_material: str,
    cathode_material: str,
    anode_area_m2: float,
    cathode_area_m2: float,
    environment: str = "seawater",
) -> GalvanicPairResult:
    """
    Galvanic corrosion assessment:
    
    1. Look up potentials in galvanic series
    2. Calculate potential difference: delta_E = |E_cathode - E_anode|
    3. Assess area ratio effect: cathode/anode > 1 is accelerated
    4. Estimate acceleration factor using mixed-potential theory
    5. Apply Ohm's law approximation: i = delta_E / R
    
    Severity thresholds:
    - delta_E < 0.05V -> Negligible
    - 0.05V <= delta_E < 0.30V -> Moderate
    - 0.30V <= delta_E < 0.50V -> Significant
    - delta_E >= 0.50V -> Severe
    """
```

### 10.3 Material-to-Galvanic Mapping

```python
MATERIAL_TO_GALVANIC_MAP: dict[str, str] = {
    "carbon_steel": "carbon_steel",
    "stainless_304": "stainless_304",
    "stainless_316": "stainless_316",
    "copper": "copper",
    "brass": "brass",
    "aluminum_6061": "aluminum_6061",
    "titanium": "titanium",
    "zinc": "zinc",
    # ... 20+ mappings
}
```

---

## 11. CATHODIC PROTECTION DESIGN

### 11.1 CP Design Modes

```python
class CPMode(str, Enum):
    IMPRESSED_CURRENT = "impressed_current"   # ICCP
    SACRIFICIAL_ANODE = "sacrificial_anode"   # Galvanic
```

### 11.2 Design Parameters

| Parameter | Formula | Standard |
|-----------|---------|----------|
| Protection current | i_prot = i_corr x area x safety_factor | NACE SP0169 |
| Anode mass | m = (I x t x M) / (n x F x utilization) | Faraday's law |
| Anode resistance | R = rho/(2piL) x ln(2L/r) | IEEE Std 80 |
| Voltage drop | V = I x R | Ohm's law |
| Design life | Typically 20-25 years | NACE RP0176 |

### 11.3 Asset-Specific CP

```python
class CPAssetType(str, Enum):
    BURIED_PIPELINE = "buried_pipeline"
    SUBSEA_STRUCTURE = "subsea_structure"
    ONSHORE_TANK = "onshore_tank"
    OFFSHORE_PLATFORM = "offshore_platform"
    JETTY = "jetty"
    GENERIC = "generic"
```

---

## 12. COATING LIFE PREDICTION

### 12.1 Coating Types (ISO 12944)

```python
class CoatingType(str, Enum):
    EPOXY = "epoxy"
    POLYURETHANE = "polyurethane"
    ZINC_RICH = "zinc_rich"
    ALKYD = "alkyd"
    ACRYLIC = "acrylic"
```

### 12.2 Coating

---

## 21. FRONTEND ARCHITECTURE & UI/UX

### 21.1 Pages (30+)

| Page | Route | Purpose |
|------|-------|---------|
| Home | `/` | Landing page with hero, features, CTA |
| Dashboard | `/dashboard` | Overview of projects, recent simulations |
| Simulations | `/simulations` | Run new simulation (multi-step wizard) |
| Simulation Detail | `/simulations/[id]` | View results, download PDF, compare |
| Materials Library | `/materials` | Browse all 205+ engineering alloys |
| Global Risk Atlas | `/corrosion-atlas` | Interactive map with risk heat zones |
| Intelligence Hub | `/intelligence` | Asset Intelligence Hub |
| Copilot | `/copilot` | Corrosion Intelligence Assistant (AI chat) |
| Projects | `/projects` | Project management |
| Reports | `/dossier` | Report history and management |
| Environments | `/environments` | Environmental conditions database |
| Infrastructure | `/infrastructure` | Asset registry |
| Operations | `/ops` | Operations dashboard |
| Security | `/security` | Security settings |
| Billing | `/billing` | Subscription management |
| About | `/about` | Company information |
| Expertise | `/expertise` | Technical capabilities |
| Design System | `/design-system` | Component library documentation |
| Accessibility | `/accessibility` | WCAG 2.1 compliance statement |
| Privacy Policy | `/privacy-policy` | GDPR compliance |
| Terms of Service | `/terms-of-service` | Legal terms |
| Sitemap | `/sitemap-page` | Navigation overview |
| Consortium | `/consortium` | Partner program |
| Demo Request | `/demo` | Request a demo |
| Credibility | `/credible` | Trust & verification |
| IP Policy | `/ip-policy` | Intellectual property |
| Refund Policy | `/refund-policy` | Refund terms |
| Cookie Policy | `/cookie-policy` | Cookie consent |
| Acceptable Use | `/acceptable-use` | Usage policy |

### 21.2 Components (50+)

**Core UI Components:**

| Component | File | Purpose |
|-----------|------|---------|
| LayoutShell | `LayoutShell.tsx` | App shell with sidebar, header, theme toggle |
| ThemeToggle | `ThemeToggle.tsx` | Dark/Light mode switcher |
| SearchPalette | `SearchPalette.tsx` | Command palette (Cmd+K) |
| ErrorBoundary | `ErrorBoundary.tsx` | React error boundary |
| LoadingSkeleton | `LoadingSkeleton.tsx` | Loading state placeholders |
| SkeletonCard | `SkeletonCard.tsx` | Card loading skeleton |
| PaginationControls | `PaginationControls.tsx` | Table pagination |
| FilterBar | `FilterBar.tsx` | Multi-filter controls |
| FilterField | `FilterField.tsx` | Individual filter field |
| TableShell | `TableShell.tsx` | Data table wrapper |

**Simulation Components:**

| Component | File | Purpose |
|-----------|------|---------|
| InputPanel | `InputPanel.tsx` | Simulation input form |
| MaterialLibraryPanel | `MaterialLibraryPanel.tsx` | Material picker (205+ alloys) |
| CalibrationOverridePanel | `CalibrationOverridePanel.tsx` | Manual calibration overrides |
| ResultsPanel | `ResultsPanel.tsx` | Simulation results display |
| ComparePanel | `ComparePanel.tsx` | Side-by-side comparison |
| ReportPreview | `ReportPreview.tsx` | PDF report preview modal |
| ReportViewer | `ReportViewer.tsx` | Full report viewer |
| SimulationPlaybackPanel | `SimulationPlaybackPanel.tsx` | Time-series playback |
| MonteCarloPanel | `MonteCarloPanel.tsx` | Monte Carlo uncertainty display |
| PittingCrevicePanel | `PittingCrevicePanel.tsx` | Pitting & crevice results |

**Visualization Components:**

| Component | File | Purpose |
|-----------|------|---------|
| GlobalRiskAtlasMap | `GlobalRiskAtlasMap.tsx` | World risk heat map |
| Explainability3DGraph | `Explainability3DGraph.tsx` | 3D explainability chart |
| BabylonTwinStage | `BabylonTwinStage.tsx` | 3D digital twin (Babylon.js) |
| CinematicScene | `CinematicScene.tsx` | Cinematic 3D scene |
| AtmosphericParticles | `AtmosphericParticles.tsx` | Particle effects |

**Result Display Components:**

| Component | File | Purpose |
|-----------|------|---------|
| PittingAssessmentDisplay | `PittingAssessmentDisplay.tsx` | Pitting results |
| CreviceSusceptibilityDisplay | `CreviceSusceptibilityDisplay.tsx` | Crevice results |
| CPDesignDisplay | `CPDesignDisplay.tsx` | Cathodic protection design |
| CO2H2SDisplay | `CO2H2SDisplay.tsx` | Sweet/sour corrosion results |
| ErosionCorrosionDisplay | `ErosionCorrosionDisplay.tsx` | Erosion-corrosion results |
| ConcreteChlorideDisplay | `ConcreteChlorideDisplay.tsx` | Chloride ingress results |
| SoilCorrosivityDisplay | `SoilCorrosivityDisplay.tsx` | Soil corrosivity results |
| SCCResultDisplay | `SCCResultDisplay.tsx` | SCC/HIC screening results |
| ReliabilityDisplay | `ReliabilityDisplay.tsx` | Reliability metrics |
| ClimateAdaptiveDisplay | `ClimateAdaptiveDisplay.tsx` | Climate-adjusted predictions |

### 21.3 Theme System

The frontend implements a **CSS custom property-based theme system** with dark/light modes:

**Color Palette:**

| Token | Dark Mode | Light Mode | Usage |
|-------|-----------|------------|-------|
| `--pcm-primary` | #1a1a2e | #ffffff | Backgrounds |
| `--pcm-accent` | #c9a227 | #b8941f | Highlights, badges |
| `--pcm-surface` | #16213e | #f8f9fa | Card backgrounds |
| `--pcm-text` | #e8e8e8 | #1a1a2e | Primary text |
| `--pcm-muted` | #6c757d | #6c757d | Secondary text |
| `--pcm-success` | #28a745 | #28a745 | Low risk |
| `--pcm-warning` | #fd7e14 | #fd7e14 | Moderate risk |
| `--pcm-danger` | #dc3545 | #dc3545 | High risk |
| `--pcm-border` | #2d3748 | #e2e8f0 | Borders |

**Theme Engine Features:**
- Auto-detects OS preference via `prefers-color-scheme`
- Persists user choice to `localStorage`
- Smooth CSS transitions between themes
- WCAG 2.1 AA contrast ratios (4.5:1+)

### 21.4 Responsive Design

| Breakpoint | Width | Layout |
|-----------|-------|--------|
| Mobile | < 640px | Single column, bottom nav |
| Tablet | 640-1024px | 2-column grid |
| Desktop | > 1024px | Sidebar + main content |
| Wide | > 1440px | Full dashboard layout |

### 21.5 Micro-Interactions

- **Hover effects:** Card lift (translateY -2px + shadow)
- **Transitions:** 200ms ease-out on all interactive elements
- **Loading states:** Skeleton cards, shimmer progress bars
- **Animations:** Framer Motion for page transitions, list animations
- **Focus states:** Visible focus rings for keyboard navigation
- **3D effects:** Babylon.js digital twin with camera controls

---

## 22. BACKEND API REFERENCE

### 22.1 Route Modules (24+)

| Module | Prefix | Purpose |
|--------|--------|--------|
| `simulation_routes` | `/api/simulation` | Run simulations |
| `materials_routes` | `/api/materials` | Material CRUD + library |
| `report_routes` | `/api/reports` | Report generation |
| `auth_routes` | `/api/auth` | Authentication |
| `environment_routes` | `/api/environment` | Environmental data |
| `sensor_live_routes` | `/api/sensor` | WebSocket sensor data |
| `copilot_routes` | `/copilot` | AI assistant chat |
| `analytics_routes` | `/api/analytics` | Usage analytics |
| `audit_logs_routes` | `/api/audit` | Audit trail |
| `billing_routes` | `/api/billing` | Subscription |
| `compare_routes` | `/api/compare` | Comparison sets |
| `consortium_routes` | `/api/consortium` | Partner program |
| `dossier_routes` | `/api/dossier` | Report history |
| `infrastructure_routes` | `/api/infrastructure` | Asset registry |
| `intelligence_routes` | `/api/intelligence` | Intelligence hub |
| `patent_routes` | `/api/patent` | Patent data |
| `projects_routes` | `/api/projects` | Project management |
| `visualization_routes` | `/api/visualization` | 3D visualization |
| `tenant_routes` | `/api/tenant` | Multi-tenancy |
| `ops_routes` | `/api/ops` | Operations |
| `deck_routes` | `/api/deck` | Presentation deck |
| `demo_routes` | `/api/demo` | Demo requests |
| `integration_routes` | `/api/integrations` | Third-party integrations |
| `security` | `/api/security` | Security endpoints |

### 22.2 Key Endpoints

```
POST   /api/simulation/run          Run corrosion simulation
GET    /api/materials/library        Get all 205 materials (public)
GET    /ap
